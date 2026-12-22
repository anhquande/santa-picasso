// The game as the host reads it: all games in one type, because the host may switch between them in the lobby
import { type ActivityLive } from '../activity/game';
import { type Player } from '../ProfileForm';
import { type RoomTeam, type TeamGame } from '../play/game';
import { type LiveTelephone } from '../telephone/game';
import { type GameConfig } from './settings';
import { type ListSummary } from './word-lists';
import { AVATARS } from '../rules/people';

export type HostGame = Omit<TeamGame, 'phase'> &
  Pick<LiveTelephone, 'ring' | 'names' | 'avs' | 'steps' | 'step' | 'out' | 'up'> &
  Pick<ActivityLive, 'turn' | 'host'> & {
    phase?: TeamGame['phase'] | LiveTelephone['phase'] | ActivityLive['phase'];
    totalRounds?: number;
    duration?: number; // seconds of a round
    measure?: number; // seconds of applause
    fans?: boolean; // spectators clap too
    hostPlay?: boolean; // false: the host does not play
    wl?: ListSummary | null; // the word list in use, without one the built-in words
    cfg?: GameConfig;
  };

export type HostTeam = RoomTeam & {
  who?: Player; // the drawer
  guides?: Record<string, boolean>; // true while connected
  gwho?: Record<string, Player>;
};
export type HostTeams = Record<string, HostTeam>;
export type Blocked = Record<string, (Player & { at?: number }) | true> | null | undefined;

export type RoomPlayer = Player & { id: string; name: string };

// In the order in which they came
export const playersIn = (players: Record<string, Player> | null | undefined): RoomPlayer[] =>
  Object.entries(players || {})
    .filter(([, player]) => player?.name)
    .map(([id, player]) => ({ ...player, name: player.name!, id }))
    .sort((a, b) => (a.at || 0) - (b.at || 0));

const MAX_NAME = 20;
export const shortName = (player?: Player | null) => (player?.name ? String(player.name).slice(0, MAX_NAME) : '');
export const withAvatar = (player?: Player | null) =>
  shortName(player) && (AVATARS.includes(player!.av!) ? `${player!.av} ` : '') + shortName(player);

export const guidesOf = (team: HostTeam | undefined, blocked: Blocked) =>
  Object.entries(team?.guides || {})
    .filter(([id, online]) => online === true && !blocked?.[id])
    .map(([id]) => id);

// The device that draws for the team is connected and not blocked.
export const hasDrawer = (team: HostTeam | undefined, blocked: Blocked) =>
  !!team?.online && !(team.device && blocked?.[team.device]);
