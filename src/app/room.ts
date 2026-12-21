/* ---- Nút Back = quay về trang trước (Quan) ----
   Mỗi màn hình mở từ trong app là một mục lịch sử trình duyệt ({scr, d}; d = số bước tính từ trang đầu tiên),
   nên nút ⬅ trong app, nút Back của trình duyệt và vuốt lùi trên iPad/điện thoại đều về đúng trang trước.
   Mở thẳng từ link (không có trang trước trong app) thì Back về trang chủ. */
const navDepth = () => (history.state && history.state.d) || 0;
const navPush = (scr: any, url?: any) =>
  history.pushState({ scr, d: navDepth() + 1 }, '', url == null ? location.href : url);
const navSet = (scr: any, url: any) =>
  history.replaceState({ scr, d: navDepth() }, '', url == null ? location.href : url);
/* Mã phòng luôn hiện trên bảng vẽ / máy gợi ý / màn chờ; bấm vào mở hộp đổi phòng (src/game/dialogs/RoomSwitchDialog.tsx) (Quan) */
let curRoom = '';
function setRoomChip(room: any) {
  curRoom = room;
  rememberRoom(room);
  watchClosed(room);
  watchNotice(room);
  watchBlockedMe(room);
  document.querySelectorAll('.roomChip:not(#wRoom)').forEach((b: any) => {
    b.onclick = openRoomSw;
    b.innerHTML = `🔑 <b>${esc(room)}</b><i class="rcSw">🔁</i>`;
  });
}
/* ---- 🚪 Đóng phòng (Quan): máy C ghi rooms/<room>/closed = {at}. Không ai vào được nữa; ai đang ở trong phòng thấy hộp "phòng đã đóng" ----
   roomShut: dừng trọng tài trên máy này (không ghi gì vào phòng đã đóng nữa) */
let roomShut = false,
  closedWatch = '';
const isClosed: any = (room: any) =>
  net.get(room, 'closed').then(
    (v: any) => !!v,
    () => false,
  );
async function assertOpen(room: any) {
  if (await isClosed(room)) throw new Error(t_('roomClosed', { room }));
}
function watchClosed(room: any, host?: any) {
  if (!room || closedWatch === room) return;
  closedWatch = room;
  net.on(room, 'closed', async (v: any) => {
    if (!v || roomShut) return;
    roomShut = true;
    leaveGuard = null;
    forgetRoom(room);
    forgetHost(room);
    let arch = null;
    try {
      arch = await net.get(room, 'game/archive');
    } catch (e) {}
    UI.closeAll();
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
    UI.roomClosed({ room, mine: !!host, archive: arch });
  });
}
/* ---- 📣 Thông báo của chủ phòng (Quan, FEAT-04) ----
   Máy chủ (không phải khán giả) bấm 📣 (UI.sendNotice) -> ghi rooms/<room>/notice = {id, text, at}. Mọi máy khác trong phòng
   (bảng vẽ, máy gợi ý, màn chờ, khán giả; không phải bảng vẽ nhúng của máy chủ) hiện tin trên mọi màn hình (UI.showNotice), kêu "ting"
   và rung; bấm OK thì ghi notice/seen/<DEVICE_ID> để máy chủ đếm "đã xem". Tin mới ghi đè cả nút nên "seen" tự xoá.
   Chỉ hiện tin trong NT_FRESH và mỗi tin một lần mỗi tab (sessionStorage santa-nt:<room>). */
const NT_MAX = 200,
  NT_FRESH = 10 * 60 * 1000;
let hostingRoom = '',
  ntRoom = '',
  ntOff: any = null,
  ntCur: any = null;
