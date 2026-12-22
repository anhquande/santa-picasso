import { type ListedRoom } from '../net';
import { net } from './session/connection';
import { ALL_TEAMS } from './rules/teams';
import { show } from './page';
import { navPush, navSet } from './navigation';
import { dialogs } from './dialogs';
import { params } from './browser';

// Phòng rác: trống (không ai online), vẫn ở phòng chờ, không 📌 và chưa có ván nào lưu trong album
export const isJunk = (r: ListedRoom) =>
  !isActive(r) && (r.phase === 'lobby' || r.closed) && !r.keep && !Object.keys(r.hist || {}).length;
export const isActive = (r: ListedRoom) =>
  !!(
    (r.host && r.host.online) ||
    ALL_TEAMS.some((t) => r.teams?.[t]?.online) ||
    Object.values(r.players || {}).some((p) => p?.online)
  );

// Lưu phòng theo đăng ký: admin bấm 📌 để giữ phòng (và các ván đã lưu của nó) mãi mãi.
// Phòng không 📌 tự bị xoá KEEP_HOURS giờ sau lần dùng cuối (tạo phòng, máy C mở lại, ván lưu cuối), trừ khi đang có người online.
// Không có máy chủ chạy định kỳ, nên việc dọn chạy khi mở trang quản trị và khi máy C tạo phòng mới.
// Phòng tạo trước khi có tính năng này (LEGACY_BEFORE) được tự đánh dấu 📌 để không mất ảnh của các bữa tiệc cũ.
export const KEEP_HOURS = 24;
const LEGACY_BEFORE = Date.UTC(2026, 11, 15, 2);
const lastUse = (r: ListedRoom) =>
  Math.max(r.created || 0, r.seen || 0, ...Object.values(r.hist || {}).map((v) => v.at || 0));
export const expiresAt = (r: ListedRoom) => lastUse(r) + KEEP_HOURS * 3600e3;
export async function cleanupRooms(listed?: ListedRoom[]) {
  const rooms = listed || (await net.listRooms());
  const gone = [];
  for (const r of rooms) {
    if (r.keep || isActive(r)) continue;
    if (lastUse(r) < LEGACY_BEFORE) {
      await net.set(r.code, 'keep', true);
      r.keep = true;
      continue;
    }
    if (net.now() < expiresAt(r)) continue;
    // đọc lại ngay trước khi xoá (admin vừa 📌 ở máy khác, hoặc lần đọc danh sách bị lỗi)
    const [keep, seen] = await Promise.all([net.get<boolean>(r.code, 'keep'), net.get<number>(r.code, 'seen')]);
    if (keep || net.now() < expiresAt({ ...r, seen })) continue;
    await net.removeRoom(r.code);
    gone.push(r.code);
  }
  return gone;
}
export async function askAdmin() {
  if (await dialogs.adminLogin()) openAdmin();
  else if (params.get('admin')) history.replaceState(null, '', location.pathname);
}

// Trang quản trị: src/game/screens/AdminScreen.tsx
export function openAdmin() {
  const st = history.state && history.state.scr;
  (st === 'admin' || (!st && new URLSearchParams(location.search).get('admin')) ? navSet : navPush)(
    'admin',
    '?admin=1',
  );
  show('admin');
}
