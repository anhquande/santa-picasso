// One tile per game. A click asks for the host's PIN and creates a room; ❤️ likes the game (once per device).
import { useEffect, useState } from 'react';
import { useLang } from '../../ui/useLang';
import { dialogs } from '../dialogs';
import { createRoom, type GameKind as GameId } from '../host/open-room';
import { useT, type TextKey } from '../texts';
import { net } from '../session/connection';
import { navBack } from '../navigation';
import { noEmoji } from '../browser';

type Tile = {
  id: GameId;
  icon: string;
  badge: string;
  inRoom?: boolean; // everyone is in one room
  name: TextKey;
  text: TextKey;
  who: TextKey;
  background: string;
};
type Stats = Partial<Record<GameId, { plays?: number; likes?: number }>>;

// A new game: one entry here and its texts in src/i18n/
const GAMES: Tile[] = [
  {
    id: 'hall',
    icon: '🙈',
    badge: '👏',
    inRoom: true,
    name: 'playHall',
    text: 'descHall',
    who: 'whoHall',
    background: 'linear-gradient(135deg,#ff6b6b,#ffb443)',
  },
  {
    id: 'online',
    icon: '🙈',
    badge: '🌐',
    name: 'playOnline',
    text: 'descOnline',
    who: 'whoOnline',
    background: 'linear-gradient(135deg,#4f7cff,#9b6bff)',
  },
  {
    id: 'chain',
    icon: '🔁',
    badge: '✏️',
    name: 'playChain',
    text: 'descChain',
    who: 'whoChain',
    background: 'linear-gradient(135deg,#16a36a,#7bd88f)',
  },
  {
    id: 'activity',
    icon: '🃏',
    badge: '🏆',
    name: 'playAct',
    text: 'descAct',
    who: 'whoAct',
    background: 'linear-gradient(135deg,#a259ff,#ff6fb5)',
  },
];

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
  const count = (number = 0) => number.toLocaleString(lang);

  const create = async (id: GameId) => {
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
      <h2 className="pickHead">{t('pickGame')}</h2>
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
