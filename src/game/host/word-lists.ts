// The words of Activity: the built-in ones, ready-made lists (words/*.yaml), several lists mixed, or one's own file.
// The list in use is stored in rooms/<room>/deck, a summary in game.wl.
import { type Words } from '../activity/game';
import { type TextKey } from '../texts';
import { ACT_AGE_MIN, actAgeOk } from '../rules/ages';
import { ACT_AGES, ACT_HINTS, ACT_WORDS } from '../../words';
import { WordList } from '../../wordlist';
import { I18N } from '../../i18n';

export type ListWord = { p: number; w: Words; d?: Words; cat?: string | Words; a?: number; b?: number }; // p: level
export type WordDeck = { name: string; words: ListWord[]; url?: string; mix?: string[] };
export type ListSummary = { name: string; n: number; url?: string; mix?: string[] };

export const COLLECTIONS: Record<string, TextKey> = { everyday: 'wlPevery', silly: 'wlPsilly' };
export const TOPICS: Record<string, TextKey> = {
  'cat-animals': 'wlPcAnimals',
  'cat-food': 'wlPcFood',
  'cat-christmas': 'wlPcXmas',
  'cat-jobs': 'wlPcJobs',
  'cat-sports': 'wlPcSports',
  'cat-home': 'wlPcHome',
  'cat-vehicles': 'wlPcVehicles',
  'cat-nature': 'wlPcNature',
};
const LABELS: Record<string, TextKey> = { builtin: 'wlBuiltinS', ...COLLECTIONS, ...TOPICS };
export const MIXABLE = Object.keys(LABELS);
export const labelOfList = (id: string) => LABELS[id];

const LEVELS = [1, 2, 3];
export const levelsOf = ({ words }: WordDeck) =>
  LEVELS.map((level) => words.filter((word) => word.p === level).length).join(' / ');

export const isUsable = (deck: WordDeck | null | undefined): deck is WordDeck =>
  Array.isArray(deck?.words) && deck.words.length > 0;

export const summaryOf = ({ name, words, url, mix }: WordDeck): ListSummary => ({
  name: name || '',
  n: words.length,
  ...(url ? { url } : {}),
  ...(mix ? { mix } : {}),
});

const pathOf = (id: string) => `words/${id}.yaml`;
export const loadList = (id: string): Promise<WordDeck> => WordList.load(pathOf(id));
// The id of a ready-made list
export function readyMade(url?: string) {
  const id = /^words\/([\w-]+)\.yaml$/.exec(url || '')?.[1];
  return id && id in LABELS ? id : null;
}

// The built-in words (src/words.ts) in the form of a list. All languages have the same order.
function builtInList(): WordDeck {
  const langs = WordList.LANGS as (keyof Words)[];
  const words = LEVELS.flatMap((level) =>
    ((ACT_WORDS.en[level] || []) as string[]).map((_, index) => {
      const word: ListWord = { p: level, w: {} };
      const hints: Words = {};
      for (const lang of langs) {
        const text = ACT_WORDS[lang]?.[level]?.[index];
        const hint = ACT_HINTS[lang]?.[level]?.[index];
        if (text) word.w[lang] = text;
        if (hint) hints[lang] = hint;
      }
      if (Object.keys(hints).length) word.d = hints;
      const topic = ACT_HINTS.cat?.[level]?.[index];
      if (topic) word.cat = topic;
      const age = ACT_AGES[level]?.[index];
      if (age) word.a = age;
      return word;
    }),
  );
  return { name: I18N.t('wlBuiltinS'), words };
}

const keyOf = ({ w }: ListWord) => (w.en || Object.values(w)[0] || '').split('|')[0].trim().toLowerCase();

// Several lists in one, every word once, shuffled
export async function mixLists(ids: string[]): Promise<WordDeck> {
  const lists = await Promise.all(ids.map((id) => (id === 'builtin' ? builtInList() : loadList(id))));
  const words = new Map<string, ListWord>();
  for (const word of lists.flatMap((list) => list.words)) if (!words.has(keyOf(word))) words.set(keyOf(word), word);
  const shuffled = [...words.values()];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { name: ids.map((id) => I18N.t(LABELS[id])).join(' + '), mix: ids, words: shuffled };
}

// How many words fit the chosen ages. Too few: the referee uses all words.
export function countForAges(ages: number[], list: WordDeck | null) {
  const words: { a?: number; b?: number }[] = list
    ? list.words
    : LEVELS.flatMap((level) =>
        ((ACT_WORDS.en[level] || []) as string[]).map((_, index) => ({ a: ACT_AGES[level]?.[index] })),
      );
  const n = words.filter(({ a, b }) => actAgeOk(ages, a, b)).length;
  return { n, total: words.length, tagged: words.some(({ a }) => a), enough: n >= ACT_AGE_MIN };
}
