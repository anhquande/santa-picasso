// What the home page shows: the start, the list of games, or the way into a room
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { type TeamLink } from './JoinForm';

export type HomeView =
  | { name: 'main' }
  | { name: 'games' }
  | { name: 'room'; room: string; message?: string }
  | { name: 'link'; link: TeamLink };

type Home = {
  view: HomeView;
  connected: boolean; // the page is shown before the database is connected
};

let home: Home = { view: { name: 'main' }, connected: false };
const readers = new Set<() => void>();
function change(next: Partial<Home>) {
  home = { ...home, ...next };
  flushSync(() => readers.forEach((reader) => reader()));
}
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}

export const showHome = (view: HomeView) => change({ view });
export function setConnected() {
  change({ connected: true });
  document.body.dataset.ready = '1'; // the tests wait for this
}
export const useHome = () => useSyncExternalStore(subscribe, () => home);
