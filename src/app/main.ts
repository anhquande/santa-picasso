/* ================= Quay lại phòng đã tạo ================= */
// Máy C nhớ phòng cuối cùng mình tạo/mở (theo từng chế độ: Firebase thật, emulator, thử nghiệm)
const LAST_HOST = 'santa-last-host',
  hostKind: any = () => (net.mode === 'local' ? 'local' : net.emu ? 'emu' : 'fb');
const readLast = () => {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_HOST)!);
    return v && v.room && v.k === hostKind() ? v : null;
  } catch (e) {
    return null;
  }
};
function rememberHost(room: any) {
  try {
    localStorage.setItem(LAST_HOST, JSON.stringify({ room, k: hostKind(), t: Date.now() }));
  } catch (e) {}
}
function forgetHost(room: any) {
  const v = readLast();
  if (v && v.room === room)
    try {
      localStorage.removeItem(LAST_HOST);
    } catch (e) {}
}
/* ================= 🔒 PIN người dẫn (Quan, FEAT-06) =================
   Tạo phòng: người dẫn đặt PIN 4 số -> rooms/<room>/pin = pinHash(room, pin) (không lưu PIN thật trong phòng).
   Mở ?host=<room> (hoặc nút "Quay lại phòng"): máy đã biết PIN (localStorage santa-host-pins, theo chế độ fb/emu/local)
   hoặc đang đăng nhập trang quản trị thì vào luôn; máy khác phải nhập PIN, sai 5 lần thì chờ 30 giây.
   Không biết PIN: "🎮 Mình chỉ vào chơi" mở ?join=<room>, hoặc Thôi về trang chủ. Người chơi / khán giả (?join=, ?room=, ?watch=) không cần PIN.
   Phòng cũ chưa có PIN thì mở như trước. Chỉ là khoá ở phía trình duyệt (rules của Firebase vẫn cho ghi phòng), đủ để
   người chơi không tự thành người dẫn chỉ bằng link. */
const HOST_PINS = 'santa-host-pins';
function pinHash(room: any, pin: any) {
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
const readPins = () => {
  try {
    return JSON.parse(localStorage.getItem(HOST_PINS)!) || {};
  } catch (e) {
    return {};
  }
};
const myPin = (room: any) => readPins()[hostKind() + ':' + room] || null;
function savePin(room: any, h: any, pin?: any) {
  try {
    const all = readPins();
    all[hostKind() + ':' + room] = { h, ...(pin ? { p: pin } : {}), t: Date.now() };
    localStorage.setItem(
      HOST_PINS,
      JSON.stringify(
        Object.fromEntries(
          Object.entries(all)
            .sort((a, b) => ((b[1] as any).t || 0) - ((a[1] as any).t || 0))
            .slice(0, 30),
        ),
      ),
    );
  } catch (e) {}
}
// true = được mở màn hình người dẫn của phòng này. false = đã chuyển đi (vào chơi / trang chủ)
async function hostPinOk(room: any) {
  let h,
    bad = false;
  try {
    h = await net.get(room, 'pin');
  } catch (e) {
    bad = true;
  }
  if (bad) {
    alert(t_('roomNotFound', { room }));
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
  const v = await UI.pin({ room, hash: h });
  if (v && v !== 'play') {
    savePin(room, h, v);
    return true;
  }
  if (v === 'play')
    deadLink(room); // vào phòng như người chơi (chọn đội / nhập tên)
  else if (/[?&]host=/.test(location.search)) location.replace(location.pathname);
  return false;
}

/* ================= Điều hướng ================= */
const genCode = () => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
};
const noEmoji = (s: any) => String(s).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
function countPlay(p: any) {
  net.bumpStat(p, 'plays', 1).catch(() => {});
}
// Back / Forward của trình duyệt (và nút ⬅ trong app): hiện lại màn hình của mục lịch sử
window.addEventListener('popstate', (e) => {
  if (navUndo) {
    navUndo = false;
    return;
  }
  const cur = curScreen(),
    st = e.state || {},
    leaving = navLeaving;
  navLeaving = false;
  if (cur.startsWith('host') || cur === 'player' || cur === 'guide') {
    // đang ở phòng chơi: tải lại trang trước cho sạch listener
    if (!leaving && leaveGuard && !leaveGuard()) {
      navUndo = true;
      history.go(1);
      return;
    } // bấm Huỷ: ở lại
    leaveGuard = null;
    location.reload();
    return;
  }
  if (st.scr === 'settings' || st.scr === 'help') {
    show(st.scr);
  } else if (st.scr === 'admin') {
    if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) openAdmin();
    else location.reload();
  } else if (st.scr === 'games') {
    UI.showHome({ name: 'games' });
    show('home');
  } else if (
    !st.scr &&
    !location.search
      .replace(/^\?/, '')
      .split('&')
      .some((kv) => /^(admin|album|watch|host|room|join)=/.test(kv))
  ) {
    hideJoin();
    show('home');
  } else location.reload(); // album, phòng chơi, link có tham số: mở lại như lúc đầu
});
let noAuto = false;
try {
  noAuto = !!sessionStorage.getItem('santa-noauto');
  sessionStorage.removeItem('santa-noauto');
} catch (e) {}
UI.setConnected();
// Mở đúng màn hình theo link (async vì cần chờ roomGone)
(async () => {
  if (params.get('admin')) askAdmin();
  else if (params.get('album')) show('album');
  else if (params.get('join')) {
    const room = params
        .get('join')!
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, ''),
      as = params.get('as'),
      tok = params.get('swap');
    let replaced = null;
    try {
      replaced = sessionStorage.getItem('santa-replaced');
      sessionStorage.removeItem('santa-replaced');
    } catch (e) {}
    if (as && tok) {
      // QR "📱 Vào lại" của một người chơi: nhận lại chỗ cũ rồi vào phòng như lúc tải lại trang
      history.replaceState(
        history.state,
        '',
        location.search.replace(/[?&](as|swap)=[^&]*/g, '').replace(/^&/, '?') || location.pathname,
      );
      claimSlot(room, as, tok)
        .then((ok) => {
          if (ok) noAuto = false;
          UI.showHome({ name: 'room', room, message: ok ? '' : t_('rjUsed') });
        })
        .catch((e) => UI.showHome({ name: 'room', room, message: e.message }));
    } else UI.showHome({ name: 'room', room, message: replaced === room ? t_('rjReplaced') : '' });
  } else if (params.get('watch')) startHost(params.get('watch')!.toUpperCase(), true, true);
  else if (params.get('host')) startHost(params.get('host')!.toUpperCase(), true);
  else if (params.get('room')) {
    const room = params.get('room')!.toUpperCase(),
      t = params.get('team')!,
      okT = ALL_TEAMS.includes(t);
    const link = {
      room,
      ...(okT ? { team: t } : {}),
      guide: params.get('role') === 'guide',
      swap: params.get('swap'), // từ QR "Vào lại" trên máy C
    };
    UI.showHome({ name: 'link', link });
    if (!okT) return;
    if (await roomGone(room))
      deadLink(room); // link đội đã lưu của phòng đã đóng / không còn
    // vào bằng QR / link: tự vào phòng (sau 10 giây, hoặc ngay nếu có &auto=1); vừa bấm ⬅ trên bảng vẽ thì không
    else if (!noAuto) UI.showHome({ name: 'link', link: { ...link, start: params.get('auto') ? 'now' : 'soon' } });
  } else if (history.state && history.state.scr === 'games') UI.showHome({ name: 'games' });
})();
