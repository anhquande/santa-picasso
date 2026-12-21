/* ================= Tam sao thất bản (game.play = 'chain') =================
   Không chia đội: ≥ 3 người chơi, mỗi người một máy (players/<máy> = {name, at, online}).
   Lúc bắt đầu, máy C chốt vòng tròn game.ring = [máy...] (thứ tự vào phòng) và game.names.
   Có N câu chuyện (N = số người), mỗi câu chuyện N bước: bước chẵn = tả (chữ / giọng nói), bước lẻ = vẽ.
   Ở bước s, người thứ j làm câu chuyện i = (j - s) mod N, nên A gửi cho B, B gửi cho C, C gửi cho A.
   Dữ liệu: chain/s<i>/e<s> = {by, done, img} (vẽ) hoặc {by, done, msgs: {k: {text} | {voice, dur}, at}} (tả).
   Hết giờ (game.up) thì mọi máy tự gửi phần đang làm; máy C chuyển bước khi đủ bài hoặc sau 12 giây chờ.
   Xong bước cuối thì game.phase = 'final': mỗi máy tự trình diễn các câu chuyện dạng chat, độc lập (storyPlayer). */
const isChain = (g: any) => !!g && g.play === 'chain';
const isAct = (g: any) => !!g && g.play === 'activity';
const isSolo = (g: any) => isChain(g) || isAct(g); // không chia đội: mỗi người một máy, vào phòng bằng tên
const ACT_MIN = 2;
const CH_MIN = 3;
const chainN = (g: any) => ((g && g.ring) || []).length;
const chStory = (g: any, j: any, s: any) => {
  const N = chainN(g);
  return (((j - s) % N) + N) % N;
}; // câu chuyện người j làm ở bước s
const chWho = (g: any, i: any, s: any) => g.ring[(i + s) % chainN(g)]; // người làm bước s của câu chuyện i
const chKind = (s: any) => (s % 2 ? 'draw' : 'desc');
const entMsgs = (e: any) =>
  Object.entries((e && e.msgs) || {})
    .map(([k, m]) => ({ k, ...(m as any) }))
    .sort((a, b) => (a.at || 0) - (b.at || 0));
const entHas = (e: any) => !!e && (!!e.img || entMsgs(e).length > 0);
// Đầu vào của bước s: bài của bước trước; nếu người đó không gửi gì thì lấy bài gần nhất có nội dung
const chInput = (story: any, s: any) => {
  for (let k = s - 1; k >= 0; k--) {
    const e = story && story['e' + k];
    if (entHas(e)) return { k, e };
  }
  return null;
};
const CH_COLORS = [
  '#2f80ff',
  '#ff7a1a',
  '#16a34a',
  '#a855f7',
  '#e53935',
  '#0891b2',
  '#db2777',
  '#ca8a04',
  '#4f46e5',
  '#059669',
];
const chColor = (g: any, pid: any) => CH_COLORS[Math.max(0, ((g && g.ring) || []).indexOf(pid)) % CH_COLORS.length];
const chName = (g: any, pid: any) => (g && g.names && g.names[pid]) || '?';
// Avatar người chơi (Tam sao thất bản / Activity, Quan): chọn lúc vào phòng; ván cũ không có avatar thì dùng chữ cái đầu của tên
const AVATARS = [
  '🎅',
  '🤶',
  '🧝',
  '⛄',
  '🦌',
  '🐧',
  '🐻',
  '🐼',
  '🐨',
  '🐱',
  '🐶',
  '🦊',
  '🐰',
  '🐯',
  '🦁',
  '🐸',
  '🐵',
  '🦄',
  '🐲',
  '🦉',
  '🐙',
  '🦖',
  '🐝',
  '👻',
];
const chAv = (g: any, pid: any) => (g && g.avs && g.avs[pid]) || [...chName(g, pid)][0] || '?';
// Chủ phòng cũng chơi (Activity): sau tên có "(chủ phòng)" để mọi người biết (Quan). Chỉ để hiển thị, tên file vẫn dùng chName.
const hostTagT = (g: any, pid: any) => (g && g.host && g.host === pid ? ` (${t_('hostTag')})` : '');
const hostTagH = (g: any, pid: any) =>
  g && g.host && g.host === pid ? ` <small class="hostTag">(${esc(t_('hostTag'))})</small>` : '';
const chAvName = (g: any, pid: any) =>
  (g && g.avs && g.avs[pid] ? g.avs[pid] + ' ' : '') + chName(g, pid) + hostTagT(g, pid);
const avTaken = (players: any, av: any, me: any) =>
  Object.entries(players || {}).some(([id, p]) => id !== me && p && (p as any).name && (p as any).av === av);
const avsOf = (ring: any, players: any) =>
  Object.fromEntries(
    ring.filter((id: any) => players[id] && AVATARS.includes(players[id].av)).map((id: any) => [id, players[id].av]),
  );
