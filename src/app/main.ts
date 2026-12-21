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
async function showResume() {
  const v = readLast();
  if (!v) return;
  let game, teams;
  try {
    [game, teams] = await Promise.all([net.get(v.room, 'game'), net.get(v.room, 'teams')]);
  } catch (e) {
    return;
  }
  if (!game) return forgetHost(v.room); // phòng đã bị xoá
  if (await isClosed(v.room)) return forgetHost(v.room); // 🚪 phòng đã đóng
  if (curScreen() !== 'home') return;
  const paint = () => {
    const T = teamsOf(game),
      n = T.filter((t) => teams && teams[t] && teams[t].online).length;
    $('btnResume').textContent = t_('resumeRoom', { room: v.room });
    $('resumeInfo').textContent =
      game.phase === 'lobby'
        ? t_('resumeLobby', { n, total: T.length })
        : game.phase === 'final'
          ? t_('resumeFinal')
          : t_('resumeRound', { r: game.round || 1, total: game.totalRounds || '' });
  };
  paint();
  window.addEventListener('langchange', paint);
  $('btnResume').onclick = () => {
    $('resumeBox').classList.add('hidden');
    startHost(v.room, true);
  };
  $('resumeBox').classList.remove('hidden');
}

/* ================= 🔒 PIN người dẫn (Quan, FEAT-06) =================
   Tạo phòng: người dẫn đặt PIN 4 số -> rooms/<room>/pin = pinHash(room, pin) (không lưu PIN thật trong phòng).
   Mở ?host=<room> (hoặc nút "Quay lại phòng"): máy đã biết PIN (localStorage santa-host-pins, theo chế độ fb/emu/local)
   hoặc đang đăng nhập trang quản trị thì vào luôn; máy khác phải nhập PIN, sai 5 lần thì chờ 30 giây.
   Không biết PIN: "🎮 Mình chỉ vào chơi" mở ?join=<room>, hoặc Thôi về trang chủ. Người chơi / khán giả (?join=, ?room=, ?watch=) không cần PIN.
   Phòng cũ chưa có PIN thì mở như trước. Chỉ là khoá ở phía trình duyệt (rules của Firebase vẫn cho ghi phòng), đủ để
   người chơi không tự thành người dẫn chỉ bằng link. */
const HOST_PINS = 'santa-host-pins',
  PIN_TRIES = 5,
  PIN_LOCK = 30000;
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
const pinFails = () => {
  try {
    return JSON.parse(sessionStorage.getItem('santa-pin-fail')!) || { n: 0, until: 0 };
  } catch (e) {
    return { n: 0, until: 0 };
  }
};
const setPinFails = (v: any) => {
  try {
    sessionStorage.setItem('santa-pin-fail', JSON.stringify(v));
  } catch (e) {}
};
// mode 'set': trả về PIN mới (null = Thôi). mode 'enter': trả về PIN đúng, 'play' (vào chơi) hoặc null
function pinModal(o: any) {
  return new Promise((res) => {
    const m = $('pinModal'),
      inp = $('pinIn'),
      err = $('pinErr'),
      set = o.mode === 'set';
    $('pinHead').textContent = t_(set ? 'pinSetHead' : 'pinEnterHead');
    $('pinMsg').innerHTML = set ? esc(t_('pinSetMsg')) : t_('pinEnterMsg', { room: esc(o.room) });
    $('pinOk').textContent = t_(set ? 'pinCreate' : 'pinOpen');
    $('pinPlay').classList.toggle('hidden', set);
    inp.type = set ? 'text' : 'password';
    inp.value = '';
    err.textContent = '';
    const done = (v: any) => {
      m.classList.add('hidden');
      inp.oninput = inp.onkeydown = m.onclick = $('pinOk').onclick = $('pinNo').onclick = $('pinPlay').onclick = null;
      res(v);
    };
    const ok = () => {
      const v = inp.value;
      if (!/^\d{4}$/.test(v)) {
        err.textContent = t_('pinBad');
        inp.focus();
        return;
      }
      if (set) return done(v);
      const f = pinFails(),
        wait = f.until - Date.now();
      if (wait > 0) {
        err.textContent = t_('pinWait', { s: Math.ceil(wait / 1000) });
        return;
      }
      if (pinHash(o.room, v) !== o.hash) {
        const n = f.n + 1;
        setPinFails(n >= PIN_TRIES ? { n: 0, until: Date.now() + PIN_LOCK } : { n, until: 0 });
        err.textContent = t_(n >= PIN_TRIES ? 'pinWait' : 'pinWrong', { s: PIN_LOCK / 1000 });
        inp.value = '';
        inp.focus();
        return;
      }
      setPinFails({ n: 0, until: 0 });
      done(v);
    };
    inp.oninput = () => {
      const v = inp.value.replace(/\D/g, '').slice(0, 4);
      if (v !== inp.value) inp.value = v;
      err.textContent = '';
    };
    inp.onkeydown = (e: any) => {
      if (e.key === 'Enter' && !e.isComposing) ok();
      else if (e.key === 'Escape') done(null);
    };
    m.onclick = (e: any) => {
      if (e.target === m) done(null);
    };
    $('pinOk').onclick = ok;
    $('pinNo').onclick = () => done(null);
    $('pinPlay').onclick = () => done('play');
    m.classList.remove('hidden');
    setTimeout(() => inp.focus(), 60);
  });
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
  const v = await pinModal({ mode: 'enter', room, hash: h });
  if (v && v !== 'play') {
    savePin(room, h, v);
    return true;
  }
  if (v === 'play')
    deadLink(room); // vào phòng như người chơi (chọn đội / nhập tên)
  else if (/[?&]host=/.test(location.search)) location.replace(location.pathname);
  else $('resumeBox').classList.remove('hidden');
  return false;
}

