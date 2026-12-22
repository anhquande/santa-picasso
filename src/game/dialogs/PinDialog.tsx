// The host's PIN (4 digits): chosen when a room is created, asked when its host screen is opened on another device.
import { useEffect, useRef, useState } from 'react';
import { Dialog } from '../../ui/Dialog';
import { Rich } from '../../ui/Rich';
import { useT, type TextKey } from '../texts';
import { pinHash } from '../session/host-pin';

const TRIES = 5; // wrong PINs in a row, then a break
const BREAK = 30_000; // ms
const FAILS = 'santa-pin-fail';
type Fails = { n: number; until: number };

const readFails = (): Fails => {
  try {
    return JSON.parse(sessionStorage.getItem(FAILS)!) || { n: 0, until: 0 };
  } catch {
    return { n: 0, until: 0 };
  }
};
const saveFails = (fails: Fails) => {
  try {
    sessionStorage.setItem(FAILS, JSON.stringify(fails));
  } catch {
    // no storage: no break
  }
};

// "room" and "hash": ask for the PIN of this room; without them a new PIN is chosen.
export type PinQuestion = { room: string; hash: string } | null;
// The PIN, "play" (join as a player instead) or null (cancelled)
export type PinAnswer = string | null;

export function PinDialog({ question, onAnswer }: { question: PinQuestion; onAnswer: (answer: PinAnswer) => void }) {
  const t = useT();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<{ key: TextKey; seconds?: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const submit = () => {
    if (!/^\d{4}$/.test(pin)) {
      setError({ key: 'pinBad' });
      inputRef.current?.focus();
      return;
    }
    if (!question) return onAnswer(pin);
    const fails = readFails();
    const wait = fails.until - Date.now();
    if (wait > 0) return setError({ key: 'pinWait', seconds: Math.ceil(wait / 1000) });
    if (pinHash(question.room, pin) !== question.hash) {
      const last = fails.n + 1 >= TRIES;
      saveFails(last ? { n: 0, until: Date.now() + BREAK } : { n: fails.n + 1, until: 0 });
      setError({ key: last ? 'pinWait' : 'pinWrong', seconds: BREAK / 1000 });
      setPin('');
      inputRef.current?.focus();
      return;
    }
    saveFails({ n: 0, until: 0 });
    onAnswer(pin);
  };

  return (
    <Dialog labelledBy="pinHead" onClose={() => onAnswer(null)}>
      <form
        className="modalBox pinBox"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <h2 id="pinHead">{t(question ? 'pinEnterHead' : 'pinSetHead')}</h2>
        <p id="pinMsg" className="pinMsg">
          {question ? <Rich text={t('pinEnterMsg')} params={{ room: question.room }} /> : t('pinSetMsg')}
        </p>
        <input
          ref={inputRef}
          id="pinIn"
          className="pinIn"
          type={question ? 'password' : 'text'}
          maxLength={4}
          autoComplete="off"
          inputMode="numeric"
          placeholder="••••"
          spellCheck={false}
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, '').slice(0, 4));
            setError(null);
          }}
        />
        <p id="pinErr" className="err">
          {error && t(error.key, { s: error.seconds ?? 0 })}
        </p>
        <div className="hostBtns">
          <button id="pinOk" type="submit" className="big">
            {t(question ? 'pinOpen' : 'pinCreate')}
          </button>
          <button id="pinNo" type="button" className="big secondary" onClick={() => onAnswer(null)}>
            {t('cancel')}
          </button>
        </div>
        {question && (
          <button id="pinPlay" type="button" className="linkBtn pinPlay" onClick={() => onAnswer('play')}>
            {t('pinAsPlayer')}
          </button>
        )}
      </form>
    </Dialog>
  );
}
