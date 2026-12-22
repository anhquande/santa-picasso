// Applause for one drawing. The host measures; spectators add their claps with rooms/<room>/fans/<round>/<team>/<device>
// and follow the measurement in rooms/<room>/live.
import { beep } from '../beep';
import { type Result } from '../album/saved-games';
import { type TextKey } from '../texts';
import { type HostGame } from './game';
import { getMeter } from './host-store';
import { net } from '../session/connection';

export type Message = { key: TextKey; params?: Record<string, string | number> };
export type Live = {
  claps: number; // of the room and the spectators
  above: number; // how loud it is, dB above the quiet room
  f?: number; // claps of the spectators
  k: TextKey; // the message
  p?: Message['params'] | null;
  r: number;
  t: string;
  at: number;
};
export type TeamResult = { claps: number; fans?: number; fanN?: number }; // fanN: how many spectators
export const resultOf = ({ results, round = 1 }: HostGame, team: string) =>
  (results?.[round] as (Result & Record<string, TeamResult | undefined>) | undefined)?.[team];

export const loudness = (above: number) => Math.min(100, (above / 35) * 100); // %

// Kept while other screens are shown
export const kept: { micFailed: boolean; quietFor: string; fan: 'mic' | 'tap' | null } = {
  micFailed: false, // then the claps can be typed in
  quietFor: '', // the round for which the quiet room was measured
  fan: null, // how this spectator claps
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const LIVE_EVERY = 250; // ms
const LATE_FANS = 1800; // ms; their devices start a little later

export type Progress = { claps?: number; fans?: number; above?: number; message?: Message; countdown?: string };

export async function measure(room: string, game: HostGame, onProgress: (now: Progress) => void) {
  const { round = 1, revealTeam: team = '', measure: seconds = 8, gameId } = game;
  const meter = getMeter();
  const fansPath = `fans/${round}/${team}`;
  let fans: number[] = [];
  const fanClaps = () => fans.reduce((sum, claps) => sum + claps, 0);
  const tell = (claps: number, above: number, { key, params }: Message) => {
    const now: Live = { claps, above, f: fanClaps(), k: key, p: params || null, r: round, t: team, at: Date.now() };
    net.set(room, 'live', now).catch(() => {});
  };
  let stop = () => {};
  try {
    await meter.init();
    if (game.fans !== false) {
      await net.set(room, fansPath, null).catch(() => {});
      stop = net.on(room, fansPath, (stored: Record<string, number> | null) => {
        fans = Object.values(stored || {})
          .map((claps) => Math.round(Number(claps)) || 0)
          .filter((claps) => claps > 0);
      });
    }
    const thisRound = `${gameId}:${round}`;
    if (kept.quietFor !== thisRound) {
      onProgress({ message: { key: 'quiet' } });
      tell(0, 0, { key: 'quiet' });
      await meter.calibrate(1500);
      kept.quietFor = thisRound;
    }
    for (const countdown of ['3', '2', '1']) {
      onProgress({ countdown });
      beep(600);
      await pause(800);
    }
    onProgress({ claps: 0, fans: 0, message: { key: 'clapNow' } });
    beep(1000, 0.3);
    tell(0, 0, { key: 'clapNow' });

    let told = 0;
    const { claps } = await meter.measure(seconds * 1000, (now) => {
      const message: Message = { key: 'secLeft', params: { s: Math.ceil(now.remain / 1000) } };
      onProgress({ claps: now.claps, fans: fanClaps(), above: now.above, message });
      if (Date.now() - told <= LIVE_EVERY) return;
      told = Date.now();
      tell(now.claps + fanClaps(), now.above, message);
    });
    if (fans.length) {
      onProgress({ above: 0, message: { key: 'fanWait' } });
      await pause(LATE_FANS);
    }
    const total = claps + fanClaps();
    const message: Message = {
      key: fans.length ? 'resultFans' : 'result',
      params: { n: total, f: fanClaps(), k: fans.length },
    };
    onProgress({ claps, fans: fanClaps(), above: 0, message });
    beep(1200, 0.2);
    tell(total, 0, message);
    const result: TeamResult = fans.length ? { claps: total, fans: fanClaps(), fanN: fans.length } : { claps: total };
    await net.set(room, `game/results/${round}/${team}`, result);
    return total;
  } finally {
    stop();
  }
}
