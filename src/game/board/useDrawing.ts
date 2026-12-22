// The state of the drawing tools and the canvas they work on. The strokes stay in the canvas (src/board.ts).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BLACK, MARKER, type BoardCanvas, type Brush } from './board';
import { StickerEditor } from './sticker-editor';
import { Board } from '../../board';

export type Tool = 'brush' | 'eraser' | 'fill' | 'select';
type Options = {
  enabled: boolean;
  onChange: () => void; // after a finished stroke
  onDraw?: () => void; // also during a stroke
};

export function useDrawing({ enabled, onChange, onDraw }: Options) {
  const [tool, setTool] = useState<Tool>('brush');
  const [brush, setBrush] = useState(MARKER);
  const [color, setColor] = useState(BLACK);
  const [penSeen, setPenSeen] = useState(false);
  const [penOnly, setPenOnly] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const board = useRef<BoardCanvas>(null);
  const editor = useRef<StickerEditor>(null);

  const calls = useRef({ onChange, onDraw });
  useLayoutEffect(() => {
    calls.current = { onChange, onDraw };
  });
  // Layout effects: the canvas is ready for the effects of the game that uses it.
  useLayoutEffect(() => {
    const element = canvas.current!;
    const created: BoardCanvas = new Board(element) as unknown as BoardCanvas;
    created.onchange = () => calls.current.onChange();
    created.onpen = () => setPenSeen(true);
    board.current = created;
    const stickers = new StickerEditor(created, element, frame.current!);
    editor.current = stickers;
    return () => stickers.dispose();
  }, []);
  useLayoutEffect(() => {
    Object.assign(board.current!, {
      enabled,
      color,
      penOnly,
      width: brush.width,
      brush: brush.kind,
      eraser: tool === 'eraser',
      fillMode: tool === 'fill',
      selectMode: tool === 'select',
    });
  }, [enabled, color, penOnly, brush, tool]);
  useEffect(() => {
    if (enabled) return;
    editor.current!.finish();
    setTrayOpen(false);
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    const drawing = () => calls.current.onDraw?.();
    const element = canvas.current!;
    element.addEventListener('pointermove', drawing);
    addEventListener('pointerup', drawing);
    return () => {
      element.removeEventListener('pointermove', drawing);
      removeEventListener('pointerup', drawing);
    };
  }, [enabled]);

  const finishSticker = useCallback(() => editor.current!.finish(), []);
  // Back to the black marker: in the next turn a tool of the last one (eraser, white, fill) would look like a
  // board that does not work.
  const resetTools = useCallback(() => {
    editor.current!.finish();
    setTrayOpen(false);
    setTool('brush');
    setBrush(MARKER);
    setColor(BLACK);
  }, []);

  const actions = {
    pickTool(next: Tool) {
      finishSticker();
      setTool(next);
    },
    pickBrush(next: Brush) {
      finishSticker();
      setBrush(next);
      setTool('brush');
    },
    pickColor(next: string) {
      setColor(next);
      board.current!.color = next;
      editor.current!.recolor(next);
      setTool('brush'); // a colour is picked to draw with it
    },
    undo() {
      if (!editor.current!.undo()) board.current!.undo();
    },
    clear() {
      finishSticker();
      board.current!.clear();
    },
    toggleTray() {
      finishSticker();
      if (enabled) setTrayOpen(!trayOpen);
    },
    closeTray: () => setTrayOpen(false),
    addSticker(kind: string, x: number, y: number) {
      if (board.current!.enabled) editor.current!.add(kind, x, y);
    },
    setPenOnly,
  };

  const refs = useMemo(() => ({ canvas, frame, board }), []);
  return { tool, brush, color, penSeen, penOnly, trayOpen, enabled, refs, finishSticker, resetTools, ...actions };
}
export type Drawing = ReturnType<typeof useDrawing>;
