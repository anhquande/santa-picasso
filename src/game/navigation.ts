import { isAdmin } from '../ui/admin';
import { openAdmin } from './admin';
import { getScreen, show } from './page';
import { showHome } from './home/home-store';

/* ---- Nút Back = quay về trang trước (Quan) ----
   Mỗi màn hình mở từ trong app là một mục lịch sử trình duyệt ({scr, d}; d = số bước tính từ trang đầu tiên),
   nên nút ⬅ trong app, nút Back của trình duyệt và vuốt lùi trên iPad/điện thoại đều về đúng trang trước.
   Mở thẳng từ link (không có trang trước trong app) thì Back về trang chủ. */
const navDepth = () => (history.state && history.state.d) || 0;
export const navPush = (scr: string, url?: string) =>
  history.pushState({ scr, d: navDepth() + 1 }, '', url == null ? location.href : url);
export const navSet = (scr: string, url?: string) =>
  history.replaceState({ scr, d: navDepth() }, '', url == null ? location.href : url);
export let leaveGuard: (() => boolean) | null = null;
let navLeaving = false;
let navUndo = false;

// leaveGuard(): máy C / bảng vẽ hỏi trước khi rời ván đang chơi
const hideJoin = () => showHome({ name: 'main' });
export function navBack() {
  if (navDepth() > 0) {
    navLeaving = true;
    history.back();
    return;
  } // popstate bên dưới vẽ lại trang trước
  const cur = getScreen();
  // phòng chơi, hoặc link vào phòng: tải lại trang chủ cho sạch listener và địa chỉ
  if (cur.startsWith('host') || ['player', 'guide', 'wait', 'home'].includes(cur)) {
    location.href = location.pathname;
    return;
  }
  history.replaceState(null, '', location.pathname);
  hideJoin();
  show('home');
}
export const setLeaveGuard = (value: typeof leaveGuard) => {
  leaveGuard = value;
};

// Back / Forward của trình duyệt (và nút ⬅ trong app): hiện lại màn hình của mục lịch sử
export function watchHistory() {
  window.addEventListener('popstate', (event) => {
    if (navUndo) {
      navUndo = false;
      return;
    }
    const screen = getScreen();
    const target: string | undefined = event.state?.scr;
    const leaving = navLeaving;
    navLeaving = false;
    if (screen.startsWith('host') || screen === 'player' || screen === 'guide') {
      // đang ở phòng chơi: tải lại trang trước cho sạch listener
      if (!leaving && leaveGuard && !leaveGuard()) {
        navUndo = true;
        history.go(1); // bấm Huỷ: ở lại
        return;
      }
      leaveGuard = null;
      location.reload();
    } else if (target === 'settings' || target === 'help') {
      show(target);
    } else if (target === 'admin') {
      if (isAdmin()) openAdmin();
      else location.reload();
    } else if (target === 'games') {
      showHome({ name: 'games' });
      show('home');
    } else if (!target && !/[?&](admin|album|watch|host|room|join)=/.test(location.search)) {
      hideJoin();
      show('home');
    } else location.reload(); // album, phòng chơi, link có tham số: mở lại như lúc đầu
  });
}
