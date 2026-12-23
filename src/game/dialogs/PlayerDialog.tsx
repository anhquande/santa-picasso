// "✏️ Change" on the waiting screen: another name and avatar for a player who is already in the room
import { useEffect, useRef, useState } from 'react';
import { Dialog } from '../../ui/Dialog';
import { useRoom } from '../../ui/room-store';
import { changePlayer } from '../play/change-player';
import { ProfileForm, type Players } from '../ProfileForm';
import { useT } from '../texts';
import { net } from '../session/connection';
import { DEVICE_ID } from '../session/device';

export type PlayerQuestion = { room: string; name: string; avatar?: string | null };

// The game cannot start while the form is open: a forgotten one closes, or nobody could play.
const IDLE = 60_000; // ms

export function PlayerDialog({ room, name, avatar, onClose }: PlayerQuestion & { onClose: () => void }) {
  const t = useT();
  const players = useRoom<Players>(room, 'players') || {};
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const path = `players/${DEVICE_ID}/editing`;
    const tell = (editing: true | null) => net.set(room, path, editing).catch(() => {});
    void tell(true);
    return () => void tell(null);
  }, [room]);

  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    let timer = setTimeout(() => close.current(), IDLE);
    const again = () => {
      clearTimeout(timer);
      timer = setTimeout(() => close.current(), IDLE);
    };
    const signs = ['pointerdown', 'keydown', 'input'];
    signs.forEach((sign) => document.addEventListener(sign, again));
    return () => {
      clearTimeout(timer);
      signs.forEach((sign) => document.removeEventListener(sign, again));
    };
  }, []);

  const save = async (newName: string, newAvatar: string) => {
    setBusy(true);
    setFailed(false);
    const result = await changePlayer(room, newName, newAvatar);
    if (result === 'saved') return onClose();
    setBusy(false);
    setFailed(result === 'failed');
  };
  return (
    <Dialog easyClose={false} onClose={onClose}>
      <div className="modalBox profileBox">
        <div>
          <ProfileForm
            head={t('profTitle')}
            button={t('save')}
            name={name}
            avatar={avatar}
            players={players}
            busy={busy}
            note={failed && <p className="err">{t('meSaveErr')}</p>}
            onCancel={onClose}
            onSubmit={(newName, newAvatar) => void save(newName, newAvatar)}
          />
        </div>
      </div>
    </Dialog>
  );
}
