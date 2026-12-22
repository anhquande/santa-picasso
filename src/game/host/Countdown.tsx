// The big clock of the host. The last five seconds beep.
import { useEffect, useRef } from 'react';
import { useNow } from '../activity/hooks';
import { beep } from '../beep';
import { type HostGame } from './game';
import { net } from '../session/connection';
import { fmt } from '../browser';

const LAST_SECONDS = 10_000; // ms; the clock turns yellow

type Props = { id: string; game: HostGame; silent: boolean; children?: string };

// "children" replaces the time.
export function Countdown({ id, game: { paused, remain, endsAt = 0 }, silent, children }: Props) {
  const ticking = !paused && !children;
  const left = endsAt - useNow(ticking);
  const seconds = Math.ceil(left / 1000);
  const first = useRef(true);
  useEffect(() => {
    if (!first.current && ticking && !silent && seconds <= 5 && seconds > 0) beep(660);
    first.current = false;
  }, [seconds]);
  return (
    <div id={id} className={`timer${ticking && left < LAST_SECONDS ? ' warn' : ''}`}>
      {children || (paused ? `⏸ ${fmt(remain)}` : fmt(left))}
    </div>
  );
}

export const togglePause = ({ paused, remain = 0, endsAt = 0 }: HostGame) =>
  paused ? { paused: false, endsAt: net.now() + remain } : { paused: true, remain: Math.max(0, endsAt - net.now()) };
