// Small parts of the drawer's and the guide's screen
import { useEffect, useRef, useState } from 'react';
import { dialogs } from '../dialogs';
import { useT } from '../texts';
import { rememberLeaving } from './hooks';
import { net } from '../session/connection';
import { navBack, setLeaveGuard } from '../navigation';
import { SITE_URL, fmt } from '../browser';
import { albumUrl } from '../album/archive';

export function RoomChip({ room }: { room: string }) {
  const t = useT();
  return (
    <button type="button" className="roomChip" title={t('roomSwTip')} onClick={() => void dialogs.switchRoom(room)}>
      🔑 <b>{room}</b>
      <i className="rcSw">🔁</i>
    </button>
  );
}

// 🌐 the real database, 🏠 the emulator on the laptop
export function ModeIcon() {
  const t = useT();
  if (net.mode === 'local') return null;
  return (
    <span className="modeIcon" title={t(net.emu ? 'modeOffline' : 'modeOnline')}>
      {net.emu ? '🏠' : '🌐'}
    </span>
  );
}

export function HelpButton({ id, className = '' }: { id: string; className?: string }) {
  const t = useT();
  return (
    <button
      id={id}
      type="button"
      className={`gHelpBtn ${className}`}
      title={t('helpTitle')}
      aria-label="Help"
      onClick={() => void dialogs.gameInfo()}
    >
      ❓
    </button>
  );
}

export type Clock = { running: boolean; paused?: boolean; remain?: number; endsAt?: number };

export function RoundTimer({ id, running, paused, remain, endsAt }: Clock & { id: string }) {
  const [now, setNow] = useState(() => net.now());
  const ticking = running && !paused;
  useEffect(() => {
    if (!ticking) return;
    setNow(net.now());
    const timer = setInterval(() => setNow(net.now()), 250);
    return () => clearInterval(timer);
  }, [ticking]);
  return (
    <div id={id} className="pTimer">
      {running && (paused ? `⏸ ${fmt(remain)}` : `⏱ ${fmt((endsAt || 0) - now)}`)}
    </div>
  );
}

const HOLD = 5000; // ms
const HINT = 2500;

// ⬅ of the drawing board has to be held for 5 seconds: children touch it by accident. The ring shows how long.
export function HoldBackButton() {
  const t = useT();
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!holding) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function draw() {
      const left = 1 - (performance.now() - start) / HOLD;
      button.current!.style.setProperty('--p', String(Math.max(0, left)));
      if (left > 0) {
        frame = requestAnimationFrame(draw);
        return;
      }
      setHolding(false);
      setLeaveGuard(null);
      rememberLeaving();
      navBack();
    });
    const element = button.current!;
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
  const release = () => {
    if (!holding) return;
    setHolding(false);
    setHint(true);
  };
  return (
    <span className="pBackWrap">
      <button
        id="pBack"
        type="button"
        ref={button}
        className={`pBack${holding ? ' holding' : ''}`}
        title={t('holdBack')}
        aria-label="Back"
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          setHint(false);
          setHolding(true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(event) => event.preventDefault()}
      >
        ⬅
      </button>
      {hint && (
        <span id="pBackHint" className="pBackHint">
          {t('holdBack')}
        </span>
      )}
    </span>
  );
}

export function FullscreenButton() {
  return (
    <button
      id="bFull"
      type="button"
      onClick={() => {
        const page = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
        if (document.fullscreenElement) void document.exitFullscreen();
        else if (page.requestFullscreen) void page.requestFullscreen();
        else page.webkitRequestFullscreen?.();
      }}
    >
      ⛶
    </button>
  );
}

// After the last round: album, a room of one's own, feedback, another room.
export function AfterGame({ room, archive }: { room: string; archive?: string }) {
  const t = useT();
  return (
    <>
      {archive && (
        <a className="albLink" target="_blank" rel="noreferrer" href={albumUrl(room, archive)}>
          {t('albumBtn')}
        </a>
      )}
      <br />
      <a className="albLink hostOwn" target="_blank" rel="noopener" href={`${SITE_URL}?ref=final`}>
        {t('hostOwn')}
      </a>
      <br />
      <button type="button" className="albLink fbOpen" onClick={() => void dialogs.feedback()}>
        {t('fbShort')}
      </button>
      <br />
      <button type="button" className="albLink" onClick={() => void dialogs.switchRoom(room)}>
        {t('roomOther')}
      </button>
    </>
  );
}
