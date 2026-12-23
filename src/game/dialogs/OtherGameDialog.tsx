// The other three games, after the end of one
import { Dialog } from '../../ui/Dialog';
import { Rich } from '../../ui/Rich';
import { noEmoji } from '../browser';
import { GAMES, type GameKind } from '../host/games';
import { useT } from '../texts';

export type OtherGame = { room: string; current: GameKind };
type Props = OtherGame & { onAnswer: (kind: GameKind | null) => void };

export function OtherGameDialog({ room, current, onAnswer }: Props) {
  const t = useT();
  return (
    <Dialog labelledBy="ogTitle" onClose={() => onAnswer(null)}>
      <div className="modalBox">
        <h2 id="ogTitle">{t('pickNext')}</h2>
        <p>
          <Rich text={t('stayInRoom')} params={{ room }} />
        </p>
        <div className="ogGames">
          {GAMES.filter(({ id }) => id !== current).map(({ id, icon, badge, name, background }) => (
            <button
              key={id}
              type="button"
              className="ogGame"
              data-p={id}
              style={{ '--g': background } as React.CSSProperties}
              onClick={() => onAnswer(id)}
            >
              <span className="gIco" aria-hidden="true">
                <span>{icon}</span>
                <i>{badge}</i>
              </span>
              <b>{noEmoji(t(name))}</b>
            </button>
          ))}
        </div>
        <button id="ogNo" type="button" className="big secondary" onClick={() => onAnswer(null)}>
          {t('cancel')}
        </button>
      </div>
    </Dialog>
  );
}
