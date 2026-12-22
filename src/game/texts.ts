// Texts for components, which are drawn again when the language changes
import { I18N, type TextKey, type Texts } from '../i18n';
import { useLang } from '../ui/useLang';

export type { TextKey, Texts };
export type Translate = (key: TextKey, params?: Record<string, string | number>) => string;

export function useT(): Translate {
  useLang();
  return I18N.t;
}

// All texts of the language, for the lists
export function useTexts(): Texts {
  useLang();
  return I18N.texts();
}

// A text that a caller gives to a dialog: a function when it has to follow the language
export type Text = string | (() => string);
export function useText(text: Text) {
  useLang();
  return typeof text === 'string' ? text : text();
}
