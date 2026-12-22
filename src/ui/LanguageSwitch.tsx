import { LANGS, useLang } from './useLang';
import { I18N } from '../i18n';

// The game screens without the menu bar have the languages in their own top bar.
export function LanguageSwitch() {
  const lang = useLang();
  return (
    <div id="langSwitch">
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          data-lang={code}
          className={code === lang ? 'on' : ''}
          onClick={() => void I18N.set(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
