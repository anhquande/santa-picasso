import { useEffect, useState } from 'react';

const LANGUAGES = [
  ['en', 'EN'],
  ['de', 'DE'],
  ['fr', 'FR'],
  ['vi', 'VI'],
] as const;

function initialLanguage() {
  const saved = localStorage.getItem('santa-lang');
  if (LANGUAGES.some(([code]) => code === saved)) return saved!;
  const browserLanguage = (navigator.language || 'en').slice(0, 2);
  return LANGUAGES.some(([code]) => code === browserLanguage) ? browserLanguage : 'en';
}

export function FeedbackHeaderControls({ onReady }: { onReady: () => void }) {
  const [language, setLanguage] = useState(initialLanguage);
  const [moderator, setModerator] = useState(false);
  const [moderatorTitle, setModeratorTitle] = useState('Moderator login');

  useEffect(() => {
    const onLanguageChange = (event: Event) => {
      const { lang, modLogin } = (event as CustomEvent<{ lang: string; modLogin: string }>).detail;
      setLanguage(lang);
      setModeratorTitle(modLogin);
    };
    const onModeratorChange = (event: Event) => {
      setModerator((event as CustomEvent<boolean>).detail);
    };

    window.addEventListener('feedback-language-change', onLanguageChange);
    window.addEventListener('feedback-moderator-change', onModeratorChange);
    onReady();
    return () => {
      window.removeEventListener('feedback-language-change', onLanguageChange);
      window.removeEventListener('feedback-moderator-change', onModeratorChange);
    };
  }, [onReady]);

  return (
    <>
      <div className="langs" aria-label="Language">
        {LANGUAGES.map(([code, label]) => (
          <button
            key={code}
            type="button"
            className={language === code ? 'on' : ''}
            aria-pressed={language === code}
            onClick={() => window.dispatchEvent(new CustomEvent<string>('feedback-language-request', { detail: code }))}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`modBtn${moderator ? ' on' : ''}`}
        aria-label={moderatorTitle}
        title={moderatorTitle}
        onClick={() => {
          if (!moderator) window.dispatchEvent(new CustomEvent('feedback-moderator-request'));
        }}
      >
        🔐
      </button>
    </>
  );
}