/* ================= Điều hướng ================= */
const genCode = () => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
};
/* ================= Trang chủ (Quan): Tạo phòng / Vào phòng bằng mã ================= */
$('btnCreate').onclick = () => {
  navPush('games');
  homeView('games');
};
$('btnGamesBack').onclick = navBack;
const cleanCode = (v: any) =>
  String(v || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
$('inCode').oninput = () => {
  const el = $('inCode'),
    v = cleanCode(el.value);
  if (el.value !== v) el.value = v;
  $('codeErr').textContent = '';
};
async function joinByCode() {
  const code = cleanCode($('inCode').value);
  $('codeErr').textContent = '';
  if (!/^[A-Z0-9]{4,6}$/.test(code)) {
    $('codeErr').textContent = t_(code ? 'codeBad' : 'enterRoom');
    $('inCode').focus();
    return;
  }
  $('btnCodeJoin').disabled = true;
  let g = null;
  try {
    g = await net.get(code, 'game');
  } catch (e) {}
  $('btnCodeJoin').disabled = false;
  if (!g) {
    $('codeErr').textContent = t_('roomNotFound', { room: code });
    $('inCode').select();
    return;
  }
  if (await isClosed(code)) {
    $('codeErr').textContent = t_('roomClosed', { room: code });
    forgetRoom(code);
    $('inCode').select();
    return;
  }
  navPush('chooser', '?join=' + code);
  openChooser(code);
}
$('btnCodeJoin').onclick = joinByCode;
const showRecent = () =>
  paintRecent($('recentBox'), '', (code: any) => {
    $('inCode').value = code;
    joinByCode();
  });
$('inCode').onkeydown = (e: any) => {
  if (e.key === 'Enter' && !e.isComposing) joinByCode();
};
// "Bạn là 🐧 Minh · ✏️ Đổi": tên đã lưu trên máy này, đổi được bất cứ lúc nào
function paintMe() {
  const p = loadProfile(),
    el = $('meLine');
  el.classList.toggle('hidden', !p);
  if (!p) return;
  el.innerHTML = `<span>${esc(t_('meIs', { who: (p.av ? p.av + ' ' : '') + p.name }))}</span> <button type="button" class="linkBtn" id="btnMe">${esc(t_('meEdit'))}</button>`;
  $('btnMe').onclick = openProfile;
}
function openProfile() {
  const p: any = loadProfile() || {},
    m = $('profileModal'),
    close = () => {
      m.classList.add('hidden');
      $('profileBody').innerHTML = '';
    };
  profileUI($('profileBody'), {
    head: t_('profTitle'),
    btn: t_('save'),
    name: p.name,
    av: p.av,
    cancel: close,
    submit: (v: any, a: any) => {
      saveProfile(v, a);
      close();
      paintMe();
    },
  });
  m.classList.remove('hidden');
}
paintMe();
window.addEventListener('langchange', paintMe);

/* ---- Chọn trò chơi: mỗi trò một ô (biểu tượng, tên, mô tả, số người, ❤️ lượt thích, 🎮 lượt chơi) ----
   Thêm trò mới: thêm một dòng vào GAMES (+ chữ playX / descX / whoX trong js/i18n.js) */
const GAMES = [
  {
    p: 'hall',
    ico: '🙈',
    badge: '👏',
    grp: 'hall',
    name: 'playHall',
    desc: 'descHall',
    who: 'whoHall',
    bg: 'linear-gradient(135deg,#ff6b6b,#ffb443)',
  },
  {
    p: 'online',
    ico: '🙈',
    badge: '🌐',
    grp: 'online',
    name: 'playOnline',
    desc: 'descOnline',
    who: 'whoOnline',
    bg: 'linear-gradient(135deg,#4f7cff,#9b6bff)',
  },
  {
    p: 'chain',
    ico: '🔁',
    badge: '✏️',
    grp: 'online',
    name: 'playChain',
    desc: 'descChain',
    who: 'whoChain',
    bg: 'linear-gradient(135deg,#16a36a,#7bd88f)',
  },
  {
    p: 'activity',
    ico: '🃏',
    badge: '🏆',
    grp: 'online',
    name: 'playAct',
    desc: 'descAct',
    who: 'whoAct',
    bg: 'linear-gradient(135deg,#a259ff,#ff6fb5)',
  },
];
const noEmoji = (s: any) => String(s).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
let gStats: any = null,
  gStatsOff: any = null;
const getLiked = () => {
  try {
    return JSON.parse(localStorage.getItem('santa-liked')!) || [];
  } catch (e) {
    return [];
  }
};
const fmtN = (n: any) => Number(n || 0).toLocaleString(I18N.lang);
function renderGames() {
  if (!gStatsOff)
    gStatsOff = net.onStats((v: any) => {
      gStats = v || {};
      if (!$('gamesCard').classList.contains('hidden')) renderGames();
    });
  const liked = getLiked();
  $('gameGrid').innerHTML = GAMES.map((g) => {
    const st: any = (gStats || {})[g.p] || {},
      plays = st.plays || 0,
      likes = st.likes || 0,
      on = liked.includes(g.p);
    return (
      `<div class="gTile" role="button" tabindex="0" data-p="${g.p}" style="--g:${g.bg}">` +
      `<div class="gIco" aria-hidden="true"><span>${g.ico}</span><i>${g.badge}</i></div>` +
      `<div class="gInfo"><div class="gGrp ${g.grp}">${esc(t_(g.grp === 'hall' ? 'grpHall' : 'grpOnline'))}</div><b class="gName">${esc(noEmoji(t_(g.name)))}</b><p class="gDesc">${esc(t_(g.desc))}</p>` +
      `<div class="gMeta"><span class="gWho">${esc(t_(g.who))}</span>` +
      `<span class="gPlays">${gStats === null ? '' : plays ? esc(t_('gPlays', { n: fmtN(plays) })) : esc(t_('gNew'))}</span>` +
      `<button type="button" class="gLike${on ? ' on' : ''}" aria-pressed="${on}" title="${esc(t_('gLike'))}">${on ? '❤️' : '🤍'} <span>${fmtN(likes)}</span></button></div></div></div>`
    );
  }).join('');
}
function countPlay(p: any) {
  net.bumpStat(p, 'plays', 1).catch(() => {});
}
$('gameGrid').onclick = (e: any) => {
  const lk = e.target.closest('.gLike'),
    tile = e.target.closest('.gTile');
  if (!tile) return;
  const p = tile.dataset.p;
  if (lk) {
    // ❤️ thích / bỏ thích (mỗi máy một lần, nhớ trong localStorage)
    const liked = getLiked(),
      on = !liked.includes(p),
      d = on ? 1 : -1;
    try {
      localStorage.setItem('santa-liked', JSON.stringify(on ? [...liked, p] : liked.filter((x: any) => x !== p)));
    } catch (er) {}
    gStats = gStats || {};
    gStats[p] = { ...(gStats[p] || {}), likes: Math.max(0, ((gStats[p] || {}).likes || 0) + d) };
    renderGames();
    net.bumpStat(p, 'likes', d).catch(() => {});
    return;
  }
  pinModal({ mode: 'set' }).then((pin) => {
    if (pin) startHost(genCode(), false, false, p, pin);
  }); // 🔒 đặt PIN trước (FEAT-06), rồi = tạo phòng với trò đó, rồi đến phần thiết lập phòng
};
$('gameGrid').onkeydown = (e: any) => {
  const tile = e.target.classList.contains('gTile') && e.target;
  if (tile && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    tile.click();
  }
};
window.addEventListener('langchange', () => {
  if (!$('gamesCard').classList.contains('hidden')) renderGames();
});

const SWAP = params.get('swap'); // từ QR "Vào lại" trên máy C
const joinWith: any = async (force: any) => {
  const room = $('inRoom').value.trim().toUpperCase(),
    team = (document.querySelector('input[name=team]:checked') as any).value;
  if (!room) return ($('joinErr').textContent = t_('enterRoom'));
  $('teamBusy').classList.add('hidden');
  const guide = (document.querySelector('input[name=role]:checked') || ({} as any)).value === 'guide';
  try {
    if (isSolo(await net.get(room, 'game'))) {
      history.replaceState(history.state, '', `?join=${room}`);
      return openChooser(room);
    }
  } catch (e) {} // Tam sao thất bản: nhập tên
  try {
    $('joinErr').textContent = '';
    await (guide ? startGuide(room, team) : startPlayer(room, team, undefined, force));
  } catch (e) {
    if ((e as any).busy) $('teamBusy').classList.remove('hidden');
    else $('joinErr').textContent = (e as any).message;
  }
};
$('btnJoin').onclick = () => joinWith(SWAP || false);
// Rời trang quản trị / album: dừng tự tải lại, bỏ album đang xem
navLeft = (cur) => {
  if (cur === 'admin') clearInterval(admTimer);
  if (cur === 'album') album = null;
};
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
  navLeft(cur);
  if (st.scr === 'settings' || st.scr === 'help') {
    if (st.scr === 'settings') renderSettings();
    else renderHelp();
    show(st.scr);
  } else if (st.scr === 'admin') {
    if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) openAdmin();
    else location.reload();
  } else if (st.scr === 'join') {
    show('home');
    showJoin();
  } else if (st.scr === 'games') {
    show('home');
    homeView('games');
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
// Mở đúng màn hình theo link (async vì cần chờ roomGone)
(async () => {
  if (params.get('admin')) askAdmin();
  else if (params.get('album'))
    openAlbum(
      params
        .get('album')!
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, ''),
      params.get('s'),
    );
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
    const msg = (m: any) => {
      $('joinErr').textContent = m;
    };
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
          openChooser(room);
          if (!ok) msg(t_('rjUsed'));
        })
        .catch((e) => {
          openChooser(room);
          msg(e.message);
        });
    } else {
      openChooser(room);
      if (replaced === room) msg(t_('rjReplaced'));
    }
  } else if (params.get('watch')) startHost(params.get('watch')!.toUpperCase(), true, true);
  else if (params.get('host')) startHost(params.get('host')!.toUpperCase(), true);
  else if (params.get('room')) {
    $('inRoom').value = params.get('room')!.toUpperCase();
    const t = params.get('team'),
      okT = ALL_TEAMS.includes(t!);
    if (okT) (document.querySelector(`input[name=team][value=${t}]`) as any).checked = true;
    const asGuide = params.get('role') === 'guide';
    if (asGuide) (document.querySelector('input[name=role][value=guide]') as any).checked = true;
    if (okT) {
      // vào bằng QR / link: chỉ chào, không cần sửa mã phòng và đội
      const room = params.get('room')!.toUpperCase();
      let tms: any = null;
      const showWelcome: any = () => {
        $('welcome').innerHTML = t_(asGuide ? 'welcomeGuide' : 'welcome', {
          room: esc(room),
          team: `<span class="t${t}">${esc(teamName(tms, t))}</span>`,
        });
      };
      net
        .get(room, 'teams')
        .then((v: any) => {
          tms = v;
          showWelcome();
        })
        .catch(() => {});
      $('joinCard').classList.add('fromLink');
      $('welcome').classList.remove('hidden');
      showWelcome();
      window.addEventListener('langchange', showWelcome);
    }
    if (okT && (await roomGone(params.get('room')!.toUpperCase())))
      deadLink(params.get('room')!.toUpperCase()); // link đội đã lưu của phòng đã đóng / không còn
    else if (noAuto) {
      /* vừa bấm ⬅ trên bảng vẽ: không tự vào lại phòng */
    } else if (params.get('auto') && okT) $('btnJoin').click();
    else if (okT) {
      // vào bằng QR: tự vào phòng sau 10 giây, có đếm lùi
      let left = 10;
      const box = $('autoJoin');
      box.classList.remove('hidden');
      const tick = () => {
        box.innerHTML = t_('autoJoin', { s: `<b>${left}</b>` });
      };
      tick();
      window.addEventListener('langchange', tick);
      const iv = setInterval(() => {
        if (document.body.dataset.screen && document.body.dataset.screen !== 'home') {
          clearInterval(iv);
          return;
        }
        left--;
        tick();
        if (left <= 0) {
          clearInterval(iv);
          box.classList.add('hidden');
          $('btnJoin').click();
        }
      }, 1000);
      $('btnJoin').addEventListener('click', () => {
        clearInterval(iv);
        box.classList.add('hidden');
      });
    }
  } else if (history.state && history.state.scr === 'join')
    showJoin(); // tải lại / quay lại trang "Vào phòng"
  else if (history.state && history.state.scr === 'games') {
    homeView('games');
    showResume();
    showRecent();
  } else {
    showResume();
    showRecent();
  }
})();
