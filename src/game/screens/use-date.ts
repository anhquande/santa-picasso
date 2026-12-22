import { LOCALE, useLang } from '../../ui/useLang';

// Formats a time in the language of the page.
export function useDate() {
  const locale = LOCALE[useLang()];
  return (time?: number | null) =>
    time ? new Date(time).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' }) : '–';
}
