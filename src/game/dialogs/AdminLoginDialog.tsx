import { useEffect, useRef, useState } from 'react';
import { logIn } from '../../ui/admin';
import { Dialog } from '../../ui/Dialog';
import { useT } from '../texts';

export function AdminLoginDialog({ onDone }: { onDone: (loggedIn: boolean) => void }) {
  const t = useT();
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const submit = async () => {
    if (await logIn(password)) return onDone(true);
    setWrong(true);
    inputRef.current?.select();
  };

  return (
    <Dialog easyClose={false} labelledBy="pwHead" onClose={() => onDone(false)}>
      <form
        className="modalBox"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h2 id="pwHead">{t('adminLogin')}</h2>
        <input
          ref={inputRef}
          id="pwIn"
          type="password"
          autoComplete="current-password"
          placeholder={t('adminPw')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <p id="pwErr" className="err">
          {wrong && t('wrongPw')}
        </p>
        <div className="hostBtns">
          <button id="pwOk" type="submit" className="big">
            {t('adminEnter')}
          </button>
          <button id="pwCancel" type="button" className="big secondary" onClick={() => onDone(false)}>
            {t('cancel')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
