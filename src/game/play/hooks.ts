import { useEffect, useRef, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { isRunning, type TeamGame } from './game';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { leaveGuard, navBack, setLeaveGuard } from '../navigation';

// Calls onEnd once when the time is over.
export function useTimeUp(endsAt: number | undefined, running: boolean, onEnd: () => void) {
  const call = useRef(onEnd);
  useEffect(() => {
    call.current = onEnd;
  });
  useEffect(() => {
    if (!running || !endsAt) return;
    const timer = setInterval(() => {
      if (endsAt > net.now()) return;
      clearInterval(timer);
      call.current();
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt, running]);
}

// A blocked player only watches the round, also when the block ends in the middle of it: they play again from the
// next one. The round is kept in the tab, so that loading the page again does not change that.
export function useBench(room: string, game: TeamGame) {
  const key = `santa-blkr:${room}`;
  const blocked = !!useRoom<Record<string, unknown>>(room, 'blocked')?.[DEVICE_ID];
  const [missed, setMissed] = useState(() => sessionStorage.getItem(key));
  const round = `${game.gameId || ''}:${game.round || 0}`;
  const running = isRunning(game);
  useEffect(() => {
    if (!blocked || !running) return;
    setMissed(round);
    sessionStorage.setItem(key, round);
  }, [blocked, running, round, key]);
  const drawing = game.phase === 'drawing' || game.phase === 'collect';
  return { blocked, benched: drawing && (blocked || missed === round) };
}

// Asks before the room is left (⬅, another room, the browser's back button).
export function useLeaveGuard(question: string | null, active = true) {
  useEffect(() => {
    if (!active) return; // the page of the host has its own
    setLeaveGuard(() => {
      if (question && !confirm(question)) return false;
      rememberLeaving();
      return true;
    });
  }, [question, active]);
}

// The page before must not join the room again by itself.
export const rememberLeaving = () => sessionStorage.setItem('santa-noauto', '1');

// ⬅
export function leaveRoom() {
  if (leaveGuard && !leaveGuard()) return;
  setLeaveGuard(null);
  navBack();
}
