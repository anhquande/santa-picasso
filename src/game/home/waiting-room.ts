// The last room of this host, when the next game can be played there: it is open, no game is running, and somebody else
// is still connected.
import { useRoom } from '../../ui/room-store';
import { type HostGame, type HostTeams } from '../host/game';
import { type Players } from '../ProfileForm';
import { net } from '../session/connection';
import { DEVICE_ID } from '../session/device';
import { readLast } from '../session/recent-rooms';

type Saved<T> = T | null | undefined;

const someoneThere = (players: Saved<Players>, teams: Saved<HostTeams>) =>
  Object.entries(players || {}).some(([id, player]) => player?.online && !player.host && id !== DEVICE_ID) ||
  Object.values(teams || {}).some(
    (team) =>
      (team?.online && team.device !== DEVICE_ID) ||
      Object.entries(team?.guides || {}).some(([id, online]) => online === true && id !== DEVICE_ID),
  );
const mayGoOn = (game: Saved<HostGame>, closed: unknown) =>
  !closed && (game?.phase === 'lobby' || game?.phase === 'final');

// The code of the room, null without one, undefined while the data is loading
export function useWaitingRoom() {
  const room = readLast()?.room;
  const path = (name: string) => (room ? name : null);
  const game = useRoom<HostGame>(room || '', path('game'));
  const closed = useRoom<unknown>(room || '', path('closed'));
  const players = useRoom<Players>(room || '', path('players'));
  const teams = useRoom<HostTeams>(room || '', path('teams'));
  if (!room) return null;
  if ([game, closed, players, teams].includes(undefined)) return undefined;
  return mayGoOn(game, closed) && someoneThere(players, teams) ? room : null;
}

// The same, asked once
export async function findWaitingRoom() {
  const room = readLast()?.room;
  if (!room) return null;
  try {
    const [game, closed, players, teams] = await Promise.all([
      net.get<HostGame>(room, 'game'),
      net.get(room, 'closed'),
      net.get<Players>(room, 'players'),
      net.get<HostTeams>(room, 'teams'),
    ]);
    return mayGoOn(game, closed) && someoneThere(players, teams) ? room : null;
  } catch {
    return null; // not readable now: a new room
  }
}
