// Data of a room as the players read it. Every part can be missing.
import { type Result, type Team } from '../album/saved-games';
import { type PictureId } from '../SantaPicture';

export type TeamGame = {
  play?: string;
  phase?: 'lobby' | 'drawing' | 'collect' | 'reveal' | 'roundEnd' | 'final';
  gameId?: string;
  round?: number;
  restartId?: number; // changes when the host picks another picture for the round
  teamCount?: number;
  order?: PictureId[];
  custom?: unknown;
  paused?: boolean;
  remain?: number;
  endsAt?: number;
  revealTeam?: string;
  results?: Record<number, Result>;
  scores?: Record<string, number>;
  archive?: string;
};
export type RoomTeam = Team & { online?: boolean; device?: string; swap?: string };
export type RoomTeams = Record<string, RoomTeam>;

export const isRunning = ({ phase }: TeamGame) => !!phase && phase !== 'lobby';
