// The middle of the board at the end of a turn (the word, who guessed it) and at the end of the game
import { Fragment } from 'react';
import { AfterGame } from '../play/parts';
import { useT, useTexts } from '../texts';
import { WordIn } from '../WordIn';
import { fullName, type ActivityLive, type LiveTurn } from './game';
import { useNow } from './hooks';
import { chAvName } from '../rules/people';
import { LANG_FLAG, actNextLeft } from '../rules/answers';

export function TurnResult({ game, turn }: { game: ActivityLive; turn: LiveTurn }) {
  const t = useT();
  const { drawer = '', winner, word, wx, cheat, blk, skip, dp, pts, gpts, mode } = turn;
  const name = fullName(game, drawer);
  if (blk && !word)
    return (
      <>
        <div className="actBig">🚫</div>
        <div>{t('actBlkTurn', { name })}</div>
      </>
    );
  const guesser = winner && fullName(game, winner);
  const nobody = cheat ? 'actCheated' : blk ? 'actBlkTurn' : skip ? 'actSkipped' : 'actNobody';
  return (
    <>
      <div>{t('actAnswer')}</div>
      <WordIn words={wx || {}} fallback={game.lang} word={word} className="actAnsW actBig" others="actAnsO" />
      <div>{guesser ? t('actWon', { name: guesser, n: gpts || pts || 0 }) : t(nobody, { name })}</div>
      {guesser && !!dp && (
        <div className="actBonus">{t(mode === 'voice' ? 'actDescPts' : 'actDrawerPts', { name, n: dp })}</div>
      )}
      {guesser && <RightAnswer name={guesser} got={turn.got} />}
      <NextTurn game={game} turn={turn} />
    </>
  );
}

// What the winner typed, and in which language it was right
function RightAnswer({ name, got }: { name: string; got: LiveTurn['got'] }) {
  const t = useT();
  const { langNames } = useTexts();
  if (got?.voice)
    return (
      <div className="actGot">
        <span className="actGotM">🙋🗣️ {t('bzGot', { name })}</span>
      </div>
    );
  if (!got?.text) return null;
  return (
    <div className="actGot">
      <span className="actGotQ">
        {t('actTyped', { name })} <b>“{got.text}”</b>
      </span>
      <span className="actGotM">
        {got.lang ? (
          <>
            ✅ {t('actMatches')} {LANG_FLAG[got.lang] || '🌍'} {langNames[got.lang] || got.lang}: <b>{got.form}</b>
          </>
        ) : (
          `✋ ${t('actByHand')}`
        )}
      </span>
    </div>
  );
}

const SOON = 3; // seconds

function NextTurn({ game, turn }: { game: ActivityLive; turn: LiveTurn }) {
  const t = useT();
  const waiting = !turn.go;
  useNow(waiting);
  if (!waiting) return null;
  const seconds: number = actNextLeft(turn);
  return (
    <div className={`actNextIn${seconds <= SOON ? ' soon' : ''}`}>
      {t(game.champ ? 'actChampIn' : 'actNextIn', { n: seconds })}
    </div>
  );
}

export function FinalRanking({ room, game, player }: { room: string; game: ActivityLive; player: boolean }) {
  const t = useT();
  const { ring = [], pos = {}, champ, ended, goal } = game;
  const winners = champ || [];
  const order = [...ring].sort((a, b) => (pos[b] || 0) - (pos[a] || 0));
  return (
    <>
      {!!ended && <div className="actEnded">{t('actEnded')}</div>}
      <div className="actBig">
        {winners.length ? `🏆 ${winners.map((id) => chAvName(game, id)).join(' & ')}` : '🤝'}
      </div>
      <div>{t(winners.length ? 'actChamp' : 'actNoChamp')}</div>
      <div className="actPosL">
        {order.map((id, index) => (
          <Fragment key={id}>
            {index > 0 && ' · '}
            <span>
              {winners.includes(id) && '🏆 '}
              {chAvName(game, id)}: {pos[id] || 0}/{goal}
            </span>
          </Fragment>
        ))}
      </div>
      {player && <AfterGame room={room} />}
    </>
  );
}
