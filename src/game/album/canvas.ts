// Drawing on a canvas, for the posters and the PDF pages
import { type PictureId } from '../SantaPicture';
import { dataUrlToBlob } from './files';
import { Santa } from '../../santa';

export const FONT = '"Baloo 2", system-ui, sans-serif';
export const INK = '#2a2350';
export const GOLD = '#ffc83d';
export const TEAM_COLOR: Record<string, string> = { A: '#2f80ff', B: '#ff7a1a', C: '#22c55e', D: '#8b5cf6' };

export type Box = [x: number, y: number, width: number, height: number];

// A canvas with the blue to violet background of the game
export function newPage(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#3a7bfd');
  sky.addColorStop(1, '#8b5cf6');
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  return context;
}

export const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))), type, quality),
  );

export function roundedBox(context: CanvasRenderingContext2D, [x, y, width, height]: Box, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

// A white card; a winner gets a gold edge of the given width
export function drawCard(context: CanvasRenderingContext2D, box: Box, radius: number, goldEdge = 0) {
  context.fillStyle = goldEdge ? '#fff8df' : '#fff';
  roundedBox(context, box, radius);
  context.fill();
  if (!goldEdge) return;
  context.strokeStyle = GOLD;
  context.lineWidth = goldEdge;
  roundedBox(context, box, radius);
  context.stroke();
}

export function cutText(context: CanvasRenderingContext2D, text: string, width: number) {
  while (text.length > 3 && context.measureText(text).width > width) text = text.slice(0, -2);
  return text;
}
// Sets the largest font from "size" down to "min" in which the text fits; a text that is still too long is cut.
export function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  width: number,
  size: number,
  min: number,
  weight = 800,
) {
  for (; size > min; size -= 2) {
    context.font = `${weight} ${size}px ${FONT}`;
    if (context.measureText(text).width <= width) return text;
  }
  return cutText(context, text, width);
}

export const loadPicture = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const picture = new Image();
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) picture.crossOrigin = 'anonymous';
    picture.onload = () => resolve(picture);
    picture.onerror = () => reject(new Error('img'));
    picture.src = src;
  });

// The picture as large as it fits, in the middle of the box
function drawFitted(context: CanvasRenderingContext2D, picture: HTMLImageElement, [x, y, width, height]: Box) {
  const scale = Math.min(width / picture.width, height / picture.height);
  const w = picture.width * scale;
  const h = picture.height * scale;
  context.drawImage(picture, x + (width - w) / 2, y + (height - h) / 2, w, h);
}
// A picture that cannot be loaded leaves its box empty.
export async function drawPicture(context: CanvasRenderingContext2D, src: string, box: Box) {
  const picture = await loadPicture(src).catch(() => null);
  if (picture) drawFitted(context, picture, box);
}
export async function drawModel(context: CanvasRenderingContext2D, id: PictureId | undefined, box: Box) {
  const picture = await loadModel(id).catch(() => null);
  if (picture) drawFitted(context, picture, box);
}

// The address of a picture added by the host
async function ownPictureSrc(id: PictureId): Promise<string | undefined> {
  const src: string | undefined = Santa.info(id)?.src;
  if (!src?.startsWith('fb:') || !Santa.picLoader) return src;
  const stored = await Santa.picLoader(src.slice(3));
  return stored && (stored.data || stored.url);
}

export async function loadModel(id: PictureId | undefined) {
  if (typeof id !== 'number') {
    const src = id && (await ownPictureSrc(id));
    return src ? loadPicture(src) : null;
  }
  // The browser needs a size to draw an SVG on a canvas.
  const svg: string = Santa.render(id);
  const [, , width, height] = (svg.match(/viewBox="([^"]+)"/)?.[1] || '0 0 800 600').split(/\s+/).map(Number);
  const sized = svg.replace('<svg ', `<svg width="${width}" height="${height}" `);
  const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }));
  try {
    return await loadPicture(url);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

// The model picture as a file: a built-in one as PNG, which opens everywhere; an own one as it was added
export async function modelFile(id: PictureId | undefined) {
  if (id == null || id === '') return null;
  const own = typeof id !== 'number';
  if (own) {
    const src = await ownPictureSrc(id);
    if (!src) return null;
    if (src.startsWith('data:')) return dataUrlToBlob(src);
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      if (response.ok && blob.type.startsWith('image/')) return blob;
    } catch {
      // another site that does not allow it: drawn on a canvas below
    }
  }
  const picture = await loadModel(id);
  if (!picture) return null;
  const scale = own ? 1 : 2;
  const canvas = document.createElement('canvas');
  canvas.width = picture.width * scale;
  canvas.height = picture.height * scale;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return toBlob(canvas, 'image/png');
}
