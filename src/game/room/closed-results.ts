// The results of a closed room, read only: from the game in the room (also one that was closed half way), or the
// last saved game when the host had gone back to the lobby. No pictures or voices; the album has them.
import { type Answer } from '../AnswerList';
import {
  loadGame,
  roundOf,
  teamsIn,
  turnsOf,
  type ActivityGame,
  type HallGame,
  type Result,
  type Team,
  type TelephoneGame,
} from '../album/saved-games';
import { type PictureId } from '../SantaPicture';
import { type ActivityLive } from '../activity/game';
import { type TeamGame } from '../play/game';
import { net } from '../session/connection';
import { isOnline, teamsOf } from '../rules/teams';
import { isAct, isChain } from '../rules/kinds';

type LiveGame = Omit<TeamGame, 'phase'> & Pick<ActivityLive, 'turn'> & { phase?: string };
type Round = { number: number; pose?: PictureId | null; result: Result };
export type ClosedResults =
  | { kind: 'none' }
  | { kind: 'activity'; done: boolean; game: ActivityGame; answers: Answer[] }
  | { kind: 'telephone'; done: boolean; game: TelephoneGame }
  | {
      kind: 'teams';
      done: boolean;
      online: boolean;
      letters: string[];
      teams: HallGame['teams'];
      scores: Record<string, number>;
      rounds: Round[];
    };

const hasResult = (letters: string[], result?: Result | null) => !!result && letters.some((letter) => letter in result);

async function read(room: string): Promise<ClosedResults> {
  const game = await net.get<LiveGame>(room, 'game');
  if (!game) return { kind: 'none' };
  if (!game.phase || game.phase === 'lobby') return game.archive ? readSaved(room, game.archive) : { kind: 'none' };
  const done = game.phase === 'final';
  if (isAct(game)) {
    const results = await Promise.all(
      Array.from({ length: game.turn?.n || 0 }, (_, index) =>
        net.get<Omit<Answer, 'n'>>(room, `act/t${index + 1}/res`).catch(() => null),
      ),
    );
    const answers = results.flatMap((result, index) => (result ? [{ ...result, n: index + 1 }] : []));
    return { kind: 'activity', done, game: game as ActivityGame, answers };
  }
  if (isChain(game)) return { kind: 'telephone', done: done || game.phase === 'show', game: game as TelephoneGame };
  const letters: string[] = teamsOf(game);
  const order: PictureId[] = game.order || [];
  const rounds = Object.entries(game.results || {})
    .filter(([number, result]) => Number(number) > 0 && hasResult(letters, result))
    .map(([key, result]) => {
      const number = Number(key);
      return { number, pose: order[(number - 1) % order.length], result };
    })
    .sort((a, b) => a.number - b.number);
  const teams = (await net.get<Record<string, Team>>(room, 'teams')) || {};
  return { kind: 'teams', done, online: isOnline(game), letters, teams, scores: game.scores || {}, rounds };
}

async function readSaved(room: string, id: string): Promise<ClosedResults> {
  const game = await loadGame(room, id);
  if (!game) return { kind: 'none' };
  if (game.play === 'activity') return { kind: 'activity', done: true, game, answers: turnsOf(game) };
  if (game.play === 'chain') return { kind: 'telephone', done: true, game };
  const letters = teamsIn(game);
  const rounds = Array.from({ length: game.rounds || 0 }, (_, index) => {
    const { pose, res = {} } = roundOf(game, index + 1);
    return { number: index + 1, pose, result: res };
  }).filter(({ result }) => hasResult(letters, result));
  return { kind: 'teams', done: true, online: false, letters, teams: game.teams, scores: game.scores || {}, rounds };
}

const known = new Map<string, Promise<ClosedResults>>(); // a closed room does not change
export function readClosedResults(room: string) {
  let results = known.get(room);
  if (!results) {
    results = read(room);
    results.catch(() => known.delete(room));
    known.set(room, results);
  }
  return results;
}
