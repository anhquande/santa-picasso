import { forgetHost, forgetRoom } from './recent-rooms';
import { net } from './connection';
import { show } from '../page';
import { setLeaveGuard } from '../navigation';
import { showHome } from '../home/home-store';
import { dialogs } from '../dialogs';
import { I18N } from '../../i18n';

/* ---- Link phòng đã đóng / không còn (Quan: người chơi lưu link vào bookmark, lần sau mở ra thì phòng đã đóng) ----
   Thay cho dòng báo lỗi cụt: báo phòng đã đóng (hoặc không tìm thấy), ô nhập mã phòng mới, các phòng đã vào gần đây,
   📸 album nếu phòng có ván đã lưu, và nút về trang chủ. Dùng cho ?join=, link đội ?room=&team=, ?host= và ?watch=. */
export const roomGone = (room: string) =>
  Promise.all([net.get(room, 'game'), isClosed(room)]).then(
    ([game, closed]) => !game || closed,
    () => false,
  );

// Mở link của phòng đã đóng / không còn từ một màn hình khác (?room=&team=, ?host=, ?watch=): chuyển sang ?join= và hiện màn trên
export function deadLink(room: string) {
  history.replaceState(null, '', location.pathname + '?join=' + room);
  show('home');
  showHome({ name: 'room', room });
}

/* ---- 🚪 Đóng phòng (Quan): máy C ghi rooms/<room>/closed = {at}. Không ai vào được nữa; ai đang ở trong phòng thấy hộp "phòng đã đóng" ----
   roomShut: dừng trọng tài trên máy này (không ghi gì vào phòng đã đóng nữa) */
export let roomShut = false;
let closedWatch = '';
export const isClosed = (room: string) =>
  net.get(room, 'closed').then(
    (v) => !!v,
    () => false,
  );
export async function assertOpen(room: string) {
  if (await isClosed(room)) throw new Error(I18N.t('roomClosed', { room }));
}
export function watchClosed(room: string, host?: boolean) {
  if (!room || closedWatch === room) return;
  closedWatch = room;
  net.on(room, 'closed', async (v) => {
    if (!v || roomShut) return;
    roomShut = true;
    setLeaveGuard(null);
    forgetRoom(room);
    forgetHost(room);
    let arch: string | null = null;
    try {
      arch = await net.get(room, 'game/archive');
    } catch (e) {}
    dialogs.closeAll();
    dialogs.roomClosed({ room, mine: !!host, archive: arch });
  });
}
