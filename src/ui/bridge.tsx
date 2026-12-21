// The only way from the old scripts in src/app/ to the React parts of the game page: window.UI, one typed function
// per dialog (specs/019-react-migration/contracts/ui.md). Goes when the last old caller is gone.
import { createRoot } from 'react-dom/client';
import { AdminLoginDialog } from '../game/dialogs/AdminLoginDialog';
import { ClosedDialog, type ClosedRoom } from '../game/dialogs/ClosedDialog';
import { ConfirmDialog, type Question } from '../game/dialogs/ConfirmDialog';
import { FeedbackDialog } from '../game/dialogs/FeedbackDialog';
import { GameInfoDialog, getRoomInfo, setRoomInfo, type GameInfo } from '../game/dialogs/GameInfoDialog';
import { BlockedMessage, NoticeMessage } from '../game/dialogs/Messages';
import { MicDialog, type Meter } from '../game/dialogs/MicDialog';
import { NoticeDialog } from '../game/dialogs/NoticeDialog';
import { PinDialog, type PinAnswer, type PinQuestion } from '../game/dialogs/PinDialog';
import { QrDialog, type QrLink } from '../game/dialogs/QrDialog';
import { isAdmin } from './admin';
import { closeAllLayers, closeLayer, Layers, openLayer } from './layers';

const bridge = {
  closeAll: closeAllLayers,
  confirm: (question: Question) =>
    openLayer<boolean>('confirm', (close) => <ConfirmDialog {...question} onAnswer={close} />),
  cancelConfirm: () => closeLayer('confirm'),
  qr: (link: QrLink) => openLayer('qr', (close) => <QrDialog {...link} onClose={() => close(true)} />),

  setRoomInfo,
  getRoomInfo,
  gameInfo: (info?: GameInfo) =>
    openLayer('gameInfo', (close) => <GameInfoDialog info={info} onClose={() => close(true)} />),

  // true when this tab is (now) logged in as admin
  adminLogin: async () =>
    isAdmin() || !!(await openLayer<boolean>('adminLogin', (close) => <AdminLoginDialog onDone={close} />)),
  pin: (question: PinQuestion): Promise<PinAnswer> =>
    openLayer<string>('pin', (close) => <PinDialog question={question} onAnswer={close} />),

  feedback: () => openLayer('feedback', (close) => <FeedbackDialog onClose={() => close(true)} />),
  micTest: (meter: Meter) => openLayer('mic', (close) => <MicDialog meter={meter} onClose={() => close(true)} />),

  sendNotice: (room: string) =>
    openLayer('sendNotice', (close) => <NoticeDialog room={room} onClose={() => close(true)} />),
  // true when the player has pressed OK, null when the notice was taken away
  showNotice: (text: string) =>
    openLayer('notice', (close) => <NoticeMessage text={text} onClose={() => close(true)} />),
  hideNotice: () => closeLayer('notice'),
  showBlocked: (blocked: boolean) =>
    openLayer('blocked', (close) => <BlockedMessage blocked={blocked} onClose={() => close(true)} />),
  roomClosed: (closed: ClosedRoom) => openLayer('closed', () => <ClosedDialog {...closed} />),
};

export type Bridge = typeof bridge; // the type of the global UI in types/globals.d.ts

export function startBridge() {
  window.UI = bridge;
  createRoot(document.getElementById('ui')!).render(<Layers />);
}
