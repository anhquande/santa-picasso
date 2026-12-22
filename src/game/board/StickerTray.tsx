// The stickers next to their button: drag one onto the board, or touch it to get it in the middle
import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { type Drawing } from './useDrawing';
import { Board } from '../../board';

const SIZE = 96; // pixels of a picture
const DRAG_FROM = 8; // pixels: less is a touch
const CENTER = [600, 450];

export function StickerTray({ drawing }: { drawing: Drawing }) {
  const tray = useRef<HTMLDivElement>(null);
  const { closeTray } = drawing;
  useLayoutEffect(() => {
    const button = document.getElementById('bSticker')!.getBoundingClientRect();
    Object.assign(tray.current!.style, {
      left: `${button.right + 12}px`,
      top: `${Math.max(8, Math.min(innerHeight - 330, button.top - 140))}px`,
    });
  }, []);
  const close = useRef(closeTray);
  useEffect(() => {
    const onDown = ({ target }: PointerEvent) => {
      if (!tray.current?.contains(target as Node) && !(target as Element).closest('#bSticker')) close.current();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, []);

  // The listeners are on the window: the tray is closed as soon as the sticker leaves it.
  const take = (event: React.PointerEvent<HTMLButtonElement>, kind: string) => {
    event.preventDefault();
    const { clientX, clientY } = event;
    const picture = event.currentTarget.querySelector('canvas')!;
    let ghost: HTMLCanvasElement | null = null;
    const onMove = (move: PointerEvent) => {
      if (!ghost && Math.hypot(move.clientX - clientX, move.clientY - clientY) > DRAG_FROM) {
        ghost = document.createElement('canvas');
        ghost.width = ghost.height = SIZE;
        ghost.className = 'stkGhost';
        ghost.getContext('2d')!.drawImage(picture, 0, 0);
        document.body.appendChild(ghost);
        closeTray();
      }
      if (ghost) Object.assign(ghost.style, { left: `${move.clientX}px`, top: `${move.clientY}px` });
    };
    const onUp = (up: PointerEvent) => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      closeTray();
      let [x, y] = CENTER;
      if (ghost) {
        ghost.remove();
        ghost.width = ghost.height = 0; // frees its memory at once on Safari
        const canvas = drawing.refs.canvas.current!.getBoundingClientRect();
        const inside =
          up.clientX >= canvas.left &&
          up.clientX <= canvas.right &&
          up.clientY >= canvas.top &&
          up.clientY <= canvas.bottom;
        if (up.type === 'pointercancel' || !inside) return;
        [x, y] = drawing.refs.board.current!.toLogical(up.clientX, up.clientY);
      }
      drawing.addSticker(kind, x, y);
    };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
  };

  return createPortal(
    <div id="stickerTray" className="stickerTray" ref={tray}>
      {(Board.STICKERS as string[]).map((kind) => (
        <button key={kind} type="button" className="stk" data-k={kind} onPointerDown={(event) => take(event, kind)}>
          <StickerPicture kind={kind} color={drawing.color} />
        </button>
      ))}
    </div>,
    document.body,
  );
}

function StickerPicture({ kind, color }: { kind: string; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current!.getContext('2d')!;
    context.clearRect(0, 0, SIZE, SIZE);
    Board.drawSticker(context, { sticker: kind, x: SIZE / 2, y: SIZE / 2, size: 84, color });
  }, [kind, color]);
  return <canvas ref={ref} width={SIZE} height={SIZE} />;
}
