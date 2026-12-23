// Small parts of the drawer's and the guide's screen
import { useEffect, useState } from 'react';
import { dialogs } from '../dialogs';
import { useT } from '../texts';
import { net } from '../session/connection';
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
