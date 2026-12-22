// A running game of Telephone as the players read it
import { type TelephoneGame } from '../album/saved-games';
import { type ChatMessage } from '../chat/messages';
import { DEVICE_ID } from '../session/device';
import { chStory, entMsgs } from '../rules/telephone';

export type LiveTelephone = Partial<Omit<TelephoneGame, 'play'>> & {
  play?: string;
  phase?: 'lobby' | 'chain' | 'show' | 'final';
  gameId?: string;
  step?: number;
  out?: string[]; // blocked when the step began: they wait for the next one
  done?: number; // players who have finished the step
  up?: boolean; // the time is over
  paused?: boolean;
  remain?: number;
  endsAt?: number;
  archive?: string;
};

// What this device does now
export type Step = {
  number: number;
  story: number;
  kind: 'draw' | 'desc';
  key: string;
  path: string; // of the answer
};

export function currentStep(room: string, game: LiveTelephone): Step | null {
  const { phase, ring = [], step = 0, gameId } = game;
  const seat = ring.indexOf(DEVICE_ID);
  if (phase !== 'chain' || seat < 0) return null;
  const story: number = chStory(game, seat, step);
  return {
    number: step,
    story,
    kind: step % 2 ? 'draw' : 'desc',
    key: `${gameId}:${step}`,
    path: `chain/s${story}/e${step}`,
  };
}

export const messagesOf = (entry: unknown): ChatMessage[] =>
  entMsgs(entry).map(({ k, ...message }: Omit<ChatMessage, 'key'> & { k: string }) => ({ ...message, key: k }));

// The strokes of a step in the browser's storage
export const strokesOf = (room: string) => `santa-chain:${room}:`;
