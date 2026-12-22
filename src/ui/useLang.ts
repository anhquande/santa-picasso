// The language of the page, stored in localStorage "santa-lang". A change is announced with the event "langchange".
import { useSyncExternalStore } from 'react';

export const LANGS = ['en', 'de', 'fr', 'vi'] as const;
export type Lang = (typeof LANGS)[number];
export const LOCALE: Record<Lang, string> = { en: 'en-GB', vi: 'vi-VN', de: 'de-DE', fr: 'fr-FR' }; // for dates

const isLang = (code: string | null): code is Lang => LANGS.some((lang) => lang === code);

const saved = localStorage.getItem('santa-lang');
let current: Lang = isLang(saved) ? saved : 'en';

// The ideas page starts in the language of the browser.
export function startWithBrowserLang() {
  const browser = (navigator.language || 'en').slice(0, 2);
  if (!saved && isLang(browser)) current = browser;
}

// On the game page use I18N.set, which loads the texts first.
export function setLang(lang: Lang) {
  current = lang;
  localStorage.setItem('santa-lang', lang);
  window.dispatchEvent(new Event('langchange'));
}

function subscribe(onChange: () => void) {
  window.addEventListener('langchange', onChange);
  return () => window.removeEventListener('langchange', onChange);
}

export const getLang = () => current;

export const useLang = () => useSyncExternalStore(subscribe, getLang);
