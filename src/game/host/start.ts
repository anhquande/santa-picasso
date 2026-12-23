// "Start" in the lobby. The referee (src/game/rules/referee.ts) starts Telephone and Activity.
import { beep } from '../beep';
import { type HostGame } from './game';
import { getHost, getMeter } from './host-store';
import { configOf, type Settings } from './settings';
import { net } from '../session/connection';
import { isOnline, nTeams, zeroScores } from '../rules/teams';
import { curRef } from '../rules/referee';
import { isAct, isChain, keptOf } from '../rules/kinds';
import { customMap, enabledPoses } from '../pictures';
import { countPlay, wakeLock } from '../browser';
import { I18N } from '../../i18n';

export const emptyRoom = (room: string, paths: string[]) =>
  Promise.all(paths.map((path) => net.set(room, path, null).catch(() => {})));

export async function startGame(game: HostGame, settings: Settings) {
  wakeLock();
  if (isChain(game)) await curRef?.startChain(configOf(settings));
  else if (isAct(game)) await curRef?.startAct(configOf(settings));
  else await startBlindDraw(game, settings);
}

async function startBlindDraw(game: HostGame, { minutes, rounds, measure, fans }: Settings) {
  const { room } = getHost()!;
  const online: boolean = isOnline(game);
  countPlay(online ? 'online' : 'hall');
  beep(880, 0.05);
  try {
    await getMeter().init(); // asks for the microphone now, not when everybody claps
  } catch (error) {
    alert(I18N.t('micFail', { err: (error as Error).message }));
  }
  const order = [...enabledPoses()].sort(() => Math.random() - 0.5);
  const duration = Math.max(5, Math.round(parseFloat(minutes || '3') * 60));
  const teamCount: number = nTeams(game);
  await net.set(room, 'drawings', null);
  await emptyRoom(room, ['fans', 'stream', 'chat']);
  await net.set(room, 'game', {
    phase: 'drawing',
    ...(online ? { play: 'online' } : {}),
    fans,
    round: 1,
    totalRounds: Math.max(1, parseInt(rounds) || 4),
    duration,
    measure: Math.max(3, parseInt(measure) || 8),
    order,
    custom: customMap(order),
    endsAt: net.now() + duration * 1000,
    teamCount,
    scores: zeroScores(teamCount),
    results: {},
    gameId: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    ...keptOf(game),
  });
}

export async function backToLobby(room: string, game: HostGame) {
  const teamCount: number = nTeams(game);
  await net.set(room, 'drawings', null);
  await emptyRoom(room, ['stream', 'chat']);
  await net.set(room, 'game', {
    phase: 'lobby',
    teamCount,
    scores: zeroScores(teamCount),
    ...(isOnline(game) ? { play: 'online' } : {}),
    ...keptOf(game),
  });
}
