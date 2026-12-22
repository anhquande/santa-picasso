import { netKind, net } from './connection';
import { deadLink } from './closed';
import { dialogs } from '../dialogs';
import { I18N } from '../../i18n';
import { ADMIN_HASH } from '../../config';

/* ================= 🔒 PIN người dẫn (Quan, FEAT-06) =================
   Tạo phòng: người dẫn đặt PIN 4 số -> rooms/<room>/pin = pinHash(room, pin) (không lưu PIN thật trong phòng).
   Mở ?host=<room> (hoặc nút "Quay lại phòng"): máy đã biết PIN (localStorage santa-host-pins, theo chế độ fb/emu/local)
   hoặc đang đăng nhập trang quản trị thì vào luôn; máy khác phải nhập PIN, sai 5 lần thì chờ 30 giây.
   Không biết PIN: "🎮 Mình chỉ vào chơi" mở ?join=<room>, hoặc Thôi về trang chủ. Người chơi / khán giả (?join=, ?room=, ?watch=) không cần PIN.
   Phòng cũ chưa có PIN thì mở như trước. Chỉ là khoá ở phía trình duyệt (rules của Firebase vẫn cho ghi phòng), đủ để
   người chơi không tự thành người dẫn chỉ bằng link. */
type SavedPin = { h: string; p?: string; t: number }; // the hash, the PIN if it was typed here, when
const HOST_PINS = 'santa-host-pins';
export function pinHash(room: string, pin: string) {
  // cyrb53: crypto.subtle không có trên http trong mạng LAN
  const str = `santa-pin:${room}:${pin}`;
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'c53:' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const readPins = (): Record<string, SavedPin> => {
  try {
    return JSON.parse(localStorage.getItem(HOST_PINS)!) || {};
  } catch (e) {
    return {};
  }
};
export const myPin = (room: string) => readPins()[netKind() + ':' + room] || null;
export function savePin(room: string, h: string, pin?: string) {
  try {
    const all = readPins();
    all[netKind() + ':' + room] = { h, ...(pin ? { p: pin } : {}), t: Date.now() };
    localStorage.setItem(
      HOST_PINS,
      JSON.stringify(
        Object.fromEntries(
          Object.entries(all)
            .sort((a, b) => (b[1].t || 0) - (a[1].t || 0))
            .slice(0, 30),
        ),
      ),
    );
  } catch (e) {}
}

// true = được mở màn hình người dẫn của phòng này. false = đã chuyển đi (vào chơi / trang chủ)
export async function hostPinOk(room: string) {
  let h,
    bad = false;
  try {
    h = await net.get(room, 'pin');
  } catch (e) {
    bad = true;
  }
  if (bad) {
    alert(I18N.t('roomNotFound', { room }));
    location.replace(location.pathname);
    return false;
  } // không đọc được: không cho qua
  if (typeof h !== 'string' || !h) return true; // phòng tạo trước khi có PIN
  const mine = myPin(room);
  if (mine && mine.h === h) return true;
  if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) {
    savePin(room, h);
    return true;
  } // quản trị viên
  const v = await dialogs.pin({ room, hash: h });
  if (v && v !== 'play') {
    savePin(room, h, v);
    return true;
  }
  if (v === 'play')
    deadLink(room); // vào phòng như người chơi (chọn đội / nhập tên)
  else if (/[?&]host=/.test(location.search)) location.replace(location.pathname);
  return false;
}
