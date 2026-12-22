import { hostingRoom } from './room';
import { netKind } from './connection';

type Recent = { room: string; k: string; t: number }; // k: the mode of the database, t: when

/* ================= Quay lại phòng đã tạo ================= */
// Máy C nhớ phòng cuối cùng mình tạo/mở (theo từng chế độ: Firebase thật, emulator, thử nghiệm)
const LAST_HOST = 'santa-last-host';
export const readLast = (): Recent | null => {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_HOST)!);
    return v && v.room && v.k === netKind() ? v : null;
  } catch (e) {
    return null;
  }
};
export function rememberHost(room: string) {
  try {
    localStorage.setItem(LAST_HOST, JSON.stringify({ room, k: netKind(), t: Date.now() }));
  } catch (e) {}
}
export function forgetHost(room: string) {
  const v = readLast();
  if (v && v.room === room)
    try {
      localStorage.removeItem(LAST_HOST);
    } catch (e) {}
}

/* ---- Phòng đã vào gần đây (Quan: người chơi không muốn lần nào cũng phải quét QR) ----
   Máy nhớ tối đa RECENT_MAX phòng đã vào (localStorage santa-rooms, tách theo chế độ fb / emu / local như santa-last-host).
   Trang chủ và hộp "Đổi phòng" hiện chúng thành nút bấm một chạm; phòng đã bị xoá thì tự quên. */
const RECENT = 'santa-rooms';
const RECENT_MAX = 6;
export const readRecent = (): Recent[] => {
  try {
    const a = JSON.parse(localStorage.getItem(RECENT)!);
    return Array.isArray(a) ? a.filter((v) => v && v.room && v.k === netKind()) : [];
  } catch (e) {
    return [];
  }
};
function writeRecent(fn: (rooms: Recent[]) => Recent[]) {
  try {
    let all = JSON.parse(localStorage.getItem(RECENT)!);
    if (!Array.isArray(all)) all = [];
    localStorage.setItem(RECENT, JSON.stringify(fn(all.filter((v: Recent) => v && v.room))));
  } catch (e) {}
}
export function rememberRoom(room: string) {
  const k = netKind();
  if (!room || !k || room === hostingRoom) return;
  writeRecent((all) => {
    const mine = [{ room, k, t: Date.now() }]
      .concat(all.filter((v) => v.k === k && v.room !== room))
      .slice(0, RECENT_MAX);
    return mine.concat(all.filter((v) => v.k !== k));
  });
}
export const forgetRoom = (room: string) => {
  const k = netKind();
  writeRecent((all) => all.filter((v) => !(v.k === k && v.room === room)));
};
