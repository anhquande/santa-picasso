// The texts of the game in four languages, one file each (src/i18n/<language>.ts). The page starts with the chosen
// language only. The others follow when the game is running, so that a switch is instant and works offline.
// Components use useT() (src/game/texts.ts), which also draws them again after a switch.
import { type TEXTS_EN } from './i18n/en';
import { getLang, LANGS, setLang, type Lang } from './ui/useLang';

export type Texts = typeof TEXTS_EN;
export type TextKey = keyof Texts;
type Params = Record<string, unknown> | null;

const PRELOAD_AFTER = 3000; // ms
const FILES: Record<Lang, () => Promise<{ default: unknown }>> = {
  en: () => import('./i18n/en'),
  de: () => import('./i18n/de'),
  fr: () => import('./i18n/fr'),
  vi: () => import('./i18n/vi'),
};
const loaded: Partial<Record<Lang, Texts>> = {};

async function load(lang: Lang) {
  // de, fr and vi are only checked to have the same keys as English
  loaded[lang] ??= (await FILES[lang]()).default as Texts;
}
const texts = () => loaded[getLang()]!;

function t(key: string, params?: Params) {
  let text = (texts() as Record<string, unknown>)[key] ?? key;
  for (const [name, value] of Object.entries(params || {})) text = String(text).split(`{${name}}`).join(String(value));
  return text as string; // or a list, for the few keys that hold one
}

let wanted: Lang;
async function set(lang: Lang) {
  wanted = lang;
  try {
    await load(lang);
  } catch (error) {
    console.warn(error);
    return;
  }
  if (wanted === lang) setLang(lang); // another language may have been chosen in the meantime
}

// Before anything is shown
async function start() {
  await load(getLang());
  markPage();
  window.addEventListener('langchange', markPage);
  setTimeout(async () => {
    for (const lang of LANGS) await load(lang).catch(() => {});
  }, PRELOAD_AFTER);
}

const markPage = () => (document.documentElement.lang = getLang());

export const I18N = {
  t,
  set,
  start,
  texts,
  get lang() {
    return getLang();
  },
  pose: (index: number) => texts().poses[index],
  teamNameAt: (index: number) => texts().teamNames[index % texts().teamNames.length],
  teamNameCount: () => texts().teamNames.length,
};
