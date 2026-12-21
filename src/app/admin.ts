/* ================= Trang quản trị ================= */
// Mật khẩu chỉ là khoá nhẹ (kiểm tra trong trình duyệt). Đổi mật khẩu: thay bằng SHA-256 của mật khẩu mới
// (ví dụ: echo -n 'matkhaumoi' | shasum -a 256). Mặc định: dvf2026
const ADMIN_HASH = window.ADMIN_HASH || '509fedfcaa30417b48e34025ae1d6f007e4cfd063ce805cbee1d80596f20408a'; // js/config.js
const curScreen = () => document.body.dataset.screen || 'home';
// Phòng rác: trống (không ai online), vẫn ở phòng chờ, không 📌 và chưa có ván nào lưu trong album
const isJunk = (r: any) =>
  !isActive(r) && (r.phase === 'lobby' || r.closed) && !r.keep && !Object.keys(r.hist || {}).length;
const isActive = (r: any) =>
  !!(
    (r.host && r.host.online) ||
    (r.teams && ALL_TEAMS.some((t) => r.teams[t] && r.teams[t].online)) ||
    Object.values(r.players || {}).some((p: any) => p && p.online)
  );
// Lưu phòng theo đăng ký: admin bấm 📌 để giữ phòng (và các ván đã lưu của nó) mãi mãi.
// Phòng không 📌 tự bị xoá KEEP_HOURS giờ sau lần dùng cuối (tạo phòng, máy C mở lại, ván lưu cuối), trừ khi đang có người online.
// Không có máy chủ chạy định kỳ, nên việc dọn chạy khi mở trang quản trị và khi máy C tạo phòng mới.
// Phòng tạo trước khi có tính năng này (LEGACY_BEFORE) được tự đánh dấu 📌 để không mất ảnh của các bữa tiệc cũ.
const KEEP_HOURS = 24,
  LEGACY_BEFORE = Date.UTC(2026, 11, 15, 2);
const lastUse = (r: any) =>
  Math.max(r.created || 0, r.seen || 0, ...Object.values(r.hist || {}).map((v: any) => v.at || 0));
const expiresAt = (r: any) => lastUse(r) + KEEP_HOURS * 3600e3;
async function cleanupRooms(rooms?: any) {
  rooms = rooms || (await net.listRooms());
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
    const [keep, seen]: any = await Promise.all([net.get(r.code, 'keep'), net.get(r.code, 'seen')]);
    if (keep || net.now() < expiresAt({ ...r, seen })) continue;
    await net.removeRoom(r.code);
    gone.push(r.code);
  }
  return gone;
}
async function askAdmin() {
  if (await UI.adminLogin()) openAdmin();
  else if (params.get('admin')) history.replaceState(null, '', location.pathname);
}
$('btnAdmin').onclick = () => {
  if (curScreen() === 'admin') return;
  // đang chơi thì mở trang quản trị ở tab mới để không làm gián đoạn ván chơi
  if (curScreen() !== 'home') {
    window.open(location.href.split('?')[0] + '?admin=1', '_blank');
    return;
  }
  askAdmin();
};
/* ================= Góp ý (beta) ================= */
// Hộp thoại góp ý: src/game/dialogs/FeedbackDialog.tsx; các góp ý hiện trên trang quản trị
const openFb = () => UI.feedback();
$('btnFeedback').onclick = openFb;
document.addEventListener('click', (e) => {
  if ((e.target as any).closest && (e.target as any).closest('.fbOpen')) openFb();
});
document.addEventListener('click', (e) => {
  if ((e.target as any).closest && (e.target as any).closest('.roomOther')) openRoomSw();
});
// Trang quản trị: src/game/screens/AdminScreen.tsx
function openAdmin() {
  const st = history.state && history.state.scr;
  (st === 'admin' || (!st && new URLSearchParams(location.search).get('admin')) ? navSet : navPush)(
    'admin',
    '?admin=1',
  );
  show('admin');
}
