// The language of the page, shared with the game through localStorage "santa-lang".
import { useSyncExternalStore } from 'react';

export const LANGS = ['en', 'de', 'fr', 'vi'] as const;
export type Lang = (typeof LANGS)[number];

const isLang = (code: string | null): code is Lang => LANGS.some((lang) => lang === code);

function firstLang(): Lang {
  const wanted = localStorage.getItem('santa-lang') || (navigator.language || 'en').slice(0, 2);
  return isLang(wanted) ? wanted : 'en';
}

let current = firstLang();

export function setLang(lang: Lang) {
  current = lang;
  localStorage.setItem('santa-lang', lang);
  window.dispatchEvent(new Event('langchange')); // same event as in the game (src/i18n.ts)
}

function subscribe(onChange: () => void) {
  window.addEventListener('langchange', onChange);
  return () => window.removeEventListener('langchange', onChange);
}

export const getLang = () => current;

export const useLang = () => useSyncExternalStore(subscribe, getLang);
