import { useT } from '../texts';
import { topicOf, type LiveTurn } from './game';
import { I18N } from '../../i18n';

// The hints of the turn: the topic after a third of the time, a clue after two thirds
export function Hint({ turn }: { turn: LiveTurn }) {
  const t = useT();
  const { hint = 0, cat, tips, tip } = turn;
  const clue = hint >= 2 && (tips?.[I18N.lang as keyof typeof tips] || tip);
  return (
    <>
      {cat && (
        <>
          💡 {t('actCatL')}: <b>{topicOf(cat)}</b>
        </>
      )}
      {clue && (
        <span className="actTip">
          {cat ? ' · ' : '💡 '}
          {t('actTipL')}: <b>{clue}</b>
        </span>
      )}
    </>
  );
}
