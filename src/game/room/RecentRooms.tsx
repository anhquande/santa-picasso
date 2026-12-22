// The rooms this device has been in, as buttons. Rooms that are gone or closed are forgotten.
import { useEffect, useState } from 'react';
import { useT, type TextKey } from '../texts';
import { forgetRoom, readRecent } from '../session/recent-rooms';
import { net } from '../session/connection';

type Row = { room: string; game: { play?: string; phase?: string } };
type Props = { id: string; skip?: string; onPick: (room: string) => void };

const NAMES: Record<string, TextKey> = { online: 'playOnline', chain: 'playChain', activity: 'playAct' };
const stateOf = (phase?: string) =>
  phase === 'lobby' ? 'recentLobby' : phase === 'final' ? 'recentEnd' : 'recentPlaying';

async function loadRows(skip: string) {
  const rooms: string[] = readRecent()
    .map(({ room }: { room: string }) => room)
    .filter((room: string) => room !== skip);
  const rows = await Promise.all(
    rooms.map(async (room): Promise<Row | null> => {
      try {
        const [game, closed] = await Promise.all([net.get(room, 'game'), net.get(room, 'closed')]);
        if (game && !closed) return { room, game };
        forgetRoom(room);
      } catch {
        // not readable now: kept, but not shown
      }
      return null;
    }),
  );
  return rows.filter((row) => row !== null);
}

export function RecentRooms({ id, skip = '', onPick }: Props) {
  const t = useT();
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    let active = true;
    void loadRows(skip).then((loaded) => active && setRows(loaded));
    return () => {
      active = false;
    };
  }, [skip]);
  if (!rows.length) return null;
  return (
    <div id={id} className="recentBox">
      <div className="rcHead">{t('recentHead')}</div>
      <div className="rcList">
        {rows.map(({ room, game }) => {
          const state = stateOf(game.phase);
          return (
            <div key={room} className="rcItem">
              <button type="button" className="rcGo" onClick={() => onPick(room)}>
                <b>🔑 {room}</b>
                <span>{t(NAMES[game.play || ''] || 'playHall')}</span>
                <small className={`rcSt ${state}`}>{t(state)}</small>
              </button>
              <button
                type="button"
                className="rcDel"
                title={t('recentForget')}
                aria-label={t('recentForget')}
                onClick={() => {
                  forgetRoom(room);
                  setRows(rows.filter((row) => row.room !== room));
                }}
              >
                ✖
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
