// Blind Draw: the host plays too, in a team. The place is stored like that of every player: teams/<team>/device and
// "who" for the drawer, teams/<team>/guides and "gwho" for a guide. In the room the host can only describe, because
// this screen shows the picture; that is stored as a guide as well.
import { useEffect, useRef } from 'react';
import { dialogs } from '../dialogs';
import { type HostGame, type HostTeams } from './game';
import { net } from '../session/connection';
import { DEVICE_ID, loadProfile, uniqueTabId } from '../session/device';
import { isSolo } from '../rules/kinds';
import { ALL_TEAMS, teamsOf } from '../rules/teams';

export type Seat = { team: string; role: 'draw' | 'guide' };

export function seatOf(teams: HostTeams): Seat | null {
  for (const team of ALL_TEAMS) {
    const { device, who, guides, gwho } = teams[team] || {};
    if (device === DEVICE_ID && who?.host) return { team, role: 'draw' };
    if (guides && DEVICE_ID in guides && gwho?.[DEVICE_ID]?.host) return { team, role: 'guide' };
  }
  return null;
}
export const playerOf = (teams: HostTeams, { team, role }: Seat) =>
  role === 'draw' ? teams[team]?.who : teams[team]?.gwho?.[DEVICE_ID];

const leaveSeat = (room: string, { team, role }: Seat) =>
  net.update(
    room,
    `teams/${team}`,
    role === 'draw'
      ? { device: null, who: null, online: null }
      : { [`guides/${DEVICE_ID}`]: null, [`gwho/${DEVICE_ID}`]: null },
  );

const saveWho = (room: string, { team, role }: Seat, { name, av }: { name: string; av?: string | null }) =>
  net.set(room, `teams/${team}/${role === 'draw' ? 'who' : `gwho/${DEVICE_ID}`}`, { name, av: av || null, host: true });

const askProfile = (name?: string, av?: string | null) =>
  dialogs.profile({ name, av, host: { players: {}, knownName: name } });

export async function editSeat(room: string, teams: HostTeams, seat: Seat) {
  const { name, av } = playerOf(teams, seat) || {};
  const saved = await askProfile(name, av);
  if (saved) await saveWho(room, seat, saved);
}

// null: the host does not play
export async function takeSeat(room: string, teams: HostTeams, seat: Seat | null) {
  const before = seatOf(teams);
  if (!seat) return before && leaveSeat(room, before);
  const profile = loadProfile() || (await askProfile());
  if (!profile) return;
  if (!before) await uniqueTabId();
  if (before) await leaveSeat(room, before);
  const { team, role } = seat;
  await saveWho(room, seat, profile);
  await net.set(
    room,
    `teams/${team}/${role === 'draw' ? 'device' : `guides/${DEVICE_ID}`}`,
    role === 'draw' ? DEVICE_ID : true,
  );
}

// The place of the host. It is given up when the game or the number of teams changes.
export function useHostSeat(room: string, game: HostGame, teams: HostTeams, watch: boolean): Seat | null {
  const stored = watch ? null : seatOf(teams);
  const { phase, play = null } = game;
  const valid = !!stored && !isSolo(game) && teamsOf(game).includes(stored.team);
  const { team, role } = stored || {};

  const lastPlay = useRef(play);
  const changed = lastPlay.current !== play;
  useEffect(() => {
    lastPlay.current = play;
    if (stored && phase === 'lobby' && (changed || !valid)) void leaveSeat(room, stored);
  }, [room, phase, play, valid]);
  useEffect(() => {
    if (!team || !valid) return;
    return net.presence(room, `teams/${team}/${role === 'draw' ? 'online' : `guides/${DEVICE_ID}`}`);
  }, [room, team, role, valid]);
  return valid ? stored : null;
}
