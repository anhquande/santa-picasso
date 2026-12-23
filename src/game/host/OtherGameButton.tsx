// "Play another game" on the final screens: the room and its code stay.
import { useState } from 'react';
import { dialogs } from '../dialogs';
import { useT } from '../texts';
import { type GameKind } from './games';
import { switchGame } from './open-room';

export function OtherGameButton({ room, play }: { room: string; play?: string | null }) {
  const t = useT();
  const [busy, setBusy] = useState(false); // the finished game is being saved
  const choose = async () => {
    const kind = await dialogs.otherGame({ room, current: (play || 'hall') as GameKind });
    if (!kind) return;
    setBusy(true);
    try {
      await switchGame(room, kind);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button id="btnOtherGame" type="button" className="big secondary" disabled={busy} onClick={() => void choose()}>
      {busy && '⏳ '}
      {t('otherGame')}
    </button>
  );
}
