// A typed room code: what is allowed, and whether the room is open
import { useRef, useState } from 'react';
import { useT, type TextKey } from '../texts';
import { forgetRoom } from '../session/recent-rooms';
import { net } from '../session/connection';
import { isClosed } from '../session/closed';

export const cleanCode = (text: string) =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

// The input of a room code with its check. "current" is the room the player is in.
export function useRoomCode(onOpen: (room: string) => void, current = '') {
  const t = useT();
  const [code, setCode] = useState('');
  const [error, setError] = useState<{ key: TextKey; room: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const fail = (key: TextKey, room = '') => {
    setError({ key, room });
    if (room) ref.current?.select();
    else ref.current?.focus();
  };
  const submit = async (room = code) => {
    if (busy) return;
    setCode(room);
    setError(null);
    if (!/^[A-Z0-9]{4,6}$/.test(room)) return fail(room ? 'codeBad' : 'enterRoom');
    if (room === current) return setError({ key: 'roomSwSame', room });
    setBusy(true);
    const game = await net.get(room, 'game').catch(() => null);
    const closed = !!game && (await isClosed(room));
    setBusy(false);
    if (closed) forgetRoom(room);
    if (!game || closed) return fail(closed ? 'roomClosed' : 'roomNotFound', room);
    onOpen(room);
  };

  return {
    submit,
    busy,
    error: error && t(error.key, { room: error.room }),
    focus: () => ref.current?.focus(),
    input: {
      ref,
      maxLength: 6,
      autoComplete: 'off',
      autoCapitalize: 'characters',
      autoCorrect: 'off',
      spellCheck: false,
      enterKeyHint: 'go' as const,
      value: code,
      onChange: (event: { target: HTMLInputElement }) => {
        setCode(cleanCode(event.target.value));
        setError(null);
      },
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) void submit();
      },
    },
  };
}

// Loads the page again, so that nothing of the old room keeps running.
export function goToRoom(room: string) {
  try {
    sessionStorage.removeItem('santa-noauto');
  } catch {
    // no storage: nothing to remove
  }
  location.assign(`${location.pathname}?join=${room}`);
}
