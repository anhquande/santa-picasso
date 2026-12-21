import { useEffect, useRef, useState } from 'react';

type Labels = { title: string; password: string; submit: string; wrong: string; close: string };
const DEFAULT_LABELS: Labels = {
  title: '🔐 Moderator login',
  password: 'Admin password',
  submit: 'Log in',
  wrong: 'Wrong password',
  close: 'Close',
};

export function FeedbackModeratorDialog() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [labels, setLabels] = useState(DEFAULT_LABELS);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setPassword('');
      setError('');
      setOpen(true);
    };
    const onClose = () => setOpen(false);
    const onLanguageChange = (event: Event) => {
      setLabels((event as CustomEvent<{ moderatorDialog: Labels }>).detail.moderatorDialog);
    };
    const onLoginResult = (event: Event) => {
      const { ok } = (event as CustomEvent<{ ok: boolean }>).detail;
      setChecking(false);
      if (ok) {
        setOpen(false);
        setPassword('');
        setError('');
      } else {
        setError(labels.wrong);
        inputRef.current?.select();
      }
    };

    window.addEventListener('feedback-moderator-request', onOpen);
    window.addEventListener('feedback-moderator-close', onClose);
    window.addEventListener('feedback-language-change', onLanguageChange);
    window.addEventListener('feedback-moderator-login-result', onLoginResult);
    return () => {
      window.removeEventListener('feedback-moderator-request', onOpen);
      window.removeEventListener('feedback-moderator-close', onClose);
      window.removeEventListener('feedback-language-change', onLanguageChange);
      window.removeEventListener('feedback-moderator-login-result', onLoginResult);
    };
  }, [labels.wrong]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      onClick={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <form
        className="modalBox small"
        onSubmit={(event) => {
          event.preventDefault();
          setChecking(true);
          setError('');
          window.dispatchEvent(new CustomEvent<string>('feedback-moderator-login', { detail: password }));
        }}
      >
        <h2>{labels.title}</h2>
        <input
          ref={inputRef}
          type="password"
          aria-label={labels.password}
          placeholder={labels.password}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <p className="msg err">{error}</p>
        <div className="btnRow">
          <button type="submit" className="big" disabled={checking}>
            {labels.submit}
          </button>
          <button type="button" className="big ghost" onClick={() => setOpen(false)}>
            {labels.close}
          </button>
        </div>
      </form>
    </div>
  );
}
