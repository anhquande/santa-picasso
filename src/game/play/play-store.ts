// What this device plays in the room. A page load belongs to one room: leaving a game loads the page again.
import { useSyncExternalStore } from 'react';

export type TeamPlay = { kind: 'draw' | 'guide'; room: string; team: string; stopPresence: () => void };
export type PlayerPlay = { kind: 'telephone'; room: string; name: string; avatar: string | null };
export type Play = TeamPlay | PlayerPlay;

let play: Play | null = null;
export const getPlay = () => play;

export const labelOf = ({ name, avatar }: PlayerPlay) => (avatar ? `${avatar} ` : '') + name;
// For the title of the browser tab
export const playerLabel = () => (play && 'name' in play ? labelOf(play) : '');

// The screens of Activity still come from index.html and the old scripts. The same ids must not be on the page
// twice, so the old elements go when a new screen takes over.
const OLD_PARTS = [
  'player',
  'guide',
  'drawActs',
  'palette',
  'bSticker',
  'bSelect',
  'bFill',
  'bEraser',
  'stickerTray',
  'langSwitch',
];

export function startPlay(next: Play) {
  play = next;
  OLD_PARTS.forEach((id) => document.getElementById(id)?.remove());
  show(next.kind === 'guide' ? 'guide' : 'player');
}

// While the device of the host is away, the device of a player leads the game (src/app/referee.ts). That player may
// then start the game again.
const readers = new Set<() => void>();
export function startReferee(room: string) {
  curRef?.stop();
  curRef = referee(room, { onLead: () => readers.forEach((reader) => reader()) });
}
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}
export const useLeads = () => useSyncExternalStore(subscribe, () => !!curRef?.hostAway());
