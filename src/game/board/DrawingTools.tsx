// The tools in the bar on the left: undo, clear, colours, stickers, select, fill, eraser
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../texts';
import { COLORS } from './board';
import { type Drawing } from './useDrawing';

const SURE_FOR = 2500; // ms

export function DrawingTools({ drawing }: { drawing: Drawing }) {
  const t = useT();
  const { tool, color } = drawing;
  const on = (name: string, active: boolean) => (active ? `${name} on` : name);
  return createPortal(
    <>
      <div id="drawActs" className="drawActs">
        <button id="bUndo" type="button" className="drawAct" title={t('undo')} onClick={drawing.undo}>
          <span className="daIc" aria-hidden="true">
            ↩️
          </span>
          <span className="daLb">{t('undoS')}</span>
        </button>
        <ClearButton drawing={drawing} />
      </div>
      <div id="palette" className="palette crayons">
        {COLORS.map((option) => (
          <button
            key={option}
            type="button"
            className={on('swatch', option === color)}
            data-c={option}
            aria-label={option}
            onClick={() => drawing.pickColor(option)}
          >
            <Crayon color={option} />
          </button>
        ))}
      </div>
      <button
        id="bSticker"
        type="button"
        className="stickerTool"
        title={t('stickers')}
        aria-label="Stickers"
        style={{ color }}
        onClick={drawing.toggleTray}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path
            d="M50 7 L61 38 L94 39 L68 59 L77 91 L50 72 L23 91 L32 59 L6 39 L39 38 Z"
            fill="currentColor"
            stroke="#2a2350"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M70 64 C62 52 82 48 80 62 C78 72 90 74 86 84 C82 94 64 92 66 80"
            fill="#ff6fb5"
            stroke="#2a2350"
            strokeWidth="4"
            strokeLinejoin="round"
            opacity=".95"
          />
        </svg>
      </button>
      <button
        id="bSelect"
        type="button"
        className={on('selectTool', tool === 'select')}
        title={t('selectTool')}
        aria-label="Select"
        onClick={() => drawing.pickTool('select')}
      >
        👆
      </button>
      <button
        id="bFill"
        type="button"
        className={on('fillTool', tool === 'fill')}
        title={t('fill')}
        aria-label="Fill"
        style={{ color }}
        onClick={() => drawing.pickTool('fill')}
      >
        <svg viewBox="0 0 100 70" aria-hidden="true">
          <g stroke="rgba(42,35,80,.45)" strokeWidth="2.5" strokeLinejoin="round">
            <path d="M14 22 L62 22 L56 64 Q38 69 20 64 Z" fill="#cfd8e3" />
            <ellipse cx="38" cy="22" rx="24" ry="7" fill="currentColor" />
            <path d="M60 22 Q80 24 84 40 Q86 52 80 60 Q74 52 76 42 Q74 32 60 30 Z" fill="currentColor" />
          </g>
          <path d="M16 14 Q38 -6 60 14" fill="none" stroke="rgba(42,35,80,.55)" strokeWidth="3" strokeLinecap="round" />
          <rect x="20" y="32" width="6" height="24" rx="3" fill="#fff" opacity=".6" />
        </svg>
      </button>
      <button
        id="bEraser"
        type="button"
        className={on('eraserTool', tool === 'eraser')}
        title={t('eraser')}
        aria-label="Eraser"
        onClick={() => drawing.pickTool('eraser')}
      >
        <svg viewBox="0 0 100 40" aria-hidden="true">
          <rect x="2" y="4" width="70" height="32" rx="6" fill="#ff8fb8" stroke="rgba(42,35,80,.35)" strokeWidth="2" />
          <rect x="62" y="4" width="36" height="32" rx="6" fill="#4f7cff" stroke="rgba(42,35,80,.35)" strokeWidth="2" />
          <rect x="10" y="10" width="40" height="5" rx="2.5" fill="#fff" opacity=".55" />
        </svg>
      </button>
    </>,
    document.querySelector('#appSide .sideTop')!,
  );
}

// The first click asks "Sure?", the second one clears the board.
function ClearButton({ drawing }: { drawing: Drawing }) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setAsking(false), SURE_FOR);
    return () => clearTimeout(timer);
  }, [asking]);
  return (
    <button
      id="bClear"
      type="button"
      className={`drawAct${asking ? ' arm' : ''}`}
      title={t('clear')}
      onClick={() => {
        drawing.finishSticker();
        if (drawing.refs.board.current!.isEmpty()) return;
        if (asking) drawing.clear();
        setAsking(!asking);
      }}
    >
      <span className="daIc" aria-hidden="true">
        🗑️
      </span>
      <span className="daLb">{t(asking ? 'clearSure' : 'clearS')}</span>
    </button>
  );
}

const Crayon = ({ color }: { color: string }) => (
  <svg viewBox="0 0 100 30" aria-hidden="true">
    <g stroke="rgba(42,35,80,.35)" strokeWidth="1.5" strokeLinejoin="round">
      <rect x="1" y="3" width="66" height="24" rx="4" fill={color} />
      <rect x="14" y="3" width="34" height="24" fill="#fff" fillOpacity=".28" />
      <path d="M67 3 L88 11 L88 19 L67 27 Z" fill="#f4d3a6" />
      <path d="M88 11 L99 15 L88 19 Z" fill={color} />
    </g>
    <rect x="4" y="6" width="58" height="3" rx="1.5" fill="#fff" opacity=".35" />
  </svg>
);
