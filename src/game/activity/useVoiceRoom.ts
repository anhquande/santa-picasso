// The voice of a player during a turn: tells the others who is speaking. Nothing is sent once the turn is over.
import { useEffect, useRef } from 'react';
import { net } from '../session/connection';

export function useSpeaking(room: string, path: string, value: object) {
  return (on: boolean) => {
    net.set(room, path, on ? { ...value, at: net.now() } : null).catch(() => {});
  };
}

// false after the component has gone: a recording may still be on its way
export function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return alive;
}
