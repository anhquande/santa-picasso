// The buttons of the host, who is the referee
import { useState } from 'react';
import { useT } from '../texts';
import { WordIn } from '../WordIn';
import { AgeTag } from './Cards';
import { translations, type ActivityLive, type CardWord, type LiveTurn } from './game';
import { useNow } from './hooks';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { isBlk } from '../session/blocked';
import { curRef } from '../rules/referee';
import { chAvName, chColor, chName } from '../rules/people';
import { actNextLeft } from '../rules/answers';

type Props = { room: string; game: ActivityLive; turn: LiveTurn };

export function RefereeButtons({ room, game, turn }: Props) {
  const t = useT();
  const { n, state, paused, buzz, cheat, winner, drawer = '' } = turn;
  const running = state === 'draw';
  // Not for a host who is guessing
  const mayPeek = running && (drawer === DEVICE_ID || !game.ring?.includes(DEVICE_ID));
  const [peeking, setPeeking] = useState(false);

  const togglePause = () => {
    const change = paused
      ? { paused: null, endsAt: net.now() + (turn.remain || 0) }
      : { paused: true, remain: Math.max(0, (turn.endsAt || 0) - net.now()) };
    net.update(room, 'game', { turn: { ...turn, ...change } });
  };
  const skip = () => {
    if (running) curRef?.finish(null);
    else net.set(room, `act/t${n}/pick`, 1);
  };
  return (
    <>
      <div className="hostBtns">
        {running && !buzz && (
          <button id="actPause" type="button" className="big" onClick={togglePause}>
            {t(paused ? 'resume' : 'pause')}
          </button>
        )}
        {(running || state === 'card') && (
          <button id="actSkip" type="button" className="ghost" onClick={skip}>
            {t('actSkip')}
          </button>
        )}
        {state === 'done' && <NextButton key={n} game={game} turn={turn} />}
        {mayPeek && <PeekButton on={peeking} onChange={setPeeking} />}
        {!cheat && (running || (state === 'done' && winner)) && (
          <button
            id="actCheat"
            type="button"
            className="ghost actCheat"
            onClick={() => confirm(t('actCheatQ', { name: chName(game, drawer) })) && curRef?.cheat()}
          >
            {t('actCheat')}
          </button>
        )}
        <button id="actEnd" type="button" className="ghost" onClick={() => confirm(t('actEndQ')) && curRef?.end()}>
          {t('actEnd')}
        </button>
      </div>
      {mayPeek && peeking && <SecretWord game={game} />}
    </>
  );
}

function NextButton({ game, turn }: { game: ActivityLive; turn: LiveTurn }) {
  const t = useT();
  const [pressed, setPressed] = useState(false);
  const going = pressed || !!turn.go;
  useNow(!going);
  return (
    <button
      id="actNext"
      type="button"
      className={`big green${going ? '' : ' counting'}`}
      disabled={going}
      onClick={() => {
        setPressed(true);
        curRef?.next();
      }}
    >
      {t(game.champ ? 'actSeeChamp' : 'actNextTurn')}
      {!going && ` (${actNextLeft(turn)}s)`}
    </button>
  );
}

// The word is shown only while the button is held down: everybody sees the big screen.
function PeekButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useT();
  const hide = () => onChange(false);
  return (
    <button
      id="actPeek"
      type="button"
      className={`ghost actPeek${on ? ' on' : ''}`}
      title={t('actPeekTip')}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        onChange(true);
      }}
      onPointerUp={hide}
      onPointerCancel={hide}
      onLostPointerCapture={hide}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        onChange(true);
      }}
      onKeyUp={hide}
      onBlur={hide}
      onContextMenu={(event) => event.preventDefault()}
    >
      {t('actPeek')}
    </button>
  );
}

function SecretWord({ game }: { game: ActivityLive }) {
  const t = useT();
  const word: CardWord | null = curRef?.cur() || null;
  const [, ...others] = (word?.w || '')
    .split('|')
    .map((one) => one.trim())
    .filter(Boolean);
  return (
    <div id="actPeekBox" className="actPeekBox" aria-live="polite">
      <div className="pkHead">{t(word ? 'actPeekHead' : 'actPeekNone')}</div>
      {word && (
        <>
          <WordIn
            words={translations(word, game.lang)}
            fallback={game.lang}
            className="actAnsW actBig"
            others="actAnsO"
          />
          {others.length > 0 && (
            <small className="pkAlt">
              {t('actPeekAlt')} {others.join(', ')}
            </small>
          )}
          <div className="pkPts">
            {'⭐'.repeat(word.p || 1)}
            <AgeTag from={word.a} to={word.b} />
          </div>
        </>
      )}
    </div>
  );
}

// The host says who has guessed the word.
export function JudgeButtons({ game, turn }: { game: ActivityLive; turn: LiveTurn }) {
  const t = useT();
  const ids = (game.ring || []).filter(
    (id) => id !== turn.drawer && id !== DEVICE_ID && !isBlk(id) && !turn.out?.includes(id),
  );
  return (
    <div id="actMark" className="actMark">
      <div className="actMarkL">{t('actMarkL')}</div>
      {ids.map((id) => (
        <button
          key={id}
          type="button"
          style={{ '--c': chColor(game, id) } as React.CSSProperties}
          onClick={() => curRef?.finish(id)}
        >
          ✔ {chAvName(game, id)}
        </button>
      ))}
    </div>
  );
}