// Tên người chơi không được trùng (Quan): so sánh không phân biệt hoa/thường và khoảng trắng thừa, giữ dấu (Lan ≠ Lân)
const nameKey = (s: any) =>
  String(s || '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();
const nameTaken = (players: any, name: any, me: any) =>
  Object.entries(players || {}).some(([id, p]) => id !== me && p && nameKey((p as any).name) === nameKey(name));
const nameTakenMsg = (players: any, name: any, me: any, noAsk?: any) => {
  const base = String(name).trim().slice(0, 17);
  let n = 2;
  while (nameTaken(players, `${base} ${n}`, me)) n++;
  const holder: any = Object.values(players || {}).find((p: any) => p && nameKey(p.name) === nameKey(name));
  return (
    t_('chNameTaken', { name: String(name).trim(), alt: `${base} ${n}` }) +
    (holder && !holder.online && !noAsk ? ' ' + t_('rjAsk') : '')
  );
};
// Người giữ tên đó (để hiện nút "↩️ Đó là mình"): không tính máy C (chủ phòng)
const nameHolder = (players: any, name: any, me: any) =>
  Object.entries(players || {}).find(
    ([id, p]) => id !== me && p && !(p as any).host && nameKey((p as any).name) === nameKey(name),
  );
// Kiểm tra lại trên dữ liệu mới nhất ngay trước khi ghi (máy đã vào với tên này rồi thì cho vào lại)
async function checkName(room: any, me: any, name: any, old: any) {
  if (old.name && nameKey(old.name) === nameKey(name)) return;
  const players: any = await net.get(room, 'players');
  if (nameTaken(players, name, me)) throw new Error(nameTakenMsg(players, name, me));
}
// 📱 Vào lại bằng máy khác (Quan): máy C tạo mã một lần players/<id>/swap; máy mới mở ?join=&as=<id>&swap=<mã> thì nhận mã máy cũ
// (DEVICE_ID) và ghi players/<id>/gen = mã. Máy nào giữ mã máy đó mà gen khác gen của tab mình thì đã bị thay: không vào, tự rời phòng.
const genKey = (room: any) => 'santa-gen:' + room;
const myGen = (room: any) => {
  try {
    return sessionStorage.getItem(genKey(room)) || '';
  } catch (e) {
    return '';
  }
};
async function claimSlot(room: any, pid: any, tok: any) {
  const p: any = await net.get(room, `players/${pid}`);
  if (!p || !p.name || p.swap !== tok) return false;
  await net.update(room, `players/${pid}`, { swap: null, gen: tok });
  DEVICE_ID = pid;
  slotClaimed = true;
  try {
    sessionStorage.setItem('santa-device', pid);
    sessionStorage.setItem(genKey(room), tok);
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  savePid(room, pid, tok);
  return true;
}
// Nhớ mã người chơi theo phòng trong localStorage (BUG-02, playtest 20.12): đóng tab / trình duyệt xoá tab / mở lại link trong tab mới
// thì sessionStorage mất, máy có mã mới và không vào lại được chỗ cũ. Mở lại ?join=<phòng> trên cùng trình duyệt thì lấy lại mã cũ.
const PIDS = 'santa-pids',
  pidKey = (room: any) => netKind() + ':' + room;
const readPids = () => {
  try {
    const o = JSON.parse(localStorage.getItem(PIDS)!);
    return o && typeof o === 'object' ? o : {};
  } catch (e) {
    return {};
  }
};
const savedPid = (room: any) => readPids()[pidKey(room)] || null;
function savePid(room: any, id: any, gen: any) {
  try {
    const o = readPids();
    o[pidKey(room)] = { id, gen: gen || '', t: Date.now() };
    const keep = Object.entries(o)
      .sort((a, b) => ((b[1] as any).t || 0) - ((a[1] as any).t || 0))
      .slice(0, 12);
    localStorage.setItem(PIDS, JSON.stringify(Object.fromEntries(keep)));
  } catch (e) {}
}
function forgetPid(room: any, id: any) {
  try {
    const o = readPids();
    if (o[pidKey(room)] && o[pidKey(room)].id === id) {
      delete o[pidKey(room)];
      localStorage.setItem(PIDS, JSON.stringify(o));
    }
  } catch (e) {}
}
// Dùng mã người chơi đã lưu (chỉ khi máy hiện tại chưa có trong phòng mà mã cũ thì còn)
function adoptPid(room: any, sv: any) {
  DEVICE_ID = sv.id;
  try {
    sessionStorage.setItem('santa-device', sv.id);
    if (sv.gen) sessionStorage.setItem(genKey(room), sv.gen);
    else sessionStorage.removeItem(genKey(room));
  } catch (e) {}
}
// ↩️ "Đó là mình" (BUG-02): tên đã có người giữ nhưng máy đó không còn chạy (mất mạng, hết pin, tab bị đóng, máy khác…).
// Hỏi máy cũ: ghi players/<id>/ping = mã; máy còn chạy trả lời players/<id>/pong = mã ngay (answerPing). Không ai trả lời sau
// PING_MS thì nhận chỗ đó như mã 📱 của người dẫn (gen mới: máy cũ nếu sống lại sẽ tự rời phòng). Không cần chờ Firebase báo offline.
const PING_MS = 3500;
async function reclaimSlot(room: any, pid: any) {
  const p: any = await net.get(room, `players/${pid}`);
  if (!p || !p.name || p.host) throw new Error(t_('rjUsed'));
  const tok = newId();
  const alive: any = await new Promise((ok) => {
    let off: any = null,
      done = false;
    const end: any = (v: any) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      if (off) off();
      ok(v);
    };
    const tm = setTimeout(() => end(false), PING_MS);
    off = net.on(room, `players/${pid}/pong`, (v: any) => {
      if (v === tok) end(true);
    });
    net.set(room, `players/${pid}/ping`, { k: tok, at: net.now() }).catch(() => end(false));
  });
  if (alive) {
    net.set(room, `players/${pid}/ping`, null).catch(() => {});
    throw new Error(t_('rjLive', { name: p.name }));
  }
  await net.update(room, `players/${pid}`, { gen: tok, ping: null, pong: null, swap: null });
  DEVICE_ID = pid;
  slotClaimed = true;
  try {
    sessionStorage.setItem('santa-device', pid);
    sessionStorage.setItem(genKey(room), tok);
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  savePid(room, pid, tok);
  return p;
}
// Máy đang chơi: trả lời ngay khi một máy khác hỏi "máy này còn chạy không?"
const answerPing: any = (room: any, me: any) =>
  net.on(room, `players/${me}/ping`, (v: any) => {
    if (v && v.k && DEVICE_ID === me) net.set(room, `players/${me}/pong`, v.k).catch(() => {});
  });
// Máy này đã được thay: lấy mã máy mới, quay về trang vào phòng và báo cho người dùng
function replacedOut(room: any, stop: any) {
  if (stop) stop(); // bỏ onDisconnect, để máy mới không bị báo là offline
  forgetPid(room, DEVICE_ID);
  DEVICE_ID = newId();
  try {
    sessionStorage.setItem('santa-device', DEVICE_ID);
    sessionStorage.removeItem(genKey(room));
    sessionStorage.setItem('santa-noauto', '1');
    sessionStorage.setItem('santa-replaced', room);
  } catch (e) {}
  leaveGuard = null;
  location.replace(
    location.pathname +
      `?join=${room}` +
      location.search
        .replace(/^\?/, '&')
        .split('&')
        .filter((kv) => /^(mode|lan)=/.test(kv))
        .map((kv) => '&' + kv)
        .join(''),
  );
}
// Chủ phòng đổi trò ở phòng chờ (vd. Activity -> Tam sao thất bản, BUG-04): máy người chơi đang chạy màn của trò cũ,
// nên tải lại trang vào phòng (?join=) để vào đúng trò; Tam sao / Activity tự vào lại bằng tên cũ, trò chia đội thì chọn đội
const playKind = (g: any) => (isChain(g) ? 'chain' : isAct(g) ? 'act' : 'team');
let following = false;
function followGame(room: any, kind: any, g: any) {
  if (!g || !g.phase || playKind(g) === kind) return false;
  if (following) return true;
  following = true;
  leaveGuard = null;
  try {
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  location.replace(
    location.pathname +
      `?join=${room}` +
      location.search
        .replace(/^\?/, '&')
        .split('&')
        .filter((kv) => /^(mode|lan)=/.test(kv))
        .map((kv) => '&' + kv)
        .join(''),
  );
  return true;
}
// Gọi khi vào phòng (Tam sao / Activity): đã bị thay thì không cho vào; trả về hàm theo dõi để máy cũ sống lại cũng tự rời đi
async function guardSlot(room: any, me: any) {
  const g: any = await net.get(room, `players/${me}/gen`);
  if (g && g !== myGen(room)) {
    forgetPid(room, DEVICE_ID);
    DEVICE_ID = newId();
    try {
      sessionStorage.setItem('santa-device', DEVICE_ID);
    } catch (e) {}
    throw new Error(t_('rjReplaced'));
  }
}
const watchSlot: any = (room: any, me: any, stop: any) =>
  net.on(room, `players/${me}/gen`, (g: any) => {
    if (g && g !== myGen(room)) replacedOut(room, stop());
  });
const chSecs = (v: any, d: any) => Math.max(15, Math.min(600, Math.round(parseFloat(v) || d)));
// Thời gian trình diễn tự động: gõ chữ (ms mỗi ký tự, tối đa ST_TYPE_MAX), đọc, nghe tin thoại, xem tranh
const ST_TYPE = 40,
  ST_TYPE_MAX = 4500,
  ST_STORY_GAP = 3000;
const entChars = (e: any) => entMsgs(e).reduce((a, m) => a + (m.text ? [...m.text].length : 0), 0);
const entVoice = (e: any) => entMsgs(e).reduce((a, m) => a + (m.voice ? Math.max(1, m.dur || 1) : 0), 0);
const stTypeOut = (c: any) => Math.min(c * ST_TYPE, ST_TYPE_MAX);
// bước vừa hiện đứng yên bao lâu trước khi người kế tiếp bắt đầu "gõ"
const stDwell = (e: any) => {
  if (!entHas(e)) return 2200;
  if (e.img) return 6000;
  const c = entChars(e),
    v = entVoice(e);
  return stTypeOut(c) + (c ? 1800 + Math.min(c * 50, 6000) : 0) + (v ? v * 1000 + 1200 : 0);
};
// "… đang gõ / đang vẽ / đang ghi âm" hiện bao lâu trước khi bước s xuất hiện
const stTypeMs = (e: any, s: any) => (s % 2 ? 2600 : 1400 + Math.min(entChars(e) * 25, 2000));
// Một câu chuyện dạng chat: mỗi bước là một bong bóng (người tả bên trái, người vẽ bên phải). dl = nút tải tranh (album)
function storyHtml(g: any, story: any, i: any, n: any, dl: any, ty?: any) {
  let h = '';
  for (let s = 0; s < Math.min(n, g.steps || chainN(g)); s++) {
    const e = (story && story['e' + s]) || {},
      pid = e.by || chWho(g, i, s),
      nm = chName(g, pid),
      msgs = entMsgs(e);
    const act = t_(s === 0 ? 'stIdea' : s % 2 ? 'stDrew' : 'stDescribed'),
      img = imgSrc(e.img);
    const body = img
      ? `<img class="stImg" src="${img}" alt="">` +
        (dl ? `<button class="small albDl chDl" data-i="${i}" data-s="${s}">${esc(t_('download'))}</button>` : '')
      : msgs.length
        ? msgs
            .map((m) =>
              m.voice
                ? `<button class="vMsg stV" data-k="${esc(m.k)}">▶ 🔊 ${Math.round(m.dur || 1)}s</button>`
                : `<div class="stTxt">${esc(m.text || '')}</div>`,
            )
            .join('')
        : `<div class="stNone">${esc(t_('stNothing'))}</div>`;
    h += `<div class="stEnt ${s % 2 ? 'draw' : 'desc'}" data-i="${i}" data-s="${s}"><div class="stWho"><span class="stAv" style="background:${chColor(g, pid)}">${esc(chAv(g, pid))}</span><b>${esc(nm)}</b> <span class="stAct">${esc(act)}</span></div><div class="stBody">${body}</div></div>`;
  }
  const s = n,
    steps = g.steps || chainN(g);
  if (ty && s < steps) {
    // người kế tiếp "đang gõ…" (ba chấm nhảy như trong ứng dụng chat)
    const e = (story && story['e' + s]) || {},
      pid = e.by || chWho(g, i, s),
      nm = chName(g, pid),
      msgs = entMsgs(e);
    const act = t_(s % 2 ? 'stDrawingNow' : msgs.length && msgs.every((m) => m.voice) ? 'stRecNow' : 'stTypingNow');
    h += `<div class="stEnt typing ${s % 2 ? 'draw' : 'desc'}"><div class="stWho"><span class="stAv" style="background:${chColor(g, pid)}">${esc(chAv(g, pid))}</span><b>${esc(nm)}</b> <span class="stAct">${esc(act)}</span></div><div class="stBody"><div class="stDots"><i></i><i></i><i></i></div></div></div>`;
  }
  return h;
}
// Chữ của tin nhắn vừa đến hiện dần từng ký tự, như người đó đang gõ
function stTypewriter(ent: any, scroll: any) {
  const els = [...ent.querySelectorAll('.stTxt')],
    texts = els.map((el) => [...el.textContent]),
    total = texts.reduce((a, t) => a + t.length, 0);
  if (!total) return;
  const per = stTypeOut(total) / total;
  let k = 0,
    c = 0;
  els.forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });
  els[0].classList.remove('hidden');
  els[0].classList.add('typingNow');
  const tick = () => {
    if (!ent.isConnected) return;
    if (c >= texts[k].length) {
      els[k].classList.remove('typingNow');
      k++;
      c = 0;
      if (k >= els.length) {
        scroll();
        return;
      }
      els[k].classList.remove('hidden');
      els[k].classList.add('typingNow');
    }
    c++;
    els[k].textContent = texts[k].slice(0, c).join('');
    if (c % 12 === 0) scroll();
    setTimeout(tick, per);
  };
  setTimeout(tick, per);
}
// Phát tin thoại trong câu chuyện (bấm ▶ 🔊), hoặc lần lượt cả bước vừa hiện (máy C tự phát)
const stAudio = new Audio();
let stQueue: any = [];
const stPlay = (list: any) => {
  stQueue = list.filter((m: any) => m && m.voice);
  const nx = () => {
    const m: any = stQueue.shift();
    if (!m) return;
    stAudio.onended = nx;
    stAudio.src = m.voice;
    stAudio.play().catch(() => {});
  };
  stAudio.pause();
  nx();
};
const stVoice = (btn: any, storyOf: any) => {
  const ent = btn.closest('.stEnt');
  if (!ent) return;
  const story = storyOf(+ent.dataset.i),
    m = entMsgs(story && story['e' + ent.dataset.s]).find((x) => x.k === btn.dataset.k);
  if (m) stPlay([m]);
};
// Màn hình câu chuyện (máy C, khán giả, máy người chơi): tiêu đề, nút chọn câu chuyện, đoạn chat
function paintStory(g: any, story: any, i: any, n: any, final: any, maxI: any, ty: any) {
  const N = chainN(g);
  $('stTitle').textContent =
    (final ? t_('stEnd', { n: N }) + ' · ' : '') + t_('stTitle', { i: i + 1, n: N, name: chName(g, g.ring[i]) });
  const tabs = [...Array(N)]
    .map(
      (_, k) =>
        `<button class="stTab${k === i ? ' on' : ''}" data-i="${k}"${k > maxI ? ' disabled' : ''} style="--c:${chColor(g, g.ring[k])}">${k + 1}</button>`,
    )
    .join('');
  if ($('stTabs').dataset.h !== tabs) {
    $('stTabs').dataset.h = tabs;
    $('stTabs').innerHTML = tabs;
  }
  const html = story === undefined && !ty ? '⏳' : storyHtml(g, story, i, n, false, ty),
    log = $('stLog');
  if (log.dataset.h === html) return false;
  const oldN = +(log.dataset.n || 0),
    oldTy = log.dataset.ty === '1',
    same = log.dataset.i === String(i);
  const grew = same && (n > oldN || (!!ty && !oldTy && n === oldN));
  log.dataset.h = html;
  log.dataset.i = i;
  log.dataset.n = n;
  log.dataset.ty = ty ? '1' : '';
  log.innerHTML = html;
  const last = log.lastElementChild,
    scroll = () => last && last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  if (grew && last) {
    last.classList.add('new');
    setTimeout(scroll, 60);
    if (!last.classList.contains('typing')) stTypewriter(last, scroll);
  } else if (!same) log.scrollTop = 0;
  return true;
}

// Trình diễn câu chuyện trên từng máy, độc lập (Quan): máy C, người chơi và khán giả đều tự xem, không ai chờ ai.
// Tự chạy như chat: "… đang gõ" → tin nhắn hiện dần → đứng yên cho mọi người đọc → bước sau → câu chuyện sau.
// Mỗi máy có nút ⏸ / ▶, ⏩ hiện cả câu chuyện, chọn câu chuyện bất kỳ (bấm số), 🔁 xem lại khi hết.
// st = {i, n, ty, p, end}: câu chuyện i, đã hiện n bước, ty = đang "gõ" bước n, p = tạm dừng, end = đã xem hết
function storyPlayer(getGame: any, getStory: any, host: any) {
  const st = { i: 0, n: 0, ty: 1, p: false, end: false };
  let key: any = null,
    timer: any = null,
    sig = '',
    last: any = null;
  const restart = (k: any) => {
    Object.assign(st, { i: k, n: 0, ty: 1, end: false });
    sig = '';
  };
  const P: any = {
    st,
    go(k: any) {
      restart(k);
      P.paint();
    },
    all() {
      const g = getGame();
      st.n = g.steps || chainN(g);
      st.ty = 0;
      sig = '';
      P.paint();
    },
    toggle() {
      if (st.end) {
        st.p = false;
        return P.go(0);
      }
      st.p = !st.p;
      if (st.p) stAudio.pause();
      sig = '';
      P.paint();
    },
    paint() {
      const g = getGame();
      if (!g.ring) return;
      const k = g.gameId || '';
      if (k !== key) {
        key = k;
        st.p = false;
        restart(0);
        last = null;
      }
      const N = chainN(g),
        steps = g.steps || N,
        story = getStory(st.i);
      paintStory(g, story, st.i, st.n, st.end, N - 1, st.ty);
      $('stPause').textContent = t_(st.end ? 'stReplay' : st.p ? 'stResume' : 'stPause');
      $('stPause').classList.toggle('paused', st.p);
      $('stAll').classList.toggle('hidden', st.n >= steps);
      $('stAgain').classList.toggle('hidden', !(host() && g.phase === 'final'));
      $('stAlbum').classList.toggle('hidden', !(g.phase === 'final' && g.archive));
      $('stOwn').classList.toggle('hidden', !(g.phase === 'final' && !host()));
      if (last && last.i === st.i && st.n > last.n && story) stPlay(entMsgs(story['e' + (st.n - 1)]));
      last = { i: st.i, n: st.n };
      // hẹn bước tiếp theo
      const s2 = [st.i, st.n, st.ty ? 1 : 0, st.p ? 1 : 0, st.end ? 1 : 0, story === undefined ? 0 : 1].join(':');
      if (s2 === sig) return;
      sig = s2;
      clearTimeout(timer);
      if (st.p || st.end || story === undefined) return;
      const S = story || {};
      let wait, next;
      if (st.ty) {
        wait = stTypeMs(S['e' + st.n], st.n);
        next = () => {
          st.n++;
          st.ty = 0;
        };
      } else if (st.n < steps) {
        wait = stDwell(S['e' + (st.n - 1)]);
        next = () => {
          st.ty = 1;
        };
      } else if (st.i < N - 1) {
        wait = stDwell(S['e' + (steps - 1)]) + ST_STORY_GAP;
        next = () => restart(st.i + 1);
      } else {
        wait = stDwell(S['e' + (steps - 1)]);
        next = () => {
          st.end = true;
        };
      }
      timer = setTimeout(() => {
        if (sig !== s2) return;
        next();
        sig = '';
        P.paint();
      }, wait);
    },
  };
  $('stPause').onclick = () => P.toggle();
  $('stAll').onclick = () => P.all();
  return P;
}

/* ---- Máy người chơi (Tam sao thất bản): tả trên màn hình "guide", vẽ trên bảng vẽ "player" ---- */
async function startChain(room: any, name: any, av: any) {
  const game0: any = await net.get(room, 'game');
  if (!game0) throw new Error(t_('roomNotFound', { room }));
  await assertOpen(room);
  await uniqueTabId();
  await guardSlot(room, DEVICE_ID);
  const me = DEVICE_ID,
    old: any = (await net.get(room, `players/${me}`)) || {};
  name =
    String(name || old.name || '')
      .trim()
      .slice(0, 20) || '?';
  await checkName(room, me, name, old);
  av = AVATARS.includes(av) ? av : AVATARS.includes(old.av) ? old.av : null;
  await net.update(room, `players/${me}`, { name, at: old.at || net.now(), av });
  try {
    localStorage.setItem('santa-name', name);
    if (av) localStorage.setItem('santa-av', av);
  } catch (e) {}
  (history.state && history.state.scr === 'chain' ? navSet : navPush)('chain', `?join=${room}`);
  const stopP: any = net.presence(room, `players/${me}/online`);
  watchSlot(room, me, () => stopP);
  answerPing(room, me);
  savePid(room, me, myGen(room));
  document.body.classList.add('chainP');
  $('guide').classList.add('chain');
  show('player');
  wakeLock();
  setRoomChip(room);
  const { board, finishSticker, fit, resetTools } = setupBoardUI();
  const pc = pChatUI(fit);
  let game: any = {},
    players = {},
    story: any,
    storyI: any = null,
    storyOff: any = null,
    myKey: any = null,
    finishing: any = null,
    myDone: any = null,
    comp: any = null,
    played: any = null,
    modelSig = '',
    listSig = '';
  leaveGuard = () => {
    const ok =
      !game.phase || !['chain'].includes(game.phase) || !(game.ring || []).includes(me) || confirm(t_('leaveChain'));
    if (ok)
      try {
        sessionStorage.setItem('santa-noauto', '1');
      } catch (e) {}
    return ok;
  };
  holdBack();
  $('gBack').onclick = $('btnHome').onclick = () => {
    if (!leaveGuard || leaveGuard()) {
      leaveGuard = null;
      navBack();
    }
  };
  // chỉ vẽ lại khi nội dung đổi, để hoạt ảnh rút thẻ không bị chạy lại ở mỗi lần cập nhật
  const overlay = (html: any) => {
    $('pOverlay').classList.toggle('hidden', !html);
    if (html && $('pMsg').dataset.h !== html) {
      $('pMsg').dataset.h = html;
      $('pMsg').innerHTML = html;
    }
  };
  const setI18n = (el: any, key: any) => {
    el.dataset.i18n = key;
    el.textContent = t_(key);
  };
  setI18n($('pChat').querySelector('.chatTitle'), 'chToDraw');
  setI18n($('gChat').querySelector('.chatTitle'), 'chMyDesc');
  setI18n($('gRole'), 'chRoleDesc');
  $('gText').dataset.i18nPh = 'chDescPh';
  $('gText').placeholder = t_('chDescPh');
  // 🚫 bị chặn (hoặc vừa bỏ chặn giữa bước này): không có bước để làm, xem như khán giả
  const chBench = () =>
    game.phase === 'chain' && (game.ring || []).includes(me) && (isBlk(me) || (game.out || []).includes(me));
  const pos = () => {
    const j = (game.ring || []).indexOf(me);
    if (j < 0 || game.phase !== 'chain' || chBench()) return null;
    const s = game.step || 0;
    return { j, s, i: chStory(game, j, s), kind: chKind(s), key: `${game.gameId}:${s}` };
  };
  const viewI = () => sp.st.i;
  const sp: any = storyPlayer(
    () => game,
    (i: any) => {
      if (i !== storyI) {
        sync();
        return undefined;
      }
      return story;
    },
    () => !!(curRef && curRef.hostAway()),
  );
  const saveKey = (P: any) => `santa-chain:${room}:${P.key}`;
  const purgeSaved = (keep?: any) => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(`santa-chain:${room}:`) && k !== keep)
        .forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
  };
  purgeStale('santa-chain:', `santa-chain:${room}:`);
  board.onchange = () => {
    const P = pos();
    if (P && P.kind === 'draw')
      try {
        localStorage.setItem(saveKey(P), board.serialize());
      } catch (e) {}
  };
  // chỉ tải câu chuyện đang cần (không tải tranh / giọng nói của mọi người)
  function sync() {
    const P = pos(),
      want = P ? P.i : game.phase === 'show' || game.phase === 'final' ? viewI() : null;
    if (want === storyI) return;
    storyI = want;
    story = undefined;
    if (storyOff) {
      storyOff();
      storyOff = null;
    }
    if (want != null)
      storyOff = net.on(room, `chain/s${want}`, (v: any) => {
        story = v || null;
        render();
      });
  }
  const setDraw = (on: any) => {
    $('pChat').classList.toggle('hidden', !on);
    $('bDone').classList.toggle('hidden', !on);
    board.enabled = !!on && !game.paused;
    if (!on) finishSticker();
    fit();
  };
  function render() {
    const p = game.phase,
      P = pos();
    $('pTeam').textContent = $('gTeam').textContent = (av ? av + ' ' : '') + name;
    const col = P ? chColor(game, me) : '';
    $('pTeam').style.color = $('gTeam').style.color = col;
    document.body.classList.toggle('chainView', p === 'show' || p === 'final');
    if (followGame(room, 'chain', game)) return; // chủ phòng đã đổi sang trò khác
    if (p === 'show' || p === 'final') {
      show('hostStory');
      storyView();
      return;
    }
    if (!P && (!p || p === 'lobby')) {
      setDraw(false);
      overlay(null);
      waitView(room, game, players, me, name, av, CH_MIN);
      return;
    }
    if (!P) {
      show('player');
      setDraw(false);
      if (comp && comp.rec) comp.stop();
      overlay(chBench() ? t_(isBlk(me) ? 'blkSpect' : 'blkNext') : t_('chSpectate'));
      return;
    }
    const e: any = (story && story['e' + P.s]) || {};
    if (e.done || myDone === P.key) {
      show('player');
      setDraw(false);
      overlay(t_('chWaitOthers', { k: Math.max(1, game.done || 0), n: chainN(game) }));
      return;
    }
    if (story === undefined) {
      show('player');
      setDraw(false);
      overlay('⏳');
      return;
    }
    if (P.kind === 'draw') drawView(P);
    else descView(P, e);
  }
  // ---- bước vẽ: bảng vẽ, khung bên phải là lời tả nhận được ----
  function drawView(P: any) {
    show('player');
    const fresh: any = myKey !== P.key;
    if (fresh) {
      myKey = P.key;
      resetTools();
      purgeSaved(saveKey(P));
      const sv = localStorage.getItem(saveKey(P));
      sv ? board.load(sv) : board.clear();
      listSig = '';
      pc.open();
    }
    setDraw(true);
    const inp: any = chInput(story, P.s);
    const list = !inp
      ? [{ k: 'none', text: t_('chDrawEmpty') }]
      : inp.e.img
        ? [{ k: 'img', img: inp.e.img }]
        : entMsgs(inp.e);
    const sig = P.key + '|' + list.map((m) => m.k).join(',') + '|' + I18N.lang;
    if (sig !== listSig) {
      listSig = sig;
      pc.set(list, 0);
      const v1 = list.find((m) => m.voice);
      if (v1 && played !== P.key) {
        played = P.key;
        pc.play(v1);
      }
    }
    overlay(game.paused ? t_('pausedP') : null);
  }
  // ---- bước tả: hình nhận được (hoặc lời nhắc tự nghĩ ra hình) bên trái, khung gõ chữ / ghi âm bên phải ----
  function descView(P: any, e: any) {
    show('guide');
    setDraw(false);
    if (myKey !== P.key) {
      myKey = P.key;
      $('gText').value = '';
      $('gMicMsg').textContent = '';
    }
    const inp: any = P.s ? chInput(story, P.s) : null;
    setI18n($('gModelLbl'), P.s === 0 ? 'chIdeaLbl' : inp && !inp.e.img ? 'chRetellLbl' : 'chSeeLbl');
    const model =
      P.s === 0
        ? `<div class="chPrompt">${t_('chIdeaPrompt')}</div>`
        : !inp
          ? `<div class="chPrompt">${t_('chNoPic')}</div>`
          : inp.e.img
            ? `<img src="${imgSrc(inp.e.img)}" alt="">`
            : `<div class="chatLog chRetell">${entMsgs(inp.e)
                .map((m) => chatBubble(m, 'in'))
                .join('')}</div>`;
    const sig = P.key + '|' + (inp ? inp.k + ':' + entMsgs(inp.e).length + ':' + !!inp.e.img : '-') + '|' + I18N.lang;
    if (sig !== modelSig) {
      modelSig = sig;
      $('gModel').innerHTML = model;
    }
    const mine = entMsgs(e);
    const log = mine.length
      ? mine.map((m) => chatBubble(m, 'out')).join('')
      : `<div class="chatEmpty">${esc(t_('chLogEmpty'))}</div>`;
    if ($('gLog').dataset.h !== log) {
      $('gLog').dataset.h = log;
      $('gLog').innerHTML = log;
      $('gLog').scrollTop = $('gLog').scrollHeight;
    }
    const st = game.paused ? t_('pausedP') : t_(P.s === 0 ? 'chIdeaHelp' : 'chSeeHelp');
    if ($('gStatus').dataset.h !== st) {
      $('gStatus').dataset.h = st;
      $('gStatus').innerHTML = st;
    }
    const can: any = !game.paused && finishing !== P.key,
      rec: any = comp && comp.rec;
    $('gChat').classList.toggle('off', !can);
    document.querySelectorAll('.gSend input, .gSend button').forEach((b: any) => {
      if (!rec || !b.closest('.gRecPanel')) b.disabled = !can;
    });
    $('gDone').classList.remove('hidden');
    $('gDone').disabled = !can;
  }
  $('gModel').onclick = (e: any) => {
    const b = e.target.closest('.vMsg'),
      P = pos(),
      inp: any = P && chInput(story, P.s);
    if (b && inp) stPlay(entMsgs(inp.e).filter((m) => m.k === b.dataset.k));
  };
  $('gLog').onclick = (e: any) => {
    const b = e.target.closest('.vMsg'),
      P = pos();
    if (b && P) stPlay(entMsgs(story && story['e' + P.s]).filter((m) => m.k === b.dataset.k));
  };
  const send: any = (m: any) => {
    const P = pos();
    if (!P || P.kind !== 'desc' || game.paused) return Promise.resolve(false);
    const at: any = net.now(),
      k = at.toString(36) + Math.random().toString(36).slice(2, 6);
    return net.update(room, `chain/s${P.i}/e${P.s}`, { by: me, ['msgs/' + k]: { ...m, at } }).then(() => true);
  };
  comp = voiceComposer(send, () => render());
  async function finishDesc(P: any) {
    if (finishing === P.key) return;
    finishing = P.key;
    render();
    try {
      const v = $('gText').value.trim().slice(0, 200);
      if (v) {
        $('gText').value = '';
        await send({ text: v });
      }
      comp.stop();
      await comp.idle();
      await net.update(room, `chain/s${P.i}/e${P.s}`, { by: me, done: true });
      myDone = P.key;
    } catch (e) {
      finishing = null;
      $('gMicMsg').textContent = (e as any).message;
    }
    render();
  }
  async function finishDraw(P: any) {
    if (finishing === P.key) return;
    finishing = P.key;
    finishSticker();
    board.enabled = false;
    overlay(t_('sending'));
    try {
      await net.set(room, `chain/s${P.i}/e${P.s}`, { by: me, img: board.exportImage(), done: true, at: net.now() });
      myDone = P.key;
    } catch (e) {
      finishing = null;
    }
    render();
  }
  $('gDone').onclick = () => {
    const P = pos();
    if (P && P.kind === 'desc') finishDesc(P);
  };
  $('bDone').onclick = () => {
    const P = pos();
    if (P && P.kind === 'draw') finishDraw(P);
  };
  setInterval(() => {
    const P = pos();
    if (!P) {
      $('pTimer').textContent = $('gTimer').textContent = '';
      return;
    }
    const left: any = game.endsAt - net.now();
    $('pTimer').textContent = $('gTimer').textContent = game.paused ? '⏸ ' + fmt(game.remain) : '⏱ ' + fmt(left);
    const e: any = story && story['e' + P.s];
    if (!game.paused && story !== undefined && (left <= 0 || game.up) && myDone !== P.key && !(e && e.done))
      P.kind === 'draw' ? finishDraw(P) : finishDesc(P);
  }, 250);
  // ---- trình diễn: xem câu chuyện giống màn hình lớn; xong ván thì tự chọn câu chuyện để xem lại ----
  const storyView = () => sp.paint();
  $('stTabs').onclick = (e: any) => {
    const b = e.target.closest('.stTab');
    if (b && !b.disabled) sp.go(+b.dataset.i);
  };
  $('stLog').onclick = (e: any) => {
    const b = e.target.closest('.stV');
    if (b) stVoice(b, () => story);
  };
  $('stAlbum').onclick = () => window.open(albumUrl(room, game.archive), '_blank');
  // Lắng nghe sau cùng (như startAct): Firebase có thể gọi callback ngay, khi đó setDraw... phải được khai báo rồi
  net.on(room, 'game', (v: any) => {
    game = v || {};
    setHelpCtx(game, 'solo');
    if (game.phase === 'lobby') purgeSaved();
    sync();
    render();
  });
  net.on(room, 'players', (v: any) => {
    players = v || {};
    if (!game.phase || game.phase === 'lobby') render();
  });
  watchBlocked(room, () => {
    WV.sig = '';
    if (game.phase) render();
  });
  // máy này cũng có thể làm trọng tài khi máy chủ phòng tắt
  if (curRef) curRef.stop();
  curRef = referee(room, {
    onLead: (L: any) => {
      document.body.classList.toggle('refLead', L);
      WV.sig = '';
      render();
    },
  });
  $('stAgain').onclick = () => curRef && curRef.hostAway() && curRef.again();
  window.addEventListener('langchange', () => {
    modelSig = listSig = '';
    $('stLog').dataset.h = '';
    render();
  });
}
