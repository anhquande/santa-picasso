// The saved games of a room: rooms/<room>/history/<id>, written by src/game/album/archive.ts
import { LOCALE, type Lang } from '../../ui/useLang';
import { type PictureId } from '../SantaPicture';
import { actTurns } from './archive';
import { net } from '../session/connection';
import { chWho } from '../rules/telephone';
import { ALL_TEAMS, teamName } from '../rules/teams';
import { chName } from '../rules/people';
import { actBonusTag } from '../rules/answers';
import { Santa } from '../../santa';
import { I18N } from '../../i18n';

export type Team = { name?: string; nameIdx?: number };
type Base = { at?: number };

export type Result = { winner?: string }; // "draw" or the letters of the winners, next to {A: {claps}, B: ...}
export type HallRound = { pose?: PictureId; res?: Result; img?: Record<string, string> };
export type HallGame = Base & {
  play?: undefined;
  teamCount?: number;
  rounds?: number;
  teams?: Record<string, Team>;
  scores?: Record<string, number>;
  custom?: unknown;
  r?: Record<string, HallRound>;
};

type Players = { ring: string[]; names: Record<string, string>; avs?: Record<string, string>; host?: string };
export type Message = { k: string; text?: string; voice?: string; dur?: number; at?: number };
export type StoryStep = { by?: string; img?: string; msgs?: Record<string, Omit<Message, 'k'>> };
export type Story = Record<string, StoryStep>; // e0, e1, ...
export type TelephoneGame = Base &
  Players & { play: 'chain'; host?: string | null; steps?: number; chain?: Record<string, Story> };

export type Clip = { voice?: string; dur?: number; at?: number };
export type Turn = {
  n: number;
  drawer: string;
  word: string;
  mode?: 'voice';
  card?: number;
  pts?: number;
  dp?: number;
  winner?: string;
  got?: { text?: string; lang?: Lang };
  cheat?: boolean;
  skip?: boolean;
  img?: string;
  voice?: Clip[];
};
export type ActivityGame = Base &
  Players & {
    play: 'activity';
    goal: number;
    pos?: Record<string, number>;
    champ?: string[];
    ended?: unknown;
    turns?: Record<string, Omit<Turn, 'n'>>;
  };

export type AnyGame = HallGame | TelephoneGame | ActivityGame;

// rooms/<room>/historyIdx/<id>: the short form for lists
export type SavedGame = {
  at?: number;
  play?: 'chain' | 'activity';
  players?: number;
  rounds?: number;
  teamCount?: number;
  teams?: Record<string, Team>;
  scores?: Record<string, number>;
  note?: string;
};

// null when the game does not exist
export async function loadGame(room: string, id: string): Promise<AnyGame | null> {
  const saved = await net.get(room, `history/${id}`);
  if (!saved) return null;
  // In test mode (LocalNet) an empty part is stored as null; Firebase leaves it out.
  const game: AnyGame = JSON.parse(JSON.stringify(saved, (_, value) => value ?? undefined));
  if (!game.play) Santa.learn(game.custom);
  return game;
}

export const when = (time?: number) =>
  time ? new Date(time).toLocaleString(LOCALE[I18N.lang as Lang], { dateStyle: 'medium', timeStyle: 'short' }) : '–';

export const teamsIn = (game: HallGame): string[] => ALL_TEAMS.slice(0, game.teamCount || 2);
export const roundOf = (game: HallGame, round: number): HallRound => game.r?.[`r${round}`] || {};
export const clapsOf = (result: Result | undefined, team: string) =>
  (result as Record<string, { claps: number } | undefined> | undefined)?.[team]?.claps || 0;
export const winnersOf = (result?: Result) =>
  result?.winner && result.winner !== 'draw' ? result.winner.split('') : [];
// "Round 1: … wins", empty when the round has no result
export function resultText(game: HallGame, round: number): string {
  const result = roundOf(game, round).res;
  if (result?.winner === 'draw') return I18N.t('roundDraw', { r: round });
  const winners = winnersOf(result);
  if (!winners.length) return '';
  const team = winners.map((letter) => teamName(game.teams, letter)).join(' & ');
  return I18N.t(winners.length > 1 ? 'roundWinN' : 'roundWin', { r: round, team });
}

export const storyOf = (game: TelephoneGame, index: number): Story => game.chain?.[`s${index}`] || {};
export const stepAuthor = (game: TelephoneGame, story: Story, index: number, step: number): string =>
  story[`e${step}`]?.by || chWho(game, index, step);
export const stepAction = (step: number) => (step === 0 ? 'stIdea' : step % 2 ? 'stDrew' : 'stDescribed');

export const turnsOf = (game: ActivityGame): Turn[] => actTurns(game);
export const turnTitle = (game: ActivityGame, turn: Turn): string =>
  I18N.t(turn.mode === 'voice' ? 'actAlbCapV' : 'actAlbCap', {
    name: chName(game, turn.drawer),
    word: turn.word,
    n: turn.card || turn.pts || 0,
  });
// Who guessed the word, and the typed text; "langOf" shows the language of that text
export function turnResult(game: ActivityGame, turn: Turn, langOf: (lang: Lang) => string): string {
  const { winner, got, cheat, skip } = turn;
  let text;
  if (winner) {
    text = `✅ ${chName(game, winner)}`;
    if (got?.text) text += ` “${got.text}”${got.lang ? langOf(got.lang) : ''}`;
  } else text = cheat ? I18N.t('actCheatTag') : `❌ ${I18N.t(skip ? 'actSkipBtn' : 'actNobody')}`;
  return text + actBonusTag(turn);
}
