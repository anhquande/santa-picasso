// A word in the language of this device, large, and in the other languages in small letters
import { Fragment } from 'react';
import { type Lang } from '../ui/useLang';
import { I18N } from '../i18n';

type Props = {
  words: Partial<Record<Lang, string>>;
  fallback?: Lang; // the language of the game: a list of words may lack a translation
  word?: string; // when there are no translations at all
  className?: string;
  others?: string; // class of the small letters
};

export function WordIn({ words, fallback, word, className, others }: Props) {
  const own: Lang = I18N.lang;
  const lang = words[own] ? own : fallback;
  const rest = Object.entries(words).filter(([code, text]) => code !== lang && text);
  return (
    <>
      <b className={className} lang={lang}>
        {words[own] || word || (lang && words[lang]) || '?'}
      </b>
      {rest.length > 0 && (
        <small className={others}>
          {rest.map(([code, text], index) => (
            <Fragment key={code}>
              {index > 0 && ' · '}
              <i>{code.toUpperCase()}</i> {text}
            </Fragment>
          ))}
        </small>
      )}
    </>
  );
}
