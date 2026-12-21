// What this device plays in the room. A page load belongs to one room: leaving a game loads the page again.
export type Play = { kind: 'draw' | 'guide'; room: string; team: string; stopPresence: () => void };

let play: Play | null = null;
export const getPlay = () => play;

// The screens of Telephone and Activity still come from index.html and the old scripts. The same ids must not be
// on the page twice, so the old elements go when a new screen takes over.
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
  show(next.kind === 'draw' ? 'player' : 'guide');
}
