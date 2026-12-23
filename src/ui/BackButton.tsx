// ⬅ in the top left corner, the same on every screen. In a room it has to be held for 5 seconds: children touch it
// by accident. The ring shows how long; a short touch only shows a note.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

const HOLD = 5000; // ms
const HINT = 2500;
const SLIP = 12; // px a finger may slide over the edge

type Props = {
  label: string;
  hold?: boolean;
  onBack: () => void;
};

export function BackButton({ label, hold = false, onBack }: Props) {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const leave = useRef(onBack);
  useEffect(() => {
    leave.current = onBack;
  });
  useEffect(() => {
    if (!holding) return;
    const element = button.current!;
    const start = performance.now();
    let frame = requestAnimationFrame(function draw() {
      const left = 1 - (performance.now() - start) / HOLD;
      element.style.setProperty('--p', String(Math.max(0, left)));
      if (left > 0) {
        frame = requestAnimationFrame(draw);
        return;
      }
      setHolding(false);
      leave.current();
    });
    return () => {
      cancelAnimationFrame(frame);
      element.style.setProperty('--p', '1');
    };
  }, [holding]);
  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(false), HINT);
    return () => clearTimeout(timer);
  }, [hint]);

  const press = () => {
    setHint(false);
    setHolding(true);
  };
  const release = () => {
    if (!holding) return;
    setHolding(false);
    setHint(true);
  };
  const isKey = (event: KeyboardEvent) => event.key === 'Enter' || event.key === ' ';
  const whileHolding = {
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      if (event.button) return; // only the main button of a mouse
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      press();
    },
    onPointerMove: ({ clientX: x, clientY: y, currentTarget }: PointerEvent<HTMLButtonElement>) => {
      const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
      if (x < left - SLIP || x > right + SLIP || y < top - SLIP || y > bottom + SLIP) release();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onKeyDown: (event: KeyboardEvent) => {
      if (!isKey(event)) return;
      event.preventDefault();
      if (!event.repeat) press();
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (isKey(event)) release();
    },
    onBlur: release,
  };
  return (
    <div className="backBox">
      <button
        id="btnBack"
        type="button"
        ref={button}
        className={`backBtn${holding ? ' holding' : ''}`}
        title={label}
        aria-label={label}
        onContextMenu={(event) => event.preventDefault()}
        {...(hold ? whileHolding : { onClick: onBack })}
      >
        ⬅
      </button>
      {hint && (
        <span id="backHint" className="backHint" role="status">
          {label}
        </span>
      )}
    </div>
  );
}
