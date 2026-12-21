// 🚪 The host has closed the room; there is no way back, only on to another page.
import { Dialog } from '../../ui/Dialog';
import { useT } from '../texts';

export type ClosedRoom = { room: string; mine: boolean; archive: string | null };

const go = (query: string) => location.assign(location.pathname + query);
// The page that opens next must not join a room by itself.
function goWithoutJoining(query: string) {
  try {
    sessionStorage.setItem('santa-noauto', '1');
  } catch {
    // no storage
  }
  go(query);
}

export function ClosedDialog({ room, mine, archive }: ClosedRoom) {
  const t = useT();
  return (
    <Dialog alert easyClose={false} labelledBy="closedHead" onClose={() => {}}>
      <div className="modalBox closedBox">
        <div className="closedIco" aria-hidden="true">
          🚪🎄
        </div>
        <h2 id="closedHead">{t('closedHead')}</h2>
        <p id="closedMsg" className="closedMsg">
          {t(mine ? 'closedMine' : 'closedMsg', { room })}
        </p>
        <div className="hostBtns">
          <button id="closedHome" type="button" className="big" onClick={() => goWithoutJoining('')}>
            {t('closedHome')}
          </button>
          <button
            id="closedRes"
            type="button"
            className="big secondary"
            onClick={() => goWithoutJoining(`?join=${room}`)}
          >
            {t('crSee')}
          </button>
          {archive && (
            <button
              id="closedAlbum"
              type="button"
              className="big secondary"
              onClick={() => go(`?album=${room}&s=${encodeURIComponent(archive)}`)}
            >
              {t('closedAlbum')}
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
