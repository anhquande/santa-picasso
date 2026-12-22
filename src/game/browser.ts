import { type Clip } from './album/saved-games';
import { type Maybe } from './maybe';
import { net } from './session/connection';
export const fmt = (ms = 0) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
export const isMobile = () =>
  /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
export const params = new URLSearchParams(location.search);

// Kênh quảng bá (?ref=tiktok, ?ref=final ...): nhớ trong phiên, ghi vào rooms/<room>/ref khi tạo phòng để biết người tổ chức đến từ đâu
export const REF = (() => {
  try {
    const r = (params.get('ref') || '').replace(/[^\w-]/g, '').slice(0, 24);
    if (r) sessionStorage.setItem('santaRef', r);
    return r || sessionStorage.getItem('santaRef') || '';
  } catch (e) {
    return '';
  }
})();

// Trang chính thức: dấu trên poster/PDF và nút "Tổ chức ván của bạn" cho người chơi
export const SITE = 'santa-picasso.web.app';
export const SITE_URL = 'https://' + SITE + '/';

// 0,05 giây im lặng (WAV 8 kHz): dùng để "mở khoá" loa trên iPad ở lần chạm đầu tiên
export const SILENT_WAV = (() => {
  const n = 400,
    b = new Uint8Array(44 + n),
    v = new DataView(b.buffer),
    w = (o: number, s: string) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  w(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, 'data');
  v.setUint32(40, n, true);
  b.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
})();
export const imgSrc = (u: unknown) =>
  typeof u === 'string' && /^data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+$/.test(u) ? u : '';

/* ================= Điều hướng ================= */
export const genCode = () => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
};
export const noEmoji = (s: string) => s.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
export function countPlay(p: string) {
  net.bumpStat(p, 'plays', 1).catch(() => {});
}

// Sao chép chữ: clipboard API (HTTPS / localhost), nếu không được thì dùng ô chữ ẩn (trang http trong mạng LAN)
export async function copyText(txt: string) {
  try {
    await navigator.clipboard.writeText(txt);
    return true;
  } catch (e) {}
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (e) {}
  ta.remove();
  return ok;
}

// Giữ màn hình sáng; trình duyệt tự nhả khoá khi tab ẩn đi, nên xin lại khi tab hiện lại
let wakeWant = false;
export async function wakeLock() {
  wakeWant = true;
  try {
    await navigator.wakeLock.request('screen');
  } catch (e) {}
}

/* Nhạc nền (Quan, làm sau): chỗ để tắt nhạc khi cần nghe tiếng nói. bgmMute(lý do, bật/tắt) giữ danh sách lý do;
   nhạc nền sau này chỉ cần nghe sự kiện 'santa-bgm' (detail.mute) hoặc hỏi window.santaBgmMuted() trước khi phát. */
const BGM_WHY = new Set();
export function bgmMute(why: string, on: boolean) {
  const was = BGM_WHY.size > 0;
  on ? BGM_WHY.add(why) : BGM_WHY.delete(why);
  const now = BGM_WHY.size > 0;
  if (now !== was) window.dispatchEvent(new CustomEvent('santa-bgm', { detail: { mute: now, why: [...BGM_WHY] } }));
}
export const avList = (v: Maybe<Record<string, Maybe<Clip>>>) =>
  Object.values(v || {})
    .flatMap((m) => (m?.voice ? [m] : []))
    .sort((a, b) => (a.at || 0) - (b.at || 0))
    .map((m): Clip => ({ voice: m.voice, ...(m.dur ? { dur: m.dur } : {}), ...(m.at ? { at: m.at } : {}) }));
export const micOk = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
document.addEventListener('visibilitychange', () => {
  if (wakeWant && document.visibilityState === 'visible') wakeLock();
});
