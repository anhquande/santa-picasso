// A running game of Activity as the devices read it from rooms/<room>/game. The referee (src/game/rules/referee.ts) writes it.
import { type ActivityGame, type Turn } from '../album/saved-games';
import { type Lang } from '../../ui/useLang';
import { net } from '../session/connection';
import { chName, hostTagT } from '../rules/people';
import { actNorm } from '../rules/answers';
import { I18N } from '../../i18n';

export type Words = Partial<Record<Lang, string>>;

// The answer that was right: "lang" and "form" are missing when the drawer accepted another text (hand)
export type Got = { text?: string; lang?: Lang | null; form?: string | null; voice?: boolean; hand?: boolean };

export type LiveTurn = Partial<Omit<Turn, 'voice' | 'img' | 'got'>> & {
  got?: Got;
  state?: 'card' | 'draw' | 'done';
  out?: string[]; // blocked when the turn began: they wait for the next one
  left?: number; // cards that nobody has seen
  redraw?: number; // how often the card was swapped
  pick?: number; // which word of the card
  pickAt?: number;
  gpts?: number; // points of the guesser
  endsAt?: number;
  paused?: boolean;
  remain?: number;
  doneAt?: number;
  go?: number; // the next turn is being prepared
  blk?: boolean; // ended because the player was blocked
  buzz?: { by: string; at: number }; // someone says the answer aloud
  bzBan?: Record<string, number>; // until when a player may not buzz again
  bzLast?: number;
  hint?: 1 | 2;
  cat?: string | Words;
  tip?: string;
  tips?: Words;
  wx?: Words;
};
export type ActivityLive = Partial<Omit<ActivityGame, 'play' | 'turns' | 'champ'>> & {
  play?: string;
  phase?: 'lobby' | 'act' | 'final';
  gameId?: string;
  turn?: LiveTurn;
  champ?: string[] | null;
  lang?: Lang;
  draw?: boolean; // cards may be drawn
  voice?: boolean; // cards may be described
  say?: boolean; // answers may be said
  archive?: string;
};

type WordHint = { cat?: string | Words | null; tip?: Words | null };
export type CardWord = { w: string; p: number; x?: Words; a?: number; b?: number; h?: WordHint }; // p: level, a and b: ages, h: only with a word list
export type Card = { c: CardWord[]; k?: number; left?: number; prev?: CardWord[] }; // k: how often it was swapped
export type Guess = {
  k: string;
  by: string;
  at?: number;
  text?: string;
  voice?: string;
  dur?: number;
  emo?: string;
  rec?: boolean; // the player is speaking
};

const RECORDING_ENDS = 75_000; // ms; a device that was switched off never says that it has stopped

export const isSpeaking = (record?: { at?: number } | null) =>
  !!record && net.now() - (record.at || 0) < RECORDING_ENDS;

export const guessesOf = (stored: Record<string, Omit<Guess, 'k'>> | null | undefined): Guess[] =>
  Object.entries(stored || {})
    .map(([k, guess]) => ({ ...guess, k }))
    .filter((guess) => !guess.rec || isSpeaking(guess))
    .sort((a, b) => (a.at || 0) - (b.at || 0));

// Name with "(host)" for everybody to see who the host is
export const fullName = (game: ActivityLive, id: string): string => chName(game, id) + hostTagT(game, id);

const shown = (word: string) => word.split('|')[0]; // after the "|" come other spellings

// The word of a card in the language of this device, large, and in the other languages. Lists of one's own may
// lack a language: then the language of the game.
export function translations(word: CardWord, gameLang: Lang = 'en') {
  const words: Words = {};
  for (const [lang, text] of Object.entries(word.x || {})) if (text) words[lang as Lang] = shown(text);
  words[gameLang] = shown(word.w);
  return words;
}

// "cat", or "Katze (cat)" on a device with another language than the game
export function wordFor(word: CardWord) {
  const own = word.x?.[I18N.lang as Lang];
  const plain = shown(word.w);
  return own && actNorm(shown(own)) !== actNorm(plain) ? `${shown(own)} (${plain})` : plain;
}

export function topicOf(topic: LiveTurn['cat']): string {
  if (topic && typeof topic === 'object') return topic[I18N.lang as Lang] || topic.en || Object.values(topic)[0] || '?';
  return (I18N.texts().actCats as Record<string, string>)[topic!] || topic || '?';
}
