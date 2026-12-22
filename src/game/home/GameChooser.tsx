// One tile per game. A click asks for the host's PIN and creates a room, or goes on in the last room while people are
// waiting there. ❤️ likes the game (once per device).
import { useEffect, useState } from 'react';
import { useLang } from '../../ui/useLang';
import { dialogs } from '../dialogs';
import { GAMES, type GameKind as GameId } from '../host/games';
import { createRoom, playInRoom } from '../host/open-room';
import { Rich } from '../../ui/Rich';
import { useT } from '../texts';
import { findWaitingRoom, useWaitingRoom } from './waiting-room';
import { net } from '../session/connection';
import { navBack } from '../navigation';
import { noEmoji } from '../browser';

type Stats = Partial<Record<GameId, { plays?: number; likes?: number }>>;

const LIKED = 'santa-liked';
const readLiked = (): GameId[] => {
  try {
    return JSON.parse(localStorage.getItem(LIKED)!) || [];
  } catch {
    return [];
  }
};

export function GameChooser() {
  const t = useT();
  const lang = useLang();
  const [stats, setStats] = useState<Stats | null>(null);
  const [liked, setLiked] = useState(readLiked);
  useEffect(() => net.onStats((loaded: Stats | null) => setStats(loaded || {})), []);
  const waiting = useWaitingRoom(); // undefined while it is loading
  const [fresh, setFresh] = useState(false); // a new room, although people are waiting
  const stay = !!waiting && !fresh;
  const count = (number = 0) => number.toLocaleString(lang);

  const create = async (id: GameId) => {
    const room = fresh ? null : waiting === undefined ? await findWaitingRoom() : waiting;
    if (room) return playInRoom(room, id);
    const pin = await dialogs.pin(null);
    if (pin) await createRoom(id, pin);
  };
  const like = (id: GameId) => {
    const on = !liked.includes(id);
    const next = on ? [...liked, id] : liked.filter((other) => other !== id);
    setLiked(next);
    try {
      localStorage.setItem(LIKED, JSON.stringify(next));
    } catch {
      // no storage: the like still counts
    }
    // Shown at once, also without a connection
    const likes = Math.max(0, (stats?.[id]?.likes || 0) + (on ? 1 : -1));
    setStats({ ...stats, [id]: { ...stats?.[id], likes } });
    net.bumpStat(id, 'likes', on ? 1 : -1).catch(() => {});
  };

  return (
    <div className="card gamesCard" id="gamesCard">
      <h2 className="pickHead">{t(stay ? 'pickNext' : 'pickGame')}</h2>
      {waiting && (
        <div id="stayBox" className="stayBox">
          {stay && (
            <span>
              <Rich text={t('stayInRoom')} params={{ room: waiting }} />
            </span>
          )}
          <button id="btnStay" type="button" className="linkBtn" onClick={() => setFresh(!fresh)}>
            {stay ? t('newRoomInstead') : t('stayInstead', { room: waiting })}
          </button>
        </div>
      )}
      <div id="gameGrid" className="gameGrid">
        {GAMES.map(({ id, icon, badge, inRoom, name, text, who, background }) => {
          const { plays = 0, likes = 0 } = stats?.[id] || {};
          const on = liked.includes(id);
          return (
            <div
              key={id}
              className="gTile"
              role="button"
              tabIndex={0}
              data-p={id}
              style={{ '--g': background } as React.CSSProperties}
              onClick={() => void create(id)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return;
                event.preventDefault();
                void create(id);
              }}
            >
              <div className="gIco" aria-hidden="true">
                <span>{icon}</span>
                <i>{badge}</i>
              </div>
              <div className="gInfo">
                <div className={`gGrp ${inRoom ? 'hall' : 'online'}`}>{t(inRoom ? 'grpHall' : 'grpOnline')}</div>
                <b className="gName">{noEmoji(t(name))}</b>
                <p className="gDesc">{t(text)}</p>
                <div className="gMeta">
                  <span className="gWho">{t(who)}</span>
                  <span className="gPlays">{stats && (plays ? t('gPlays', { n: count(plays) }) : t('gNew'))}</span>
                  <button
                    type="button"
                    className={`gLike${on ? ' on' : ''}`}
                    aria-pressed={on}
                    title={t('gLike')}
                    onClick={(event) => {
                      event.stopPropagation(); // not a click on the tile
                      like(id);
                    }}
                  >
                    {on ? '❤️' : '🤍'} <span>{count(likes)}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <button id="btnGamesBack" type="button" className="linkBtn" onClick={() => navBack()}>
        {t('back')}
      </button>
    </div>
  );
}
