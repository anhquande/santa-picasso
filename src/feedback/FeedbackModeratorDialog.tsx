import { useEffect, useRef, useState } from 'react';
import { logIn } from '../ui/admin';
import { Dialog } from '../ui/Dialog';
import { useT } from './texts';

export function FeedbackModeratorDialog({ onLogin, onClose }: { onLogin: () => void; onClose: () => void }) {
  const t = useT();
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  const submit = async () => {
    setChecking(true);
    setWrong(false);
    const ok = await logIn(password);
    setChecking(false);
    if (ok) return onLogin();
    setWrong(true);
    inputRef.current?.select();
  };

  return (
    <Dialog onClose={onClose}>
      <form
        className="modalBox small"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h2>{t('modLogin')}</h2>
        <input
          ref={inputRef}
          type="password"
          aria-label={t('modPw')}
          placeholder={t('modPw')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <p className="msg err">{wrong && t('modBad')}</p>
        <div className="btnRow">
          <button type="submit" className="big" disabled={checking}>
            {t('modOk')}
          </button>
          <button type="button" className="big ghost" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
