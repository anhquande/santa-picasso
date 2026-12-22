// The player with the card judges the answers: who guessed it, give up, and "was the spoken answer right?"
import { useT } from '../texts';
import { type ActivityLive, type Guess, type LiveTurn } from './game';
import { isBlk } from '../session/blocked';
import { chAvName, chColor } from '../rules/people';

export type Command = { k: 'ok'; by: string; auto?: true } | { k: 'skip' | 'bzOk' | 'bzNo' };
type Send = (command: Command) => void;

type Props = {
  question: 'ok' | 'skip';
  game: ActivityLive;
  turn: LiveTurn;
  guesses: Guess[];
  onSend: Send;
  onCancel: () => void;
};

export function JudgeQuestion({ question, game, turn, guesses, onSend, onCancel }: Props) {
  const t = useT();
  const cancel = (
    <button type="button" className="actAskNo" onClick={onCancel}>
      {t(turn.mode === 'voice' ? 'actCancelV' : 'actCancel')}
    </button>
  );
  if (question === 'skip')
    return (
      <>
        <div className="actAskT">{t('actSkipQ')}</div>
        <div className="actAsk">
          <button type="button" className="actAskSkip" onClick={() => onSend({ k: 'skip' })}>
            {t('actSkipBtn')}
          </button>
          {cancel}
        </div>
      </>
    );
  // Whoever guessed last comes first.
  const last: Record<string, Guess> = {};
  for (const guess of guesses) if (!guess.rec && !guess.emo) last[guess.by] = guess;
  const ids = (game.ring || [])
    .filter((id) => id !== turn.drawer && !isBlk(id) && !turn.out?.includes(id))
    .sort((a, b) => (last[b]?.at || 0) - (last[a]?.at || 0));
  return (
    <>
      <div className="actAskT">{t('actWhoOk')}</div>
      <div className="actAsk">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            className="actAskWho"
            style={{ '--c': chColor(game, id) } as React.CSSProperties}
            onClick={() => onSend({ k: 'ok', by: id })}
          >
            <b>✔ {chAvName(game, id)}</b>
            {last[id] && <span>{last[id].voice ? `🗣️ ${t('actSaidIt')}` : `“${last[id].text || ''}”`}</span>}
          </button>
        ))}
        {cancel}
      </div>
    </>
  );
}

// Somebody says the answer aloud to the whole room (devices that cannot record).
export function BuzzQuestion({ game, by, onSend }: { game: ActivityLive; by: string; onSend: Send }) {
  const t = useT();
  return (
    <>
      <div className="actAskT">🙋 {t('bzAnswering', { name: chAvName(game, by) })}</div>
      <div className="bzQ">{t('bzJudgeQ')}</div>
      <div className="actAsk bzBtns">
        <button type="button" className="big green" onClick={() => onSend({ k: 'bzOk' })}>
          {t('bzOk')}
        </button>
        <button type="button" className="big bzNo" onClick={() => onSend({ k: 'bzNo' })}>
          {t('bzNo')}
        </button>
      </div>
    </>
  );
}
