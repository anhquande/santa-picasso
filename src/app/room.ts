/* ---- Nút Back = quay về trang trước (Quan) ----
   Mỗi màn hình mở từ trong app là một mục lịch sử trình duyệt ({scr, d}; d = số bước tính từ trang đầu tiên),
   nên nút ⬅ trong app, nút Back của trình duyệt và vuốt lùi trên iPad/điện thoại đều về đúng trang trước.
   Mở thẳng từ link (không có trang trước trong app) thì Back về trang chủ. */
const navDepth = () => (history.state && history.state.d) || 0;
const navPush = (scr: any, url?: any) =>
  history.pushState({ scr, d: navDepth() + 1 }, '', url == null ? location.href : url);
const navSet = (scr: any, url: any) =>
  history.replaceState({ scr, d: navDepth() }, '', url == null ? location.href : url);
/* Mã phòng luôn hiện trên bảng vẽ / máy gợi ý / màn chờ; bấm vào mở #roomModal để nhập mã phòng khác (Quan) */
let curRoom = '';
function setRoomChip(room: any) {
  curRoom = room;
  rememberRoom(room);
  watchClosed(room);
  watchNotice(room);
  watchBlockedMe(room);
  document.querySelectorAll('.roomChip').forEach((b: any) => {
    b.onclick = openRoomSw;
    if (b.id !== 'wRoom') b.innerHTML = `🔑 <b>${esc(room)}</b><i class="rcSw">🔁</i>`;
  });
}
/* ---- 🚪 Đóng phòng (Quan): máy C ghi rooms/<room>/closed = {at}. Không ai vào được nữa; ai đang ở trong phòng thấy #closedModal ----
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
    const paint = () => {
      $('closedMsg').textContent = t_(host ? 'closedMine' : 'closedMsg', { room });
    };
    paint();
    window.addEventListener('langchange', paint);
    $('closedAlbum').classList.toggle('hidden', !arch);
    $('closedAlbum').onclick = () =>
      location.assign(location.pathname + `?album=${room}&s=${encodeURIComponent(arch)}`);
    // 📊 Xem kết quả: mở link phòng (?join=) -> màn "phòng đã đóng" có bảng kết quả chỉ xem
    $('closedRes').onclick = () => {
      try {
        sessionStorage.setItem('santa-noauto', '1');
      } catch (e) {}
      location.assign(location.pathname + '?join=' + room);
    };
    $('closedHome').onclick = () => {
      try {
        sessionStorage.setItem('santa-noauto', '1');
      } catch (e) {}
      location.assign(location.pathname);
    };
    document.querySelectorAll('.modal').forEach((m) => {
      if (m.id !== 'closedModal') m.classList.add('hidden');
    });
    $('closedModal').classList.remove('hidden');
  });
}
/* ---- 📣 Thông báo của chủ phòng (Quan, FEAT-04) ----
   Máy chủ (không phải khán giả) bấm 📣 -> #ntModal -> ghi rooms/<room>/notice = {id, text, at}. Mọi máy khác trong phòng
   (bảng vẽ, máy gợi ý, màn chờ, khán giả; không phải bảng vẽ nhúng của máy chủ) hiện #ntShow trên mọi màn hình, kêu "ting"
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
  $('ntOk').onclick = () => {
    $('ntShow').classList.add('hidden');
    if (ntCur) {
      try {
        sessionStorage.setItem(key, ntCur.id);
      } catch (e) {}
      net.set(room, `notice/seen/${DEVICE_ID}`, true).catch(() => {});
      ntCur = null;
    }
  };
  ntOff = net.on(room, 'notice', (v: any) => {
    if (!v || !v.id || !v.text) {
      ntCur = null;
      $('ntShow').classList.add('hidden');
      return;
    }
    if (ntCur && ntCur.id === v.id) return;
    let seen = '';
    try {
      seen = sessionStorage.getItem(key) || '';
    } catch (e) {}
    if (v.id === seen || net.now() - (v.at || 0) > NT_FRESH) return;
    ntCur = v;
    $('ntMsg').textContent = String(v.text).slice(0, NT_MAX);
    $('ntShow').classList.remove('hidden');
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
    $('blkTitle').textContent = t_(on ? 'blkTitle' : 'unblkTitle');
    $('blkMsg').textContent = t_(on ? 'blkMsg' : 'unblkMsg');
    $('blkShow').classList.toggle('on', !!on);
    $('blkShow').classList.remove('hidden');
    ntDing();
  };
  $('blkOk').onclick = () => $('blkShow').classList.add('hidden');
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
function openRoomSw() {
  if (!curRoom) return;
  $('rmNow').innerHTML = t_('roomSwNow', { room: esc(curRoom) });
  $('rmErr').textContent = '';
  $('rmCode').value = '';
  $('roomModal').classList.remove('hidden');
  paintRecent($('rmRecent'), curRoom, (code: any) => {
    $('rmCode').value = code;
    roomSwGo();
  });
  if (!isMobile() || !readRecent().some((v) => v.room !== curRoom)) setTimeout(() => $('rmCode').focus(), 60);
}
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
// Vẽ danh sách vào box: nút "🔑 ABCD · tên trò · đang chờ/đang chơi/đã xong" + ✖ quên. skip = phòng đang ở (không hiện)
async function paintRecent(box: any, skip: any, go: any) {
  const list = readRecent().filter((v) => v.room !== skip),
    tok = (box._tok = (box._tok || 0) + 1);
  if (!list.length) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const info: any = await Promise.all(
    list.map((v) =>
      Promise.all([net.get(v.room, 'game'), net.get(v.room, 'closed')]).then(
        ([g, c]) => (c ? null : g),
        () => undefined,
      ),
    ),
  ); // phòng đã xoá / đã đóng: quên
  if (box._tok !== tok) return;
  const rows = list
    .map((v, i) => ({ room: v.room, g: info[i] }))
    .filter((r) => {
      if (r.g === null) forgetRoom(r.room);
      return r.g;
    });
  box.classList.toggle('hidden', !rows.length);
  const paint = () => {
    if (box._tok !== tok) return window.removeEventListener('langchange', paint);
    box.innerHTML =
      `<div class="rcHead">${esc(t_('recentHead'))}</div><div class="rcList">` +
      rows
        .map(({ room, g }) => {
          const gi = GAME_INFO[g.play === 'online' || g.play === 'chain' || g.play === 'activity' ? g.play : 'hall'];
          const st = g.phase === 'lobby' ? 'recentLobby' : g.phase === 'final' ? 'recentEnd' : 'recentPlaying';
          return (
            `<div class="rcItem"><button type="button" class="rcGo" data-room="${esc(room)}"><b>🔑 ${esc(room)}</b><span>${esc(t_(gi[0]))}</span><small class="rcSt ${st}">${esc(t_(st))}</small></button>` +
            `<button type="button" class="rcDel" data-del="${esc(room)}" title="${esc(t_('recentForget'))}" aria-label="${esc(t_('recentForget'))}">✖</button></div>`
          );
        })
        .join('') +
      '</div>';
  };
  paint();
  window.addEventListener('langchange', paint);
  box.onclick = (e: any) => {
    const d = e.target.closest('.rcDel'),
      b = e.target.closest('.rcGo');
    if (d) {
      forgetRoom(d.dataset.del);
      const it = d.closest('.rcItem');
      it && it.remove();
      if (!box.querySelector('.rcItem')) box.classList.add('hidden');
    } else if (b) go(b.dataset.room);
  };
}
async function roomSwGo() {
  const code = String($('rmCode').value || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6),
    err = $('rmErr');
  err.textContent = '';
  if (!/^[A-Z0-9]{4,6}$/.test(code)) {
    err.textContent = t_(code ? 'codeBad' : 'enterRoom');
    $('rmCode').focus();
    return;
  }
  if (code === curRoom) {
    err.textContent = t_('roomSwSame');
    return;
  }
  $('rmGo').disabled = true;
  let g = null;
  try {
    g = await net.get(code, 'game');
  } catch (e) {}
  $('rmGo').disabled = false;
  if (!g) {
    err.textContent = t_('roomNotFound', { room: code });
    $('rmCode').select();
    return;
  }
  if (await isClosed(code)) {
    err.textContent = t_('roomClosed', { room: code });
    forgetRoom(code);
    $('rmCode').select();
    return;
  }
  $('roomModal').classList.add('hidden');
  if (leaveGuard && !leaveGuard()) return; // đang chơi: hỏi trước như nút ⬅
  leaveGuard = null;
  try {
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  location.assign(location.pathname + '?join=' + code); // tải lại trang cho sạch listener của phòng cũ
}
$('rmGo').onclick = roomSwGo;
$('rmNo').onclick = () => $('roomModal').classList.add('hidden');
$('roomModal').onclick = (e: any) => {
  if (e.target === $('roomModal')) $('roomModal').classList.add('hidden');
};
$('rmCode').oninput = () => {
  const el = $('rmCode'),
    v = el.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  if (el.value !== v) el.value = v;
  $('rmErr').textContent = '';
};
$('rmCode').onkeydown = (e: any) => {
  if (e.key === 'Enter' && !e.isComposing) roomSwGo();
  else if (e.key === 'Escape') $('roomModal').classList.add('hidden');
};
let leaveGuard: any = null,
  navLeaving = false,
  navUndo = false; // leaveGuard(): máy C / bảng vẽ hỏi trước khi rời ván đang chơi
// Trang chủ có 3 khung: main (Tạo phòng / nhập mã), games (chọn trò chơi), join (vào phòng: tên, đội)
let closeChooser = () => {}; // dừng màn hình "vào phòng" đang mở (gán trong openChooser)
function homeView(v: any) {
  $('hostCard').classList.toggle('hidden', v !== 'main');
  $('gamesCard').classList.toggle('hidden', v !== 'games');
  $('joinCard').classList.toggle('hidden', v !== 'join');
  $('home').classList.toggle('joining', v === 'join');
  $('home').classList.toggle('picking', v === 'games');
  if (v !== 'join') {
    $('joinErr').textContent = '';
    closeChooser();
  }
  if (v === 'games') renderGames();
}
const showJoin = () => homeView('join');
const hideJoin: any = () => {
  homeView('main');
  if (net) showRecent();
};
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
  navLeft(cur);
  if (cur === 'home') return hideJoin();
  history.replaceState(null, '', location.pathname);
  hideJoin();
  show('home');
}
let navLeft: (cur?: any) => void = () => {}; // dọn dẹp khi rời trang quản trị / album (gán ở dưới)
$('btnBackHome').onclick = navBack;
if (params.get('room')) showJoin();
