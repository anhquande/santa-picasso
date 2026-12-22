// The player whose turn it is sees the card: another card, draw or describe, then one of the three words
import { useEffect, useState } from 'react';
import { useT } from '../texts';
import { CardFront, CardScene } from './Cards';
import { type ActivityLive, type Card, type LiveTurn } from './game';
import { net } from '../session/connection';
import { actDescOnly, actMixed } from '../rules/cards';
import { micOk } from '../browser';

const TURNS_OVER = 700; // ms, the animation of the chosen word
const NO_ANSWER = 6000; // the referee does not deal a card: the pile can be touched again

type Props = { room: string; game: ActivityLive; turn: LiveTurn; card: Card };

export function CardChoice({ room, game, turn, card }: Props) {
  const t = useT();
  const { c: words, k: swaps = 0, prev } = card;
  const onlyVoice: boolean = actDescOnly(game);
  const mayChoose: boolean = actMixed(game);
  const canRecord: boolean = micOk();
  const [mode, setMode] = useState<'draw' | 'voice'>(onlyVoice ? 'voice' : 'draw');
  const [picked, setPicked] = useState<number | null>(null);
  const [asked, setAsked] = useState(-1); // the card that is being swapped
  const swapping = asked === swaps;
  const path = `act/t${turn.n}`;

  useEffect(() => {
    if (!swapping) return;
    const timer = setTimeout(() => setAsked(-1), NO_ANSWER);
    return () => clearTimeout(timer);
  }, [swapping]);

  const swap = () => {
    if (swapping || picked !== null) return;
    setAsked(swaps);
    net.set(room, `${path}/more`, { k: swaps + 1, side: 'L', at: net.now() }).catch(() => {});
  };
  const pick = (index: number) => {
    setPicked(index);
    const value = mode === 'voice' ? { i: index, m: 'voice' } : index;
    setTimeout(() => net.set(room, `${path}/pick`, value), TURNS_OVER);
  };

  const noMicrophone = !canRecord && (mayChoose || onlyVoice);
  return (
    <>
      <div className="actCardT">{t(onlyVoice ? 'actYourTurnD' : mayChoose ? 'actYourTurnV' : 'actYourTurn')}</div>
      {mayChoose && (
        <div className="actModes">
          <span>{t('actModeQ')}</span>
          {(['draw', 'voice'] as const).map((one) => (
            <button
              key={one}
              type="button"
              className={mode === one ? 'on' : ''}
              aria-pressed={mode === one}
              disabled={one === 'voice' && !canRecord}
              onClick={() => setMode(one)}
            >
              {t(one === 'draw' ? 'actModeDraw' : 'actModeVoice')}
            </button>
          ))}
        </div>
      )}
      {noMicrophone && <div className="actModeNo">{t(onlyVoice ? 'actDescNoMic' : 'actModeNoMic')}</div>}
      <CardScene
        key={swaps}
        room={room}
        mode="deal"
        className={picked !== null ? 'chosen' : swapping ? 'more' : ''}
        turn={{ ...turn, redraw: swaps, left: card.left ?? turn.left }}
        front={
          <CardFront words={words} game={game} picked={picked} disabled={swapping || picked !== null} onPick={pick} />
        }
        old={swaps > 0 && prev && <CardFront words={prev} game={game} />}
        onSwap={swap}
      />
      <div className="actCardH">
        <b>{t('actRedrawHint')}</b>
        <br />
        {t('actCardHint')}
        <br />
        {t('actLangHint')}
      </div>
    </>
  );
}
