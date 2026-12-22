// Canvas with stickers, brushes on the right, and the message that covers it while nobody may draw
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useT } from '../texts';
import { BRUSHES } from './board';
import { StickerTray } from './StickerTray';
import { type Drawing } from './useDrawing';
import { Board } from '../../board';

const PREVIEW_SCALE = 1.4;

type Props = {
  drawing: Drawing;
  chat: 'none' | 'folded' | 'open'; // next to the board; on an upright iPad below it
  cover?: ReactNode;
};

export function DrawingBoard({ drawing, chat, cover }: Props) {
  const t = useT();
  const { canvas, frame } = drawing.refs;
  const area = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const fit = () => {
      const { clientWidth } = wrap.current!;
      // Upright with an open chat: only as high as needed, the chat gets the rest.
      const upright = matchMedia('(orientation: portrait)').matches && chat === 'open';
      area.current!.style.flex = upright ? `0 1 ${Math.round((clientWidth * 3) / 4) + 12}px` : '';
      const unit = Math.min(clientWidth / 4, wrap.current!.clientHeight / 3);
      Object.assign(canvas.current!.style, { width: `${unit * 4}px`, height: `${unit * 3}px` });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap.current!);
    addEventListener('resize', fit);
    return () => {
      observer.disconnect();
      removeEventListener('resize', fit);
    };
  }, [canvas, chat]);

  return (
    <div className="boardArea" ref={area}>
      <div className="boardWrap" ref={wrap}>
        <canvas id="board" ref={canvas} />
        <div id="stickerSel" className="stickerSel hidden" ref={frame}>
          <button type="button" className="stkDel" aria-label="Delete">
            ✖
          </button>
          <div className="stkRot" aria-label="Rotate">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M19 12a7 7 0 1 1-2.05-4.95"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M19.5 3.5v5h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="stkResize" />
          <button type="button" className="stkFwd" title={t('layerUp')} aria-label="Forward">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="9" width="12" height="12" rx="2" fill="#cfc6ff" />
              <rect x="9" y="3" width="12" height="12" rx="2" fill="currentColor" />
            </svg>
          </button>
          <button type="button" className="stkBack" title={t('layerDown')} aria-label="Backward">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9" y="3" width="12" height="12" rx="2" fill="#cfc6ff" />
              <rect x="3" y="9" width="12" height="12" rx="2" fill="currentColor" />
            </svg>
          </button>
        </div>
        {cover && (
          <div id="pOverlay" className="overlay">
            <div id="pMsg">{cover}</div>
          </div>
        )}
      </div>
      <div id="brushCol" className={`brushCol${drawing.color === '#ffffff' ? ' lightC' : ''}`}>
        {BRUSHES.map((brush) => (
          <button
            key={brush.key}
            type="button"
            className={`brush${drawing.tool === 'brush' && drawing.brush === brush ? ' on' : ''}`}
            data-w={brush.width}
            title={t(brush.key)}
            aria-label={brush.key}
            onClick={() => drawing.pickBrush(brush)}
          >
            <BrushPreview kind={brush.kind} width={brush.width} color={drawing.color} />
          </button>
        ))}
      </div>
      {drawing.trayOpen && <StickerTray drawing={drawing} />}
    </div>
  );
}

function BrushPreview({ kind, width, color }: { kind: string; width: number; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    Board.preview(ref.current, kind, width, color, PREVIEW_SCALE);
  }, [kind, width, color]);
  return <canvas ref={ref} width="120" height="84" />;
}
