// The language of the page. The game page keeps it in I18N (src/i18n.ts), the ideas page here; both store it in
// localStorage "santa-lang" and announce a change with the event "langchange".
import { useSyncExternalStore } from 'react';

export const LANGS = ['en', 'de', 'fr', 'vi'] as const;
export type Lang = (typeof LANGS)[number];
export const LOCALE: Record<Lang, string> = { en: 'en-GB', vi: 'vi-VN', de: 'de-DE', fr: 'fr-FR' }; // for dates

const isLang = (code: string | null): code is Lang => LANGS.some((lang) => lang === code);

function firstLang(): Lang {
  const wanted = localStorage.getItem('santa-lang') || (navigator.language || 'en').slice(0, 2);
  return isLang(wanted) ? wanted : 'en';
}

let current = firstLang();

// Ideas page only; the game page uses I18N.set, which loads the texts first.
export function setLang(lang: Lang) {
  current = lang;
  localStorage.setItem('santa-lang', lang);
  window.dispatchEvent(new Event('langchange'));
}

function subscribe(onChange: () => void) {
  window.addEventListener('langchange', onChange);
  return () => window.removeEventListener('langchange', onChange);
}

export const getLang = (): Lang => (window.I18N ? window.I18N.lang : current);

export const useLang = () => useSyncExternalStore(subscribe, getLang);
