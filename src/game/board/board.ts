// The type of the canvas in src/board.ts
export type Sticker = { sticker: string; x: number; y: number; size: number; color: string; rot?: number };
type Stroke = Sticker | { sticker?: undefined };
export type Point = [x: number, y: number, ...rest: number[]];

export type BoardCanvas = {
  enabled: boolean;
  color: string;
  width: number;
  brush: string;
  eraser: boolean;
  fillMode: boolean;
  selectMode: boolean;
  penOnly: boolean;
  strokes: Stroke[];
  onchange?: () => void;
  onpen?: () => void;
  addSticker(kind: string, x: number, y: number, size: number, color: string): Sticker;
  editSticker(sticker: Sticker): Sticker;
  moveSticker(sticker: Sticker, x: number, y: number, size: number, rotation?: number): void;
  layerSticker(sticker: Sticker, direction: 1 | -1): void;
  removeSticker(sticker: Sticker): void;
  hitSticker(x: number, y: number): Sticker | null;
  doneSticker(): void;
  toLogical(clientX: number, clientY: number): Point;
  toClient(x: number, y: number): Point; // the third number: screen pixels per unit
  undo(): void;
  clear(): void;
  redraw(): void;
  isEmpty(): boolean;
  serialize(): string;
  load(strokes: string): void;
  exportImage(): string;
  snapshot(): string; // small, for the live picture
};

export type Brush = {
  key: 'brushPencil' | 'brushMarker' | 'brushCrayon' | 'brushPaint' | 'brushChalk';
  width: number;
  kind: string;
};
export const BRUSHES: Brush[] = [
  { key: 'brushPencil', width: 4, kind: 'pencil' },
  { key: 'brushMarker', width: 8, kind: '' },
  { key: 'brushCrayon', width: 14, kind: '' },
  { key: 'brushPaint', width: 24, kind: '' },
  { key: 'brushChalk', width: 18, kind: 'chalk' },
];
export const MARKER = BRUSHES[1];

export const BLACK = '#1d1d1d';
export const COLORS = [
  BLACK,
  '#7a7a7a',
  '#e53935',
  '#ff7a1a',
  '#ffc83d',
  '#7cd84a',
  '#1e9e4a',
  '#39b8ff',
  '#2f5bff',
  '#8b5cf6',
  '#ff6fb5',
  '#8d5a2b',
  '#f6c7a1',
  '#ffffff',
];
