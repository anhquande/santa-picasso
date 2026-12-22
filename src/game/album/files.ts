// Files made in the browser: saving them, ZIP and PDF
import { isMobile } from '../browser';
export type SavedFile = { blob: Blob; name: string };

export const safeName = (text: string) =>
  text
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'team';

export function dataUrlToBlob(url: string) {
  const [head, base64] = url.split(',');
  const type = head.match(/data:([^;]+)/)?.[1] || 'image/png';
  return new Blob([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], { type });
}

const EXTENSIONS: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};
export function extensionOf({ type }: Blob) {
  if (!type.startsWith('audio/')) return EXTENSIONS[type] || 'png';
  return /mp4|m4a|aac/.test(type) ? 'm4a' : /ogg/.test(type) ? 'ogg' : /wav/.test(type) ? 'wav' : 'webm';
}

// iPad and phone: the share sheet, which has "Save image". Computer: a normal download.
export async function saveFile({ blob, name }: SavedFile) {
  const file = new File([blob], name, { type: blob.type });
  if (isMobile() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
    link.remove();
  }, 2000);
}

// One picture, without waiting, so that Safari still opens the share sheet
export function savePicture(dataUrl: string, name: string) {
  const blob = dataUrlToBlob(dataUrl);
  void saveFile({ blob, name: `${name}.${extensionOf(blob)}` });
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value;
});
function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

type Bytes = Uint8Array<ArrayBuffer>;
type Field = [value: number, size: 2 | 4];

// Little-endian numbers in a row
function record(fields: Field[]): Bytes {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [, size]) => sum + size, 0)));
  let at = 0;
  for (const [value, size] of fields) {
    if (size === 4) view.setUint32(at, value, true);
    else view.setUint16(at, value, true);
    at += size;
  }
  return new Uint8Array(view.buffer);
}

// The files of a ZIP. They are stored as they are: pictures and sound are already compressed.
export class Zip {
  private files: { name: Bytes; data: Bytes }[] = [];

  addText(name: string, lines: string[]) {
    this.add(name, new TextEncoder().encode(lines.join('\r\n')));
  }
  // Returns the name with the extension of the file type
  async addBlob(name: string, blob: Blob) {
    const full = `${name}.${extensionOf(blob)}`;
    this.add(full, new Uint8Array(await blob.arrayBuffer()));
    return full;
  }
  private add(name: string, data: Bytes) {
    this.files.push({ name: new TextEncoder().encode(name), data });
  }

  toBlob() {
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const parts: Bytes[] = [];
    const directory: Bytes[] = [];
    let offset = 0;
    for (const { name, data } of this.files) {
      // Version 2.0, names in UTF-8, stored, time, date, checksum, sizes, length of the name, no extra field
      const common: Field[] = [
        [20, 2],
        [0x0800, 2],
        [0, 2],
        [time, 2],
        [date, 2],
        [crc32(data), 4],
        [data.length, 4],
        [data.length, 4],
        [name.length, 2],
        [0, 2],
      ];
      const header = record([[0x04034b50, 4], ...common]);
      parts.push(header, name, data);
      // No comment, disk 0, no attributes
      directory.push(record([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]), name);
      offset += header.length + name.length + data.length;
    }
    const size = directory.reduce((sum, { length }) => sum + length, 0);
    const count = this.files.length;
    const end = record([
      [0x06054b50, 4],
      [0, 2],
      [0, 2],
      [count, 2],
      [count, 2],
      [size, 4],
      [offset, 4],
      [0, 2],
    ]);
    return new Blob([...parts, ...directory, end], { type: 'application/zip' });
  }
}

export type PdfPage = { width: number; height: number; jpeg: Bytes };

// A PDF with one JPEG per page, A4 landscape. All text is part of the pictures, so every letter and emoji works.
export function makePdf(pages: PdfPage[]) {
  const WIDTH = 842;
  const HEIGHT = 595;
  const encoder = new TextEncoder();
  const parts: Bytes[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (part: string | Bytes) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const addObject = (...body: (string | Bytes)[]) => {
    offsets.push(length);
    add(`${offsets.length} 0 obj\n`);
    body.forEach(add);
    add('\nendobj\n');
  };
  // Objects 1 and 2, then three for every page: page, content, picture
  const idOf = (page: number) => 3 + page * 3;

  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  addObject('<< /Type /Catalog /Pages 2 0 R >>');
  const kids = pages.map((_, index) => `${idOf(index)} 0 R`).join(' ');
  addObject(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  pages.forEach(({ width, height, jpeg }, index) => {
    const id = idOf(index);
    const content = `q ${WIDTH} 0 0 ${HEIGHT} 0 0 cm /Im0 Do Q`;
    addObject(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`,
    );
    addObject(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    addObject(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
      jpeg,
      '\nendstream',
    );
  });
  const table = length;
  const count = offsets.length + 1;
  const lines = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  add(`xref\n0 ${count}\n0000000000 65535 f \n${lines}`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
