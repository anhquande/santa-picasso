import { hostingRoom } from './room';
import { DEVICE_ID } from './device';
import { net } from './connection';
import { dialogs } from '../dialogs';

/* ---- 📣 Thông báo của chủ phòng (Quan, FEAT-04) ----
   Máy chủ (không phải khán giả) bấm 📣 (dialogs.sendNotice) -> ghi rooms/<room>/notice = {id, text, at}. Mọi máy khác trong phòng
   (bảng vẽ, máy gợi ý, màn chờ, khán giả; không phải bảng vẽ nhúng của máy chủ) hiện tin trên mọi màn hình (dialogs.showNotice), kêu "ting"
   và rung; bấm OK thì ghi notice/seen/<DEVICE_ID> để máy chủ đếm "đã xem". Tin mới ghi đè cả nút nên "seen" tự xoá.
   Chỉ hiện tin trong NT_FRESH và mỗi tin một lần mỗi tab (sessionStorage santa-nt:<room>). */
export const NT_MAX = 200;
const NT_FRESH = 10 * 60 * 1000;
type Notice = { id: string; text: string; at?: number };
let sound: AudioContext | null = null;
let ntRoom = '';
let ntOff: (() => void) | null = null;
let ntCur: Notice | null = null;
export function ntDing() {
  try {
    navigator.vibrate && navigator.vibrate([120, 80, 120]);
  } catch (e) {}
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ac = (sound ??= new C());
    if (ac.state === 'suspended') ac.resume();
    [880, 1320].forEach((f, i) => {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        t0 = ac.currentTime + i * 0.16;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + 0.4);
    });
  } catch (e) {}
}
export function watchNotice(room: string) {
  if (!net || !room || room === ntRoom || room === hostingRoom) return;
  if (ntOff) ntOff();
  ntRoom = room;
  const key = 'santa-nt:' + room;
  ntOff = net.on<Partial<Notice>>(room, 'notice', (v) => {
    if (!v || !v.id || !v.text) {
      ntCur = null;
      dialogs.hideNotice();
      return;
    }
    if (ntCur && ntCur.id === v.id) return;
    let seen = '';
    try {
      seen = sessionStorage.getItem(key) || '';
    } catch (e) {}
    if (v.id === seen || net.now() - (v.at || 0) > NT_FRESH) return;
    const { id } = v;
    ntCur = { id, text: v.text, at: v.at };
    dialogs.showNotice(String(v.text).slice(0, NT_MAX)).then((ok) => {
      if (!ok) return; // chủ phòng đã xoá hoặc gửi tin mới
      ntCur = null;
      try {
        sessionStorage.setItem(key, id);
      } catch (e) {}
      net.set(room, `notice/seen/${DEVICE_ID}`, true).catch(() => {});
    });
    ntDing();
  });
}
