// How to play: opened with the info button in the lobby and with ❓ in a room (then with "your part").
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Dialog } from '../../ui/Dialog';
import { Rich } from '../../ui/Rich';
import { useT, useTexts, type TextKey, type Texts } from '../texts';

export type Role = 'host' | 'watch' | 'draw' | 'guide' | 'solo';
export type GameInfo = { play: string; role: Role };

// The game and the role of the room this device is in
let inRoom: GameInfo | null = null;
const readers = new Set<() => void>();
export function setRoomInfo(info: GameInfo) {
  if (inRoom?.play === info.play && inRoom.role === info.role) return;
  inRoom = info;
  readers.forEach((reader) => reader());
}
export const getRoomInfo = () => inRoom;
export const setGameRole = (game: { play?: string | null }, role: Role) =>
  setRoomInfo({ play: game.play || 'hall', role });
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}

const GAMES = {
  hall: ['playHall', 'descHall', 'grpHallSub'],
  online: ['playOnline', 'descOnline', 'grpOnlineSub'],
  chain: ['playChain', 'descChain', 'grpOnlineSub'],
  activity: ['playAct', 'descAct', 'grpOnlineSub'],
} as const satisfies Record<string, readonly TextKey[]>;
type Play = keyof typeof GAMES;

function yourPart(play: Play, role: Role): keyof Texts['howToYou_'] | null {
  if (role === 'watch') return play === 'hall' || play === 'online' ? 'watchClap' : 'watch';
  if (role === 'guide') return 'guide';
  if (role === 'draw') return play === 'online' ? 'onlineDraw' : 'hallDraw';
  if (role === 'solo') return play === 'activity' ? 'act' : 'chain';
  return null;
}

// Without "info" the dialog follows the room: the host may choose another game while it is open.
export function GameInfoDialog({ info, onClose }: { info?: GameInfo; onClose: () => void }) {
  const t = useT();
  const texts = useTexts();
  const room = useSyncExternalStore(subscribe, getRoomInfo);
  const { play: wanted, role } = info || room || { play: 'hall', role: 'host' };
  const play: Play = Object.keys(GAMES).includes(wanted) ? (wanted as Play) : 'hall';
  const [title, description, who] = GAMES[play];
  const part = yourPart(play, role);
  const okRef = useRef<HTMLButtonElement>(null);
  useEffect(() => okRef.current?.focus({ preventScroll: true }), []);

  return (
    <Dialog labelledBy="giTitle" onClose={onClose}>
      <div className="modalBox gameInfoBox">
        <h2 id="giTitle">{t(title)}</h2>
        <p id="giWho" className="giWho">
          {t(who)}
        </p>
        <p id="giDesc" className="giDesc">
          {t(description)}
        </p>
        {part && (
          <div id="giYouBox" className="giYou">
            <h3>{t('howToYou')}</h3>
            <ul id="giYou">
              {texts.howToYou_[part].map((line, index) => (
                <li key={index}>
                  <Rich text={line} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <h3>{t('howToPlay')}</h3>
        <ol id="giSteps" className="giSteps">
          {texts.howTo[play].map((line, index) => (
            <li key={index}>
              <Rich text={line} />
            </li>
          ))}
        </ol>
        <button ref={okRef} id="giClose" type="button" className="big green" onClick={onClose}>
          OK 👍
        </button>
      </div>
    </Dialog>
  );
}
