// What this device plays in the room. A page load belongs to one room: leaving a game loads the page again.
import { useSyncExternalStore } from 'react';
import { curRef, referee, setCurRef } from '../rules/referee';
import { show } from '../page';

export type TeamPlay = { kind: 'draw' | 'guide'; room: string; team: string; stopPresence: () => void };
type Player = { room: string; name: string; avatar: string | null };
export type PlayerPlay = ({ kind: 'telephone' } | { kind: 'activity' }) & Player;
export type Play = TeamPlay | PlayerPlay;

let play: Play | null = null;
export const getPlay = () => play;

export const labelOf = ({ name, avatar }: Pick<PlayerPlay, 'name' | 'avatar'>) => (avatar ? `${avatar} ` : '') + name;
// For the title of the browser tab
export const playerLabel = () => (play && 'name' in play ? labelOf(play) : '');

// The player has changed name and avatar on the waiting screen
export function renamePlay(name: string, avatar: string) {
  if (play && 'name' in play) play = { ...play, name, avatar };
}

export function startPlay(next: Play) {
  play = next;
  show(next.kind === 'guide' ? 'guide' : 'player');
}

// While the device of the host is away, the device of a player leads the game (src/game/rules/referee.ts). That player may
// then start the game again.
const readers = new Set<() => void>();
export function startReferee(room: string) {
  curRef?.stop();
  setCurRef(referee(room, { onLead: () => readers.forEach((reader) => reader()) }));
}
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}
export const useLeads = () => useSyncExternalStore(subscribe, () => !!curRef?.hostAway());
