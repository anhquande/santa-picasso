// Guesses: what the others typed or said, and the emojis of the player at the board
import { useEffect, useRef, useState } from 'react';
import { useT, useTexts } from '../texts';
import { ClipButton, clipSeconds } from '../ClipButton';
import { type ActivityLive, type Guess } from './game';
import { net } from '../session/connection';
import { chAvName, chColor } from '../rules/people';
import { I18N } from '../../i18n';

export function GuessBubble({ game, guess, own = false }: { game: ActivityLive; guess: Guess; own?: boolean }) {
  const t = useT();
  const emojis: Record<string, string> = useTexts().actEmos;
  const { by, emo, rec, voice, text, dur, k } = guess;
  const color = own ? undefined : (chColor(game, by) as string);
  const name: string = chAvName(game, by);
  if (emo)
    return (
      <div className="bub in emo">
        <b className="gName" style={{ color }}>
          ✏️ {name}
        </b>
        <span className="bEmo" title={emojis[emo]}>
          {emo}
        </span>
      </div>
    );
  return (
    <div className={`bub ${own ? 'out' : 'in'}${rec ? ' gRec' : ''}`}>
      {!own && (
        <b className="gName" style={{ color }}>
          {name}
        </b>
      )}
      {rec ? (
        <span className="gRecL">
          🎙️ {t('actGuessRec')}
          <i />
          <i />
          <i />
        </span>
      ) : voice ? (
        <ClipButton id={`g:${k}`} voice={voice} className="gAv">
          🗣️ {clipSeconds(dur)}
        </ClipButton>
      ) : (
        <span>{text}</span>
      )}
      {own && text && <Time at={guess.at} />}
    </div>
  );
}

const Time = ({ at }: { at?: number }) =>
  at ? (
    <span className="bTime">{new Date(at).toLocaleTimeString(I18N.lang, { hour: '2-digit', minute: '2-digit' })}</span>
  ) : null;

const FLIGHT = 2600; // ms

// A new emoji flies up over the picture.
export function EmojiRain({ guesses }: { guesses: Guess[] }) {
  const [flying, setFlying] = useState<{ k: string; emo: string; left: string }[]>([]);
  const seen = useRef(new Set<string>());
  useEffect(() => {
    const fresh = guesses.filter(({ k, emo }) => emo && !seen.current.has(k));
    if (!fresh.length) return;
    fresh.forEach(({ k }) => seen.current.add(k));
    const added = fresh
      .filter(({ at }) => Math.abs(net.now() - (at || 0)) < 5000)
      .map(({ k, emo }) => ({ k, emo: emo!, left: `${15 + Math.random() * 70}%` }));
    if (!added.length) return;
    setFlying((now) => [...now, ...added]);
    setTimeout(() => setFlying((now) => now.filter((one) => !added.includes(one))), FLIGHT);
  }, [guesses]);
  return flying.map(({ k, emo, left }) => (
    <span key={k} className="emoPop" style={{ left }}>
      {emo}
    </span>
  ));
}