function ntDing() {
  try {
    navigator.vibrate && navigator.vibrate([120, 80, 120]);
  } catch (e) {}
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ac = ((ntDing as any).ac = (ntDing as any).ac || new C());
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
function watchNotice(room: any) {
  if (!net || !room || room === ntRoom || room === hostingRoom) return;
  if (ntOff) ntOff();
  ntRoom = room;
  const key = 'santa-nt:' + room;
  ntOff = net.on(room, 'notice', (v: any) => {
    if (!v || !v.id || !v.text) {
      ntCur = null;
      UI.hideNotice();
      return;
    }
    if (ntCur && ntCur.id === v.id) return;
    let seen = '';
    try {
      seen = sessionStorage.getItem(key) || '';
    } catch (e) {}
    if (v.id === seen || net.now() - (v.at || 0) > NT_FRESH) return;
    ntCur = v;
    UI.showNotice(String(v.text).slice(0, NT_MAX)).then((ok) => {
      if (!ok) return; // chủ phòng đã xoá hoặc gửi tin mới
      ntCur = null;
      try {
        sessionStorage.setItem(key, v.id);
      } catch (e) {}
      net.set(room, `notice/seen/${DEVICE_ID}`, true).catch(() => {});
    });
    ntDing();
  });
}
/* ---- 🚫 Chặn / bỏ chặn người chơi (Quan, FEAT-07) ----
   Chỉ máy chủ phòng (máy C, không phải khán giả) ghi rooms/<room>/blocked/<id> = {at, name}; bỏ chặn = xoá. Nằm ngoài game nên giữ qua
   tải lại trang, mất mạng / vào lại và "Chơi lại". Người bị chặn vẫn ở trong phòng và xem như khán giả; điểm và lịch sử giữ nguyên.
   Trọng tài bỏ qua họ (không vẽ / tả, không đoán, không ghi điểm). Bỏ chặn: chơi lại từ lượt / bước sau (turn.out / game.out = ai đang bị chặn
   lúc lượt / bước bắt đầu). BLK = bản sao trên máy này; watchBlocked(room, cb) báo mọi thay đổi (cb(mới, cũ)). */
let BLK: any = {},
  blkRoom = '',
  blkOff: any = null;
const blkCbs = new Set<any>(),
  isBlk = (id: any) => !!(id && BLK[id]);
function watchBlocked(room: any, cb: any) {
  if (cb) blkCbs.add(cb);
  if (blkRoom === room) {
    if (cb) cb(BLK, BLK);
    return () => blkCbs.delete(cb);
  }
  if (blkOff) blkOff();
  blkRoom = room;
  BLK = {};
  blkOff = net.on(room, 'blocked', (v: any) => {
    const old = BLK;
    BLK = v || {};
    blkCbs.forEach((f) => {
      try {
        f(BLK, old);
      } catch (e) {
        console.warn('blocked', e);
      }
    });
  });
  return () => blkCbs.delete(cb);
}
// Máy người chơi: báo "bạn đã thành khán giả" / "bạn được chơi lại" (mỗi lần đổi một lần; tải lại trang khi vẫn bị chặn thì nhắc lại một lần)
let blkMeRoom = '';
function watchBlockedMe(room: any) {
  if (!room || blkMeRoom === room || room === hostingRoom) return;
  blkMeRoom = room;
  const key = 'santa-blk:' + room,
    get = () => {
      try {
        return sessionStorage.getItem(key) || '';
      } catch (e) {
        return '';
      }
    };
  const put = (v: any) => {
    try {
      v ? sessionStorage.setItem(key, v) : sessionStorage.removeItem(key);
    } catch (e) {}
  };
  const pop = (on: any) => {
    UI.showBlocked(!!on);
    ntDing();
  };
  watchBlocked(room, () => {
    const me = DEVICE_ID,
      b = BLK[me],
      seen = get();
    $('blkBadge').classList.toggle('hidden', !b);
    if (b) {
      const at = String(b.at || 1);
      if (seen !== at) {
        put(at);
        pop(true);
      }
    } else if (seen) {
      put('');
      pop(false);
    }
  });
}
const openRoomSw = () => curRoom && UI.switchRoom(curRoom);
/* ---- Phòng đã vào gần đây (Quan: người chơi không muốn lần nào cũng phải quét QR) ----
   Máy nhớ tối đa RECENT_MAX phòng đã vào (localStorage santa-rooms, tách theo chế độ fb / emu / local như santa-last-host).
   Trang chủ và hộp "Đổi phòng" hiện chúng thành nút bấm một chạm; phòng đã bị xoá thì tự quên. */
const RECENT = 'santa-rooms',
  RECENT_MAX = 6,
  netKind: any = () => (!net ? '' : net.mode === 'local' ? 'local' : net.emu ? 'emu' : 'fb');
const readRecent = () => {
  try {
    const a = JSON.parse(localStorage.getItem(RECENT)!);
    return Array.isArray(a) ? a.filter((v) => v && v.room && v.k === netKind()) : [];
  } catch (e) {
    return [];
  }
};
function writeRecent(fn: any) {
  try {
    let all = JSON.parse(localStorage.getItem(RECENT)!);
    if (!Array.isArray(all)) all = [];
    localStorage.setItem(RECENT, JSON.stringify(fn(all.filter((v: any) => v && v.room))));
  } catch (e) {}
}
function rememberRoom(room: any) {
  const k = netKind();
  if (!room || !k || document.body.classList.contains('actHost')) return;
  writeRecent((all: any) => {
    const mine = [{ room, k, t: Date.now() }]
      .concat(all.filter((v: any) => v.k === k && v.room !== room))
      .slice(0, RECENT_MAX);
    return mine.concat(all.filter((v: any) => v.k !== k));
  });
}
const forgetRoom = (room: any) => {
  const k = netKind();
  writeRecent((all: any) => all.filter((v: any) => !(v.k === k && v.room === room)));
};
let leaveGuard: any = null,
  navLeaving = false,
  navUndo = false; // leaveGuard(): máy C / bảng vẽ hỏi trước khi rời ván đang chơi
const hideJoin = () => UI.showHome({ name: 'main' });
function navBack() {
  if (navDepth() > 0) {
    navLeaving = true;
    history.back();
    return;
  } // popstate bên dưới vẽ lại trang trước
  const cur = document.body.dataset.screen || 'home';
  if (cur.startsWith('host') || cur === 'player' || cur === 'guide') {
    location.href = location.pathname;
    return;
  }
  if (cur === 'home') return hideJoin();
  history.replaceState(null, '', location.pathname);
  hideJoin();
  show('home');
}
