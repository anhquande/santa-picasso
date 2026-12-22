// 🔁 Opened by the room code on the board, the guide's and the waiting screen: go to another room
import { useEffect } from 'react';
import { Dialog } from '../../ui/Dialog';
import { Rich } from '../../ui/Rich';
import { RecentRooms } from '../room/RecentRooms';
import { goToRoom, useRoomCode } from '../room/room-code';
import { useT } from '../texts';
import { readRecent } from '../session/recent-rooms';
import { leaveGuard, setLeaveGuard } from '../navigation';
import { isMobile } from '../browser';

export function RoomSwitchDialog({ room, onClose }: { room: string; onClose: () => void }) {
  const t = useT();
  const code = useRoomCode((next) => {
    onClose();
    if (leaveGuard && !leaveGuard()) return; // in the middle of a game: asks first
    setLeaveGuard(null);
    goToRoom(next);
  }, room);
  useEffect(() => {
    // On a phone the keyboard would cover the list of rooms.
    const others = readRecent().some((recent: { room: string }) => recent.room !== room);
    if (!isMobile() || !others) code.focus();
  }, []);
  return (
    <Dialog labelledBy="rmTitle" onClose={onClose}>
      <div className="modalBox roomSwBox">
        <h2 id="rmTitle">{t('roomSwHead')}</h2>
        <p id="rmNow" className="rmNow">
          <Rich text={t('roomSwNow')} params={{ room }} />
        </p>
        <input {...code.input} id="rmCode" className="rmCode" placeholder="KQ7M" inputMode="text" />
        <p id="rmErr" className="err">
          {code.error}
        </p>
        <RecentRooms id="rmRecent" skip={room} onPick={(next) => void code.submit(next)} />
        <div className="hostBtns">
          <button id="rmGo" type="button" className="big" disabled={code.busy} onClick={() => void code.submit()}>
            {t('roomSwGo')}
          </button>
          <button id="rmNo" type="button" className="big secondary" onClick={onClose}>
            {t('cancel')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
