// The sticker that is being placed: drag its body to move it, ⟳ to turn it, the corner to resize it, or use two
// fingers. A touch next to it glues it down. Works on the canvas and on the frame element directly; a drag must
// not go through React.
import { type BoardCanvas, type Sticker } from './board';

type Drag = { mode: 'move' | 'rotate' | 'resize'; x: number; y: number; start: Sticker };
type Pinch = { mode: 'pinch'; distance: number; angle: number; x: number; y: number; start: Sticker };

const between = ([a, b]: number[][]) => ({
  distance: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
  angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
  x: (a[0] + b[0]) / 2,
  y: (a[1] + b[1]) / 2,
});

export class StickerEditor {
  private sticker: Sticker | null = null;
  private before: { state: Sticker; layer: number } | null = null; // of a sticker that was picked up again, for undo
  private fingers = new Map<number, { x: number; y: number }>();
  private gesture: Drag | Pinch | null = null;

  constructor(
    private board: BoardCanvas,
    private canvas: HTMLElement,
    private frame: HTMLElement,
  ) {
    this.wrap.addEventListener('pointerdown', this.onDown, true);
    addEventListener('resize', this.place);
  }

  dispose() {
    this.wrap.removeEventListener('pointerdown', this.onDown, true);
    removeEventListener('resize', this.place);
    this.stopTracking();
  }

  add(kind: string, x: number, y: number) {
    this.finish();
    this.sticker = this.board.addSticker(kind, x, y, 240, this.board.color);
    this.place();
  }

  // Glues the sticker down.
  finish = () => {
    if (this.sticker) this.board.doneSticker();
    this.drop();
  };

  recolor(color: string) {
    const { sticker } = this;
    if (!sticker) return;
    sticker.color = color;
    this.board.moveSticker(sticker, sticker.x, sticker.y, sticker.size);
    this.finish();
  }

  // Undoes the work on the sticker; false when there is none.
  undo() {
    const { sticker, before, board } = this;
    if (!sticker) return false;
    if (before) {
      if (before.state.rot == null) delete sticker.rot;
      Object.assign(sticker, before.state);
      board.strokes.splice(board.strokes.indexOf(sticker), 1);
      board.strokes.splice(before.layer, 0, sticker);
      board.redraw();
      this.finish();
    } else {
      board.removeSticker(sticker);
      this.drop();
    }
    return true;
  }

  private get wrap() {
    return this.canvas.parentElement!;
  }

  private drop() {
    this.sticker = this.before = null;
    this.frame.classList.add('hidden');
  }

  private place = () => {
    const { sticker } = this;
    if (!sticker) return;
    const wrap = this.wrap.getBoundingClientRect();
    const [x, y, scale] = this.board.toClient(sticker.x, sticker.y);
    const size = sticker.size * scale;
    Object.assign(this.frame.style, {
      left: `${x - wrap.left - size / 2}px`,
      top: `${y - wrap.top - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
      transform: `rotate(${sticker.rot || 0}rad)`,
    });
    this.frame.classList.remove('hidden');
  };

  private onDown = (event: PointerEvent) => {
    const target = event.target as Element;
    let pickedUp = false;
    if (!this.sticker) {
      // 👆 picks up a sticker that was glued down before
      if (!this.board.enabled || !this.board.selectMode || target !== this.canvas) return;
      const [x, y] = this.board.toLogical(event.clientX, event.clientY);
      const hit = this.board.hitSticker(x, y);
      if (!hit) return;
      this.before = { state: { ...hit }, layer: this.board.strokes.indexOf(hit) };
      this.sticker = this.board.editSticker(hit);
      this.place();
      pickedUp = true;
    }
    event.stopPropagation();
    event.preventDefault();
    const first = !this.fingers.size;
    if (first && !pickedUp && !this.frame.contains(target)) return this.finish();
    const layer = target.closest('.stkFwd, .stkBack');
    if (layer) {
      if (!first) return;
      this.board.layerSticker(this.sticker, layer.matches('.stkFwd') ? 1 : -1);
      return this.place();
    }
    if (first && target.closest('.stkDel')) {
      this.board.removeSticker(this.sticker);
      return this.drop();
    }
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (first) {
      addEventListener('pointermove', this.onMove, { passive: false });
      addEventListener('pointerup', this.onUp);
      addEventListener('pointercancel', this.onUp);
    }
    this.begin(target.closest('.stkRot') ? 'rotate' : target.closest('.stkResize') ? 'resize' : 'move');
  };

  private points = () => [...this.fingers.values()].map(({ x, y }) => this.board.toLogical(x, y));

  private begin(mode: Drag['mode']) {
    if (!this.sticker) return;
    const points = this.points();
    const start = { ...this.sticker };
    this.gesture =
      points.length > 1
        ? { mode: 'pinch', ...between(points), start }
        : { mode, x: points[0][0], y: points[0][1], start };
  }

  private onMove = (event: PointerEvent) => {
    const { sticker, gesture, board } = this;
    if (!sticker || !gesture || !this.fingers.has(event.pointerId)) return;
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.preventDefault();
    const [x, y] = board.toLogical(event.clientX, event.clientY);
    const { start } = gesture;
    if (gesture.mode === 'pinch') {
      const now = between(this.points());
      board.moveSticker(
        sticker,
        start.x + now.x - gesture.x,
        start.y + now.y - gesture.y,
        (start.size * now.distance) / gesture.distance,
        (start.rot || 0) + now.angle - gesture.angle,
      );
    } else if (gesture.mode === 'move') {
      board.moveSticker(sticker, start.x + x - gesture.x, start.y + y - gesture.y, sticker.size);
    } else {
      const dx = x - sticker.x;
      const dy = y - sticker.y;
      if (gesture.mode === 'rotate')
        board.moveSticker(sticker, sticker.x, sticker.y, sticker.size, Math.atan2(dy, dx) + Math.PI / 2);
      else {
        const turn = -(sticker.rot || 0);
        const width = Math.abs(dx * Math.cos(turn) - dy * Math.sin(turn));
        const height = Math.abs(dx * Math.sin(turn) + dy * Math.cos(turn));
        board.moveSticker(sticker, sticker.x, sticker.y, Math.max(width, height) * 2);
      }
    }
    this.place();
  };

  private onUp = (event: PointerEvent) => {
    if (!this.fingers.delete(event.pointerId)) return;
    if (this.fingers.size) this.begin('move');
    else this.stopTracking();
  };

  private stopTracking() {
    this.fingers.clear();
    this.gesture = null;
    removeEventListener('pointermove', this.onMove);
    removeEventListener('pointerup', this.onUp);
    removeEventListener('pointercancel', this.onUp);
  }
}
