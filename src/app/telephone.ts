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
  ST_TYPE_MAX = 4500;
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
