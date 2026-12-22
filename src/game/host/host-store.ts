// The room this device shows on the big screen: as the host, or as a spectator who only watches.
import { useSyncExternalStore } from 'react';
import { type Meter } from '../dialogs/MicDialog';
import { net } from '../session/connection';
import { Applause } from '../../applause';

export type Host = { room: string; watch: boolean };

let host: Host | null = null; // a page load belongs to one room
export const getHost = () => host;
export const setHost = (next: Host) => {
  host = next;
};

export async function saveGame(change: Record<string, unknown>) {
  if (host && !host.watch) await net.update(host.room, 'game', change);
}

// Measures applause. The microphone stays open for the whole game.
let meter: Meter | null = null;
export const getMeter = (): Meter => (meter ??= new Applause() as Meter);

// ---- confetti, thrown by the referee when a word was guessed ----
let cheers = 0;
const readers = new Set<() => void>();
export function cheer() {
  cheers++;
  readers.forEach((reader) => reader());
}
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}
export const useCheers = () => useSyncExternalStore(subscribe, () => cheers);

// ---- for the title of the browser tab ----
let title = { round: '', final: false };
export const getHostTitle = () => title;
export const setHostTitle = (next: typeof title) => {
  title = next;
};
