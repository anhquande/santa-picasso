// A link to a room that is closed or gone (often a bookmark): says so and leads to another room
import { useEffect } from 'react';
import { Rich } from '../../ui/Rich';
import { ClosedResults } from '../room/ClosedResults';
import { RecentRooms } from '../room/RecentRooms';
import { goToRoom, useRoomCode } from '../room/room-code';
import { useT } from '../texts';
import { forgetHost, forgetRoom } from '../session/recent-rooms';
import { isMobile, noEmoji } from '../browser';

type Props = { room: string; closed: boolean; archive?: string }; // archive: id of the last saved game

export function DeadRoom({ room, closed, archive }: Props) {
  const t = useT();
  const code = useRoomCode(goToRoom);
  useEffect(() => {
    forgetRoom(room);
    forgetHost(room);
    if (!isMobile()) code.focus();
  }, [room]);
  return (
    <div className={`deadRoom ${closed ? 'closed' : 'gone'}`}>
      <div className="drIco" aria-hidden="true">
        {closed ? '🚪' : '🔍'}
      </div>
      <h3>{noEmoji(t(closed ? 'closedHead' : 'deadGoneHead'))}</h3>
      <p className="drMsg">
        <Rich text={t(closed ? 'deadClosedMsg' : 'deadGoneMsg')} params={{ room: <b>{room}</b> }} />
      </p>
      {closed && <ClosedResults room={room} />}
      {archive && (
        <button
          type="button"
          className="drAlbum secondary"
          onClick={() => location.assign(`${location.pathname}?album=${room}&s=${encodeURIComponent(archive)}`)}
        >
          {t('closedAlbum')}
        </button>
      )}
      <div className="drJoin">
        <label htmlFor="drCode">{t('deadOther')}</label>
        <div className="codeRow">
          <input {...code.input} id="drCode" placeholder={t('roomPh')} />
          <button id="drGo" type="button" className="green" disabled={code.busy} onClick={() => void code.submit()}>
            {t('homeJoinBtn')}
          </button>
        </div>
        <p id="drErr" className="err">
          {code.error}
        </p>
      </div>
      <RecentRooms id="drRecent" skip={room} onPick={(next) => void code.submit(next)} />
      <p className="drTip">{t('deadTip')}</p>
      <button
        type="button"
        className="linkBtn drHome"
        onClick={() => {
          try {
            sessionStorage.setItem('santa-noauto', '1');
          } catch {
            // no storage
          }
          location.assign(location.pathname);
        }}
      >
        {t('closedHome')}
      </button>
    </div>
  );
}
