import { useEffect, useState } from 'react';
import { type LiveTurn } from './game';
import { net } from '../session/connection';

// The time of the server, read again and again while it is needed
export function useNow(active: boolean, every = 250): number {
  const [now, setNow] = useState<number>(() => net.now());
  useEffect(() => {
    if (!active) return;
    setNow(net.now());
    const timer = setInterval(() => setNow(net.now()), every);
    return () => clearInterval(timer);
  }, [active, every]);
  return now;
}

const CARD_SHOWN = 3300; // ms

// The first seconds after a word was chosen: the card turns over and shows its points.
export function useFreshCard({ state, pickAt = 0 }: LiveTurn) {
  const [faded, setFaded] = useState(0);
  const fresh = state === 'draw' && !!pickAt && faded !== pickAt && net.now() - pickAt < CARD_SHOWN;
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => setFaded(pickAt), CARD_SHOWN);
    return () => clearTimeout(timer);
  }, [fresh, pickAt]);
  return fresh;
}
