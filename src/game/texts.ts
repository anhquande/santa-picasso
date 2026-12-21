// Texts of the game page (src/i18n/<language>.ts) for components, which are drawn again when the language changes.
import { useLang } from '../ui/useLang';

type Texts = typeof TEXTS_EN;
export type TextKey = keyof Texts;
export type Translate = (key: TextKey, params?: Record<string, string | number>) => string;

export function useT(): Translate {
  useLang();
  return I18N.t;
}

// All texts of the language, for the lists
export const useTexts = (): Texts => window.I18N_TEXTS[useLang()];

// A text given by old code: a function when it has to follow the language
export type Text = string | (() => string);
export function useText(text: Text) {
  useLang();
  return typeof text === 'string' ? text : text();
}
