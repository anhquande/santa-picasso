import { LANGS, setLang, useLang } from '../ui/useLang';
import { useT } from './texts';

export function FeedbackHeaderControls({ moderator, onLogin }: { moderator: boolean; onLogin: () => void }) {
  const t = useT();
  const current = useLang();
  return (
    <div className="topR">
      <div className="langs" aria-label="Language">
        {LANGS.map((lang) => (
          <button
            key={lang}
            type="button"
            className={current === lang ? 'on' : ''}
            aria-pressed={current === lang}
            onClick={() => setLang(lang)}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`modBtn${moderator ? ' on' : ''}`}
        aria-label={t('modLogin')}
        title={t('modLogin')}
        onClick={() => {
          if (!moderator) onLogin();
        }}
      >
        🔐
      </button>
    </div>
  );
}
