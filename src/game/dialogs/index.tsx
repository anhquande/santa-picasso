// Opens the dialogs of the game page.
import { AdminLoginDialog } from './AdminLoginDialog';
import { ClosedDialog, type ClosedRoom } from './ClosedDialog';
import { ConfirmDialog, type Question } from './ConfirmDialog';
import { FeedbackDialog } from './FeedbackDialog';
import { GameInfoDialog, getRoomInfo, setRoomInfo, type GameInfo } from './GameInfoDialog';
import { BlockedMessage, NoticeMessage } from './Messages';
import { MicDialog, type Meter } from './MicDialog';
import { NoticeDialog } from './NoticeDialog';
import { OtherGameDialog, type OtherGame } from './OtherGameDialog';
import { PinDialog, type PinAnswer, type PinQuestion } from './PinDialog';
import { PlayerDialog, type PlayerQuestion } from './PlayerDialog';
import { ProfileDialog, type ProfileQuestion } from './ProfileDialog';
import { QrDialog, type QrLink } from './QrDialog';
import { RoomSwitchDialog } from './RoomSwitchDialog';
import { type GameKind } from '../host/games';
import { type Profile } from '../ProfileForm';
import { isAdmin } from '../../ui/admin';
import { closeAllLayers, closeLayer, openLayer } from '../../ui/layers';

export const dialogs = {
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

  // The saved name and avatar, null when cancelled
  profile: (question: ProfileQuestion) =>
    openLayer<Profile>('profile', (close) => <ProfileDialog {...question} onDone={(saved) => close(saved || null)} />),
  // null when cancelled
  otherGame: (question: OtherGame) =>
    openLayer<GameKind | null>('otherGame', (close) => <OtherGameDialog {...question} onAnswer={close} />),
  // The same for a player on the waiting screen, saved in the room
  player: (question: PlayerQuestion) =>
    openLayer('player', (close) => <PlayerDialog {...question} onClose={() => close(true)} />),
  cancelPlayer: () => closeLayer('player'),
  switchRoom: (room: string) =>
    openLayer('switchRoom', (close) => <RoomSwitchDialog room={room} onClose={() => close(true)} />),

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
