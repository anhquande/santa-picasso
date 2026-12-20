(async function () {
  const $ = id => document.getElementById(id);
  const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id));
    document.body.dataset.screen = id; setTitle(); placeLang(id); };
  // Chọn ngôn ngữ: bảng vẽ đặt ở thanh trên (cạnh ⛶), các màn hình khác ở thanh menu (Quan)
  function placeLang(id) { const ls = $('langSwitch'); if (!ls) return;
    const dest = id === 'player' ? document.querySelector('#player .tools') : id === 'guide' ? document.querySelector('#guide .gTop') : id === 'wait' ? document.querySelector('#wait .wTop') : $('sideBottom');
    if (ls.parentNode !== dest) id === 'player' ? dest.insertBefore(ls, $('bFull')) : id === 'wait' ? dest.insertBefore(ls, $('wHelp')) : dest.appendChild(ls); } // thanh bên trái dùng chung: bảng màu chỉ hiện ở màn hình vẽ
  // Tiêu đề tab trình duyệt theo từng màn hình (chỉ trang chủ ghi "Santa Picasso")
  function setTitle() {
    const id = document.body.dataset.screen || 'home', g = x => (document.getElementById(x) || {}).textContent || '';
    const rn = (document.querySelector('.rNum') || {}).textContent || '', p = { room: id === 'album' && album ? album.room : g('roomCode'), r: rn, team: g(id === 'guide' ? 'gTeam' : 'pTeam') };
    const chP = document.body.classList.contains('chainP') && (id === 'player' || id === 'guide' || id === 'wait'); if (chP) p.team = g('pTeam');
    const key = chP ? 'ttlChainP' : { hostAct: 'ttlAct', hostChain: 'ttlChain', hostStory: 'ttlStory', hostLobby: 'ttlLobby', hostDraw: 'ttlDraw', hostReveal: 'ttlReveal', hostResult: g('btnNextRound') === I18N.t('playAgain') ? 'ttlFinal' : 'ttlResult', settings: 'ttlSettings', help: 'ttlHelp', player: 'ttlPlayer', guide: 'ttlGuide', admin: 'ttlAdmin', album: 'ttlAlbum' }[id];
    const t = key ? I18N.t(key, p) : I18N.t('title');
    const full = (document.body.classList.contains('spectator') ? '👀 ' : '') + t;
    if (document.title !== full) document.title = full;
  }
  setInterval(setTitle, 1000); window.addEventListener('langchange', setTitle);
  const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const t_ = I18N.t;
  // Hướng dẫn trò chơi đang chơi (Quan: người mới vào phòng không biết làm gì). helpCtx = {play, role} của phòng đang ở,
  // ghi mỗi khi nhận game; nút ❓ trong phòng mở hộp này thay cho trang hướng dẫn chung. role: host / watch / draw / guide / solo
  let helpCtx = null;
  const setHelpCtx = (g, role) => { helpCtx = { play: (g && g.play) || 'hall', role }; if (giRoom && !$('gameInfoModal').classList.contains('hidden')) { giCur = helpCtx; renderGameInfo(); } };
  const GAME_INFO = { hall: ['playHall', 'descHall', 'grpHallSub'], online: ['playOnline', 'descOnline', 'grpOnlineSub'], chain: ['playChain', 'descChain', 'grpOnlineSub'], activity: ['playAct', 'descAct', 'grpOnlineSub'] };
  let giCur = null, giRoom = false; // giRoom: hộp đang mở từ nút ❓ trong phòng (đổi trò ở phòng chờ thì cập nhật luôn)
  const youKey = (play, role) => role === 'watch' ? (['hall', 'online'].includes(play) ? 'watchClap' : 'watch') : role === 'guide' ? 'guide' : role === 'draw' ? (play === 'online' ? 'onlineDraw' : 'hallDraw')
    : role === 'solo' ? (play === 'activity' ? 'act' : 'chain') : null;
  function renderGameInfo() { if (!giCur) return; const play = GAME_INFO[giCur.play] ? giCur.play : 'hall', k = GAME_INFO[play];
    $('giTitle').textContent = t_(k[0]); $('giDesc').textContent = t_(k[1]); $('giWho').textContent = t_(k[2]);
    const you = (t_('howToYou_') || {})[youKey(play, giCur.role)] || [];
    $('giYouBox').classList.toggle('hidden', !you.length); $('giYou').innerHTML = you.map(x => `<li>${x}</li>`).join('');
    $('giSteps').innerHTML = (t_('howTo')[play] || []).map(x => `<li>${x}</li>`).join(''); }
  function openGameInfo(play, role, fromRoom) { giCur = { play, role }; giRoom = !!fromRoom; renderGameInfo(); $('gameInfoModal').classList.remove('hidden'); $('giClose').focus({ preventScroll: true }); document.querySelector('.gameInfoBox').scrollTop = 0; }
  const closeGameInfo = () => $('gameInfoModal').classList.add('hidden');
  $('giClose').onclick = closeGameInfo;
  $('gameInfoModal').onclick = e => { if (e.target === $('gameInfoModal')) closeGameInfo(); };
  window.addEventListener('keydown', e => { if (e.key === 'Escape') closeGameInfo(); });
  window.addEventListener('langchange', () => { if (!$('gameInfoModal').classList.contains('hidden')) renderGameInfo(); });
  // Nút ❓ trên thanh menu: trong phòng = cách chơi trò này; ở trang chủ / cài đặt = trang hướng dẫn chung
  const ROOM_SCREENS = ['hostLobby', 'hostDraw', 'hostReveal', 'hostResult', 'hostChain', 'hostStory', 'hostAct', 'player', 'guide', 'wait'];
  const roomHelp = () => { if (!helpCtx || !ROOM_SCREENS.includes(document.body.dataset.screen)) return false; openGameInfo(helpCtx.play, helpCtx.role, true); return true; };
  // Tách emoji đầu tên đội (avatar) khỏi phần chữ: "☃️ Jolly Snowmen" -> ['☃️', 'Jolly Snowmen']
  const splitAvatar = s => { const m = String(s).match(/^(\p{Extended_Pictographic}(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u); return m ? [m[1], m[2]] : ['', String(s)]; };
  // 2–4 đội: A, B, C, D. Số đội nằm ở game.teamCount (mặc định 2)
  const ALL_TEAMS = ['A', 'B', 'C', 'D'];
  const nTeams = g => Math.min(4, Math.max(2, (g && g.teamCount) || 2));
  const teamsOf = g => ALL_TEAMS.slice(0, nTeams(g));
  const zeroScores = n => Object.fromEntries(ALL_TEAMS.slice(0, n).map(t => [t, 0]));
  // Thứ tự chấm lượt r: xoay vòng để mỗi lượt một đội khác lên trước
  const revealSeq = (g, r) => { const T = teamsOf(g), k = (r - 1) % T.length; return T.slice(k).concat(T.slice(0, k)); };
  // Đội có số cao nhất; nếu tất cả bằng nhau thì là hoà (không ai được điểm)
  const topTeams = (T, val) => { const mx = Math.max(...T.map(val)); const w = T.filter(t => val(t) === mx); return w.length === T.length ? [] : w; };
  // Tổng tiếng vỗ tay của một đội qua mọi lượt đã chơi (results có thể là mảng khi Firebase thấy key số)
  const totalClaps = (results, t) => Object.values(results || {}).reduce((s, x) => s + ((x && x[t] && x[t].claps) || 0), 0);
  // Chế độ chơi: tại hội trường (mặc định, game.play trống) hoặc online (game.play = 'online'): mỗi đội 1 máy vẽ + máy gợi ý
  const isOnline = g => !!g && g.play === 'online';
  const guideCount = tm => Object.entries((tm && tm.guides) || {}).filter(([id, v]) => v === true && !isBlk(id)).length; // 🚫 máy gợi ý bị chặn không tính
  const teamName = (teams, t) => { const x = teams && teams[t]; return (x && x.name) || (x && x.nameIdx != null ? I18N.teamNameAt(x.nameIdx) : t_('team') + ' ' + t); };
  I18N.mount();
  const params = new URLSearchParams(location.search);
  // Kênh quảng bá (?ref=tiktok, ?ref=final ...): nhớ trong phiên, ghi vào rooms/<room>/ref khi tạo phòng để biết người tổ chức đến từ đâu
  const REF = (() => { try { const r = (params.get('ref') || '').replace(/[^\w-]/g, '').slice(0, 24); if (r) sessionStorage.setItem('santaRef', r); return r || sessionStorage.getItem('santaRef') || ''; } catch (e) { return ''; } })();
  // Trang chính thức: dấu trên poster/PDF và nút "Tổ chức ván của bạn" cho người chơi
  const SITE = 'santa-picasso.web.app', SITE_URL = 'https://' + SITE + '/';
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 0,05 giây im lặng (WAV 8 kHz): dùng để "mở khoá" loa trên iPad ở lần chạm đầu tiên
  const SILENT_WAV = (() => { const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b)); })();
  // Một tin nhắn gợi ý dạng bong bóng chat (chữ hoặc giọng nói) + giờ gửi
  const imgSrc = u => typeof u === 'string' && /^data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+$/.test(u) ? u : ''; // chỉ nhận ảnh data URL (dữ liệu do máy khác ghi)
  const chatBubble = (m, cls, vHtml) => `<div class="bub ${cls}">` + (m.who ? `<b class="gName">${esc(m.who)}</b>` : '') + (m.img ? `<img class="bImg" src="${imgSrc(m.img)}" alt="">` : m.voice ? vHtml ? vHtml(m) : `<button class="vMsg" data-k="${esc(m.k)}">▶ 🔊 ${Math.round(m.dur || 1)}s</button>` : `<span>${esc(m.text || '')}</span>`) +
    (m.at ? `<span class="bTime">${new Date(m.at).toLocaleTimeString(I18N.lang, { hour: '2-digit', minute: '2-digit' })}</span>` : '') + '</div>';
  // Activity: người vẽ thả emoji (Quan). Chỉ emoji, không gõ chữ, để không lộ đáp án.
  // Lưu cùng chỗ với lượt đoán: act/t<n>/g/<k> = {by, emo, at} (không có text nên không bao giờ bị chấm là đoán đúng)
  // Nhóm tuổi của thẻ (Quan, FEAT-03): 4 = 4–6, 7 = 7–9, 10 = 10–12, 13 = 13–15, 16 = 16+. Mỗi từ có a = nhóm nhỏ nhất hợp với nó
  // (b = nhóm lớn nhất, chỉ khi bộ từ ghi khoảng "4-9"); từ hợp với mọi nhóm từ a đến b (không có b = đến 16+).
  // Chủ phòng chọn một hoặc nhiều nhóm (game.age = [4, 7, …], null / không có = mọi nhóm) -> chỉ chia từ hợp với ít nhất một nhóm đã chọn.
  // Lọc xong còn ít hơn ACT_AGE_MIN từ thì bỏ lọc, để trò chơi không hết thẻ. Số tuổi cũ (3 / 6 / 9 / 12) được đổi sang nhóm chứa nó.
  const ACT_AGE_GROUPS = [4, 7, 10, 13, 16], ACT_AGE_MIN = 9;
  const ageGrp = n => ACT_AGE_GROUPS.filter(a => a <= n).pop() || ACT_AGE_GROUPS[0];
  const ageHi = g => { const i = ACT_AGE_GROUPS.indexOf(g); return i >= 0 && i < ACT_AGE_GROUPS.length - 1 ? ACT_AGE_GROUPS[i + 1] - 1 : null; };
  const ageLbl = g => ageHi(g) ? `${g}–${ageHi(g)}` : `${g}+`;
  // danh sách nhóm đã chọn -> null khi không lọc (không chọn gì, chọn tất cả, hoặc giá trị cũ dạng số)
  const ageSel = v => { if (!Array.isArray(v)) return null; const l = ACT_AGE_GROUPS.filter(g => v.map(Number).includes(g)); return l.length && l.length < ACT_AGE_GROUPS.length ? l : null; };
  const actAgeOk = (sel, a, b) => { sel = ageSel(sel); if (!sel || !a) return true; const lo = ageGrp(+a), hi = b ? ageGrp(+b) : Infinity; return sel.some(g => g >= lo && g <= hi); };
  const actBankN = b => [1, 2, 3].reduce((n, p) => n + (b[p] || []).length, 0);
  const ageTag = (a, b) => { if (!a) return ''; const lo = ageGrp(+a), hi = b ? ageHi(ageGrp(+b)) : null;
    const txt = hi ? `${lo}–${hi}` : `${lo}+`; return `<i class="agTag" title="${esc(hi ? t_('ageTipR', { a: lo, b: hi }) : t_('ageTip', { a: lo }))}">${txt}</i>`; };
  const ACT_EMOS = ['💩', '🤡', '🙈', '🤪', '💀', '🐔', '😜', '🎉', '😤', '😱'];
  const actGuessBub = (g, x) => x.emo
    ? `<div class="bub in emo"><b class="gName" style="color:${chColor(g, x.by)}">✏️ ${esc(chAvName(g, x.by))}</b><span class="bEmo" title="${esc((t_('actEmos') || {})[x.emo] || '')}">${esc(x.emo)}</span></div>`
    : `<div class="bub in${x.rec ? ' gRec' : ''}"><b class="gName" style="color:${chColor(g, x.by)}">${esc(chAvName(g, x.by))}</b>${actGuessBody(x)}</div>`;
  /* 🙋 Nói đáp án (Quan): người đoán ghi âm câu trả lời rồi gửi, trò chơi không dừng. Lúc đang ghi: act/t<n>/g/r_<máy> = {by, rec: true, at}
     (mọi máy thấy "… đang nói"), gửi xong: act/t<n>/g/<k> = {by, voice, dur, at} (không có text nên không tự chấm; người vẽ / tả hoặc chủ phòng chấm tay) */
  const actGuessBody = x => x.rec ? `<span class="gRecL">🎙️ ${esc(t_('actGuessRec'))}<i></i><i></i><i></i></span>` : x.voice ? avGuessClip(x) : `<span>${esc(x.text || '')}</span>`;
  const avGuessClip = x => { const k = 'g:' + x.k; AVP.src[k] = x.voice; return `<button type="button" class="avClip gAv" data-k="${esc(k)}"><i class="avPl">▶</i> 🗣️ ${Math.max(1, Math.round(x.dur || 1))}s</button>`; };
  // bỏ dấu "đang nói" cũ (máy tắt giữa chừng)
  const actGsLive = list => (list || []).filter(x => !x.rec || net.now() - (x.at || 0) < 75000);
  // emoji mới của người vẽ bay lên to trên tranh (mỗi emoji một lần, chỉ khi vừa gửi)
  function actEmoPop(box, list) {
    let seen = box._emoSeen || (box._emoSeen = new Set());
    if (seen.size > 300) seen = box._emoSeen = new Set((list || []).filter(x => x.emo).map(x => x.k)); // không giữ mãi khoá của mọi lượt (emoji cũ không bay lại)
    (list || []).forEach(x => { if (!x.emo || seen.has(x.k)) return; seen.add(x.k); if (Math.abs(net.now() - (x.at || 0)) > 5000) return;
      const e = document.createElement('span'); e.className = 'emoPop'; e.textContent = x.emo;
      e.style.left = (15 + Math.random() * 70) + '%'; box.appendChild(e); setTimeout(() => e.remove(), 2600); });
  }
  /* ---- Activity: tả bằng lời thay vì vẽ (Quan) ----
     Rút thẻ xong, người chơi chọn ✏️ Vẽ hoặc 🎤 Tả bằng lời (turn.mode = 'voice'; tắt được ở phòng chờ: game.voice = false).
     Người tả ghi từng đoạn: act/t<n>/v/<k> = {voice, dur, at}; act/t<n>/rec = {at} trong lúc đang ghi.
     Mọi máy (trừ người tả và khán giả) tự phát đoạn mới; chạm vào một đoạn (.avClip) để nghe lại. AVP.src: mã đoạn -> data URL,
     nên đáp án / album cũng dùng chung nút .avClip mà không nhét tiếng vào HTML. */
  /* Nhạc nền (Quan, làm sau): chỗ để tắt nhạc khi cần nghe tiếng nói. bgmMute(lý do, bật/tắt) giữ danh sách lý do;
     nhạc nền sau này chỉ cần nghe sự kiện 'santa-bgm' (detail.mute) hoặc hỏi window.santaBgmMuted() trước khi phát. */
  const BGM_WHY = new Set();
  function bgmMute(why, on) {
    const was = BGM_WHY.size > 0; on ? BGM_WHY.add(why) : BGM_WHY.delete(why);
    const now = BGM_WHY.size > 0; if (now !== was) window.dispatchEvent(new CustomEvent('santa-bgm', { detail: { mute: now, why: [...BGM_WHY] } }));
  }
  window.santaBgmMuted = () => BGM_WHY.size > 0;
  const AVP = { key: '', offs: [], list: [], rec: null, seen: new Set(), since: 0, cbs: {}, autos: {}, src: {}, q: [], cur: null, audio: new Audio() };
  // iPad chỉ cho phát tiếng sau một lần chạm: lần chạm đầu phát một tiếng im lặng để "mở khoá"
  document.addEventListener('pointerdown', () => { if (!AVP.cur) { AVP.audio.src = SILENT_WAV; AVP.audio.play().catch(() => {}); } }, { capture: true, once: true });
  // đang phát: đoạn đó hiện ⏸, nút ⏹ Dừng nghe hiện ra (Quan: nghe nửa chừng đã đoán ra thì dừng được ngay)
  const avMark = () => { const on = !!AVP.cur && !AVP.audio.paused;
    document.querySelectorAll('.avClip').forEach(b => { const me = on && b.dataset.k === AVP.cur; b.classList.toggle('on', me); const i = b.querySelector('.avPl'); if (i) i.textContent = me ? '⏸' : '▶'; });
    document.querySelectorAll('.avStop').forEach(b => b.classList.toggle('hidden', !on)); };
  function avStop() { AVP.q = []; if (AVP.cur) { AVP.audio.pause(); AVP.cur = null; } avMark(); }
  function avPlay(k) { const s = AVP.src[k]; if (!s) return; AVP.cur = k; AVP.audio.src = s; AVP.audio.play().catch(() => { AVP.cur = null; avMark(); }); avMark(); }
  function avQueue(ks) { AVP.q.push(...ks); if (!AVP.cur || AVP.audio.paused) avPlay(AVP.q.shift()); }
  AVP.audio.addEventListener('ended', () => { AVP.cur = null; const nx = AVP.q.shift(); if (nx) avPlay(nx); else avMark(); });
  ['play', 'pause'].forEach(ev => AVP.audio.addEventListener(ev, avMark));
  document.addEventListener('click', e => { if (e.target.closest('.avStop')) { e.preventDefault(); return avStop(); } const b = e.target.closest('.avClip'); if (!b) return; e.preventDefault(); AVP.q = [];
    if (AVP.cur === b.dataset.k && !AVP.audio.paused) AVP.audio.pause(); else avPlay(b.dataset.k); });
  /* ---- Activity: nghe trực tiếp khi người tả đang nói (Quan) ----
     Trong lúc ghi âm, người tả gửi tiếng nói từng mẩu LIVE_MS: PCM LIVE_SR Hz nén μ-law (1 byte / mẫu), base64,
     vào act/t<n>/sc/<sid> = {at, p<số thứ tự>: mẩu, end: số mẩu}. Người đoán và máy C phát ngay bằng Web Audio (đệm ~0,3 giây cho đều).
     Đoạn hoàn chỉnh (MediaRecorder) vẫn gửi vào act/t<n>/v/<k> kèm sid khi ghi xong, để nghe lại / đáp án / album;
     máy đã nghe trực tiếp đoạn đó thì không tự phát lại. Máy chưa mở khoá loa / vào giữa chừng thì phát đoạn hoàn chỉnh như trước. */
  const LIVE_SR = 12000, LIVE_MS = 300;
  const LIVE = { ctx: null, next: {}, heard: new Set(), t: 0, srcs: [] };
  const liveCtx = () => { if (!LIVE.ctx) try { LIVE.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} return LIVE.ctx; };
  // iPad / Chrome chỉ cho Web Audio chạy sau một lần chạm
  document.addEventListener('pointerdown', () => { const c = liveCtx(); if (c && c.state !== 'running') c.resume().catch(() => {}); }, { capture: true });
  const liveOn = () => !!LIVE.ctx && LIVE.ctx.state === 'running';
  function muEnc(v) {
    let x = Math.max(-32635, Math.min(32635, Math.round(v * 32767))); const sign = x < 0 ? 0x80 : 0; if (x < 0) x = -x; x += 0x84;
    let e = 7; for (let m = 0x4000; !(x & m) && e > 0; m >>= 1) e--;
    return ~(sign | (e << 4) | ((x >> (e + 3)) & 0x0F)) & 0xFF;
  }
  const MU_DEC = new Float32Array(256).map((_, u) => { u = ~u & 0xFF; const x = (((u & 0x0F) << 3) + 0x84) << ((u >> 4) & 7); return ((u & 0x80) ? 0x84 - x : x - 0x84) / 32768; });
  // hạ tần số mẫu (trung bình các mẫu trong mỗi khoảng) rồi nén μ-law
  function liveEnc(rate) {
    const r = rate / LIVE_SR, out = []; let acc = 0, n = 0, pos = 0;
    return { add(f) { for (let i = 0; i < f.length; i++) { acc += f[i]; n++; if (++pos >= r) { pos -= r; out.push(muEnc(acc / n)); acc = 0; n = 0; } } },
      take() { if (!out.length) return ''; let s = ''; for (let i = 0; i < out.length; i += 4096) s += String.fromCharCode.apply(null, out.slice(i, i + 4096)); out.length = 0; return btoa(s); } };
  }
  function livePlay(b64) {
    const c = LIVE.ctx, bin = atob(b64), n = bin.length; if (!c || !n) return;
    const len = Math.max(1, Math.round(n * c.sampleRate / LIVE_SR)), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0), k = (n - 1) / Math.max(1, len - 1);
    for (let i = 0; i < len; i++) { const p = i * k, j = p | 0, a = MU_DEC[bin.charCodeAt(j)], b = MU_DEC[bin.charCodeAt(Math.min(n - 1, j + 1))]; d[i] = a + (b - a) * (p - j); }
    const s = c.createBufferSource(); s.buffer = buf; s.connect(c.destination);
    if (LIVE.t < c.currentTime + 0.05) LIVE.t = c.currentTime + 0.3; // bắt đầu / bị trễ: đệm lại 0,3 giây
    s.start(LIVE.t); LIVE.t += buf.duration; LIVE.srcs.push(s); s.onended = () => { LIVE.srcs = LIVE.srcs.filter(x => x !== s); };
  }
  function liveStop() { LIVE.srcs.forEach(s => { try { s.stop(); } catch (e) {} }); LIVE.srcs = []; LIVE.next = {}; LIVE.heard = new Set(); LIVE.t = 0; }
  // act/t<n>/sc đổi: phát các mẩu mới theo thứ tự. Luồng đã bắt đầu trước khi máy này theo dõi (hoặc máy không tự phát) thì bỏ qua
  function liveFeed(v, play) {
    for (const [sid, s] of Object.entries(v || {})) {
      if (!s || typeof s !== 'object') continue;
      if (!(sid in LIVE.next)) { const ok = play && liveOn() && (s.at || 0) > AVP.since; LIVE.next[sid] = ok ? 0 : Infinity; if (ok) LIVE.heard.add(sid); }
      while (s['p' + LIVE.next[sid]] != null) { if (play && liveOn()) livePlay(s['p' + LIVE.next[sid]]); LIVE.next[sid]++; }
    }
  }
  // theo dõi các đoạn tả của lượt đang chơi; who = tên chỗ gọi (máy C và bảng vẽ chạy kèm có thể cùng gọi), auto() = máy này có tự phát không
  function actVoiceSync(room, g, who, auto, cb) {
    AVP.cbs[who] = cb; AVP.autos[who] = auto;
    const t = (g && g.turn) || {}, tk = room + ':' + ((g && g.gameId) || '') + ':' + (t.n || '');
    // lượt khác: bỏ các đoạn tả / câu trả lời bằng giọng nói của lượt cũ (data URL đến ~900 KB mỗi đoạn; trước đây giữ mãi cả buổi chơi)
    if (tk !== AVP.tk) { AVP.tk = tk; for (const k of Object.keys(AVP.src)) if ((k.startsWith('v:') || k.startsWith('g:')) && k !== AVP.cur) delete AVP.src[k]; }
    const key = isAct(g) && g.phase === 'act' && t.mode === 'voice' && t.n ? room + ':' + g.gameId + ':' + t.n : '';
    // 🙋 có người đang nói đáp án: tắt tiếng tả để cả phòng nghe rõ
    if (key && t.buzz && AVP.cur && AVP.cur.startsWith('v:')) avStop();
    if (key === AVP.key) return; AVP.key = key; AVP.offs.forEach(f => f()); AVP.offs = []; AVP.list = []; AVP.rec = null; AVP.q = []; AVP.seen = new Set();
    AVP.since = net.now() - 4000; if (AVP.cur && AVP.cur.startsWith('v:')) { AVP.audio.pause(); AVP.cur = null; } liveStop();
    bgmMute('actVoice', !!key); // lượt tả bằng lời: tắt nhạc nền trên mọi máy
    if (!key) return;
    const fire = () => Object.values(AVP.cbs).forEach(f => { try { f(); } catch (e) { console.warn('voice', e); } });
    AVP.offs.push(net.on(room, `act/t${t.n}/v`, v => {
      AVP.list = Object.entries(v || {}).filter(([, m]) => m && m.voice).map(([k, m]) => ({ k: 'v:' + k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0));
      const fresh = [], play = Object.values(AVP.autos).some(f => f && f());
      AVP.list.forEach(m => { AVP.src[m.k] = m.voice; if (!AVP.seen.has(m.k)) { AVP.seen.add(m.k); if (play && (m.at || 0) > AVP.since && !(m.sid && LIVE.heard.has(m.sid))) fresh.push(m.k); } });
      if (fresh.length) avQueue(fresh);
      fire(); }));
    AVP.offs.push(net.on(room, `act/t${t.n}/rec`, v => { AVP.rec = v || null; fire(); }));
    AVP.offs.push(net.on(room, `act/t${t.n}/sc`, v => liveFeed(v, Object.values(AVP.autos).some(f => f && f()))));
  }
  const avClipHtml = (m, i) => `<button type="button" class="avClip" data-k="${esc(m.k)}"><i class="avPl">▶</i> ${i + 1} · ${Math.max(1, Math.round(m.dur || 1))}s</button>`;
  // các đoạn tả của một lượt đã xong (đáp án, album): đăng ký vào AVP.src theo khoá pre:i
  const avClipsOf = (pre, list) => (list || []).filter(m => m && m.voice).map((m, i) => { const k = pre + ':' + i; AVP.src[k] = m.voice; return avClipHtml({ ...m, k }, i); }).join('');
  const avList = v => Object.values(v || {}).filter(m => m && m.voice).sort((a, b) => (a.at || 0) - (b.at || 0)).map(m => ({ voice: m.voice, dur: m.dur || null, at: m.at || null }));
  // được / không được khi tả bằng lời (Quan): thay cho bảng vẽ, người tả cần biết luật
  const actDoDont = () => `<div class="avRules"><div class="avDo"><b>${esc(t_('actDoT'))}</b><ul>${(t_('actDoL') || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` +
    `<div class="avDont"><b>${esc(t_('actDontT'))}</b><ul>${(t_('actDontL') || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
  const micOk = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  // Loại thẻ Activity (Quan, FEAT-09): game.draw = false -> chỉ thẻ tả bằng lời; game.voice = false -> chỉ thẻ vẽ; cả hai -> người rút thẻ chọn.
  // Cả hai đều tắt thì không cho bắt đầu (phòng cũ không có draw: vẫn là thẻ vẽ)
  const actDescOnly = g => !!g && g.draw === false && g.voice !== false;
  const actMixed = g => !!g && g.draw !== false && g.voice !== false;
  const actCardsOk = c => !c || c.draw !== false || c.voice !== false;
  const actModeOf = (g, v) => actDescOnly(g) || (v && typeof v === 'object' && v.m === 'voice' && g.voice !== false) ? 'voice' : null;
  // giữa màn hình người đoán / máy C: avatar người tả nhấp nháy khi đang nói + các đoạn đã gửi
  function actVoiceStage(g, t) {
    const rec = !!AVP.rec && net.now() - (AVP.rec.at || 0) < 75000, nm = chName(g, t.drawer) + hostTagT(g, t.drawer);
    const clips = AVP.list.map(avClipHtml).join('');
    return `<div class="avStage${rec ? ' rec' : ''}"><div class="avSpk" style="--c:${chColor(g, t.drawer)}"><i></i><i></i><span>${esc(chAv(g, t.drawer))}</span><b class="avMic">🎙️</b></div>` +
      `<div class="avEq" aria-hidden="true">${'<u></u>'.repeat(7)}</div>` +
      `<div class="avCap">${esc(t_(rec ? 'actSpeaking' : AVP.list.length ? 'actListen' : 'actWaitVoice', { name: nm }))}</div>` +
      (clips ? `<div class="avClips">${clips}</div><button type="button" class="avStop hidden">${esc(t_('actStop'))}</button>` : '') + '</div>';
  }
  let net;
  $('logoSvg').innerHTML = Santa.logo();
  await Santa.loadCustom(); // bộ "Ảnh của bạn" từ assets/custom/manifest.json
  /* ---- Nút Back = quay về trang trước (Quan) ----
     Mỗi màn hình mở từ trong app là một mục lịch sử trình duyệt ({scr, d}; d = số bước tính từ trang đầu tiên),
     nên nút ⬅ trong app, nút Back của trình duyệt và vuốt lùi trên iPad/điện thoại đều về đúng trang trước.
     Mở thẳng từ link (không có trang trước trong app) thì Back về trang chủ. */
  const navDepth = () => (history.state && history.state.d) || 0;
  const navPush = (scr, url) => history.pushState({ scr, d: navDepth() + 1 }, '', url == null ? location.href : url);
  const navSet = (scr, url) => history.replaceState({ scr, d: navDepth() }, '', url == null ? location.href : url);
  /* Mã phòng luôn hiện trên bảng vẽ / máy gợi ý / màn chờ; bấm vào mở #roomModal để nhập mã phòng khác (Quan) */
  let curRoom = '';
  function setRoomChip(room) { curRoom = room; rememberRoom(room); watchClosed(room); watchNotice(room); watchBlockedMe(room);
    document.querySelectorAll('.roomChip').forEach(b => { b.onclick = openRoomSw; if (b.id !== 'wRoom') b.innerHTML = `🔑 <b>${esc(room)}</b><i class="rcSw">🔁</i>`; }); }
  /* ---- 🚪 Đóng phòng (Quan): máy C ghi rooms/<room>/closed = {at}. Không ai vào được nữa; ai đang ở trong phòng thấy #closedModal ----
     roomShut: dừng trọng tài trên máy này (không ghi gì vào phòng đã đóng nữa) */
  let roomShut = false, closedWatch = '';
  const isClosed = room => net.get(room, 'closed').then(v => !!v, () => false);
  async function assertOpen(room) { if (await isClosed(room)) throw new Error(t_('roomClosed', { room })); }
  function watchClosed(room, host) {
    if (!room || closedWatch === room) return; closedWatch = room;
    net.on(room, 'closed', async v => {
      if (!v || roomShut) return; roomShut = true; leaveGuard = null; forgetRoom(room); forgetHost(room);
      let arch = null; try { arch = await net.get(room, 'game/archive'); } catch (e) {}
      const paint = () => { $('closedMsg').textContent = t_(host ? 'closedMine' : 'closedMsg', { room }); };
      paint(); window.addEventListener('langchange', paint);
      $('closedAlbum').classList.toggle('hidden', !arch);
      $('closedAlbum').onclick = () => location.assign(location.pathname + `?album=${room}&s=${encodeURIComponent(arch)}`);
      // 📊 Xem kết quả: mở link phòng (?join=) -> màn "phòng đã đóng" có bảng kết quả chỉ xem
      $('closedRes').onclick = () => { try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {} location.assign(location.pathname + '?join=' + room); };
      $('closedHome').onclick = () => { try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {} location.assign(location.pathname); };
      document.querySelectorAll('.modal').forEach(m => { if (m.id !== 'closedModal') m.classList.add('hidden'); });
      $('closedModal').classList.remove('hidden');
    });
  }
  /* ---- 📣 Thông báo của chủ phòng (Quan, FEAT-04) ----
     Máy chủ (không phải khán giả) bấm 📣 -> #ntModal -> ghi rooms/<room>/notice = {id, text, at}. Mọi máy khác trong phòng
     (bảng vẽ, máy gợi ý, màn chờ, khán giả; không phải bảng vẽ nhúng của máy chủ) hiện #ntShow trên mọi màn hình, kêu "ting"
     và rung; bấm OK thì ghi notice/seen/<DEVICE_ID> để máy chủ đếm "đã xem". Tin mới ghi đè cả nút nên "seen" tự xoá.
     Chỉ hiện tin trong NT_FRESH và mỗi tin một lần mỗi tab (sessionStorage santa-nt:<room>). */
  const NT_MAX = 200, NT_FRESH = 10 * 60 * 1000;
  let hostingRoom = '', ntRoom = '', ntOff = null, ntCur = null;
  function ntDing() {
    try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) {}
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ac = ntDing.ac = ntDing.ac || new C(); if (ac.state === 'suspended') ac.resume();
      [880, 1320].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * 0.16;
        o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
        o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + 0.4); }); } catch (e) {}
  }
  function watchNotice(room) {
    if (!net || !room || room === ntRoom || room === hostingRoom) return;
    if (ntOff) ntOff(); ntRoom = room; const key = 'santa-nt:' + room;
    $('ntOk').onclick = () => { $('ntShow').classList.add('hidden');
      if (ntCur) { try { sessionStorage.setItem(key, ntCur.id); } catch (e) {} net.set(room, `notice/seen/${DEVICE_ID}`, true).catch(() => {}); ntCur = null; } };
    ntOff = net.on(room, 'notice', v => {
      if (!v || !v.id || !v.text) { ntCur = null; $('ntShow').classList.add('hidden'); return; }
      if (ntCur && ntCur.id === v.id) return;
      let seen = ''; try { seen = sessionStorage.getItem(key) || ''; } catch (e) {}
      if (v.id === seen || net.now() - (v.at || 0) > NT_FRESH) return;
      ntCur = v; $('ntMsg').textContent = String(v.text).slice(0, NT_MAX); $('ntShow').classList.remove('hidden'); ntDing();
    });
  }
  /* ---- 🚫 Chặn / bỏ chặn người chơi (Quan, FEAT-07) ----
     Chỉ máy chủ phòng (máy C, không phải khán giả) ghi rooms/<room>/blocked/<id> = {at, name}; bỏ chặn = xoá. Nằm ngoài game nên giữ qua
     tải lại trang, mất mạng / vào lại và "Chơi lại". Người bị chặn vẫn ở trong phòng và xem như khán giả; điểm và lịch sử giữ nguyên.
     Trọng tài bỏ qua họ (không vẽ / tả, không đoán, không ghi điểm). Bỏ chặn: chơi lại từ lượt / bước sau (turn.out / game.out = ai đang bị chặn
     lúc lượt / bước bắt đầu). BLK = bản sao trên máy này; watchBlocked(room, cb) báo mọi thay đổi (cb(mới, cũ)). */
  let BLK = {}, blkRoom = '', blkOff = null;
  const blkCbs = new Set(), isBlk = id => !!(id && BLK[id]);
  function watchBlocked(room, cb) {
    if (cb) blkCbs.add(cb);
    if (blkRoom === room) { if (cb) cb(BLK, BLK); return () => blkCbs.delete(cb); }
    if (blkOff) blkOff(); blkRoom = room; BLK = {};
    blkOff = net.on(room, 'blocked', v => { const old = BLK; BLK = v || {}; blkCbs.forEach(f => { try { f(BLK, old); } catch (e) { console.warn('blocked', e); } }); });
    return () => blkCbs.delete(cb);
  }
  // Máy người chơi: báo "bạn đã thành khán giả" / "bạn được chơi lại" (mỗi lần đổi một lần; tải lại trang khi vẫn bị chặn thì nhắc lại một lần)
  let blkMeRoom = '';
  function watchBlockedMe(room) {
    if (!room || blkMeRoom === room || room === hostingRoom) return; blkMeRoom = room;
    const key = 'santa-blk:' + room, get = () => { try { return sessionStorage.getItem(key) || ''; } catch (e) { return ''; } };
    const put = v => { try { v ? sessionStorage.setItem(key, v) : sessionStorage.removeItem(key); } catch (e) {} };
    const pop = on => { $('blkTitle').textContent = t_(on ? 'blkTitle' : 'unblkTitle'); $('blkMsg').textContent = t_(on ? 'blkMsg' : 'unblkMsg');
      $('blkShow').classList.toggle('on', !!on); $('blkShow').classList.remove('hidden'); ntDing(); };
    $('blkOk').onclick = () => $('blkShow').classList.add('hidden');
    watchBlocked(room, () => {
      const me = DEVICE_ID, b = BLK[me], seen = get();
      $('blkBadge').classList.toggle('hidden', !b);
      if (b) { const at = String(b.at || 1); if (seen !== at) { put(at); pop(true); } }
      else if (seen) { put(''); pop(false); }
    });
  }
  function openRoomSw() { if (!curRoom) return;
    $('rmNow').innerHTML = t_('roomSwNow', { room: esc(curRoom) }); $('rmErr').textContent = ''; $('rmCode').value = '';
    $('roomModal').classList.remove('hidden'); paintRecent($('rmRecent'), curRoom, code => { $('rmCode').value = code; roomSwGo(); });
    if (!isMobile() || !readRecent().some(v => v.room !== curRoom)) setTimeout(() => $('rmCode').focus(), 60); }
  /* ---- Phòng đã vào gần đây (Quan: người chơi không muốn lần nào cũng phải quét QR) ----
     Máy nhớ tối đa RECENT_MAX phòng đã vào (localStorage santa-rooms, tách theo chế độ fb / emu / local như santa-last-host).
     Trang chủ và hộp "Đổi phòng" hiện chúng thành nút bấm một chạm; phòng đã bị xoá thì tự quên. */
  const RECENT = 'santa-rooms', RECENT_MAX = 6, netKind = () => !net ? '' : net.mode === 'local' ? 'local' : net.emu ? 'emu' : 'fb';
  const readRecent = () => { try { const a = JSON.parse(localStorage.getItem(RECENT)); return Array.isArray(a) ? a.filter(v => v && v.room && v.k === netKind()) : []; } catch (e) { return []; } };
  function writeRecent(fn) { try { let all = JSON.parse(localStorage.getItem(RECENT)); if (!Array.isArray(all)) all = [];
    localStorage.setItem(RECENT, JSON.stringify(fn(all.filter(v => v && v.room)))); } catch (e) {} }
  function rememberRoom(room) { const k = netKind(); if (!room || !k || document.body.classList.contains('actHost')) return;
    writeRecent(all => { const mine = [{ room, k, t: Date.now() }].concat(all.filter(v => v.k === k && v.room !== room)).slice(0, RECENT_MAX);
      return mine.concat(all.filter(v => v.k !== k)); }); }
  const forgetRoom = room => { const k = netKind(); writeRecent(all => all.filter(v => !(v.k === k && v.room === room))); };
  // Vẽ danh sách vào box: nút "🔑 ABCD · tên trò · đang chờ/đang chơi/đã xong" + ✖ quên. skip = phòng đang ở (không hiện)
  async function paintRecent(box, skip, go) {
    const list = readRecent().filter(v => v.room !== skip), tok = box._tok = (box._tok || 0) + 1;
    if (!list.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const info = await Promise.all(list.map(v => Promise.all([net.get(v.room, 'game'), net.get(v.room, 'closed')]).then(([g, c]) => c ? null : g, () => undefined))); // phòng đã xoá / đã đóng: quên
    if (box._tok !== tok) return;
    const rows = list.map((v, i) => ({ room: v.room, g: info[i] })).filter(r => { if (r.g === null) forgetRoom(r.room); return r.g; });
    box.classList.toggle('hidden', !rows.length);
    const paint = () => { if (box._tok !== tok) return window.removeEventListener('langchange', paint);
      box.innerHTML = `<div class="rcHead">${esc(t_('recentHead'))}</div><div class="rcList">` + rows.map(({ room, g }) => {
        const gi = GAME_INFO[g.play === 'online' || g.play === 'chain' || g.play === 'activity' ? g.play : 'hall'];
        const st = g.phase === 'lobby' ? 'recentLobby' : g.phase === 'final' ? 'recentEnd' : 'recentPlaying';
        return `<div class="rcItem"><button type="button" class="rcGo" data-room="${esc(room)}"><b>🔑 ${esc(room)}</b><span>${esc(t_(gi[0]))}</span><small class="rcSt ${st}">${esc(t_(st))}</small></button>` +
          `<button type="button" class="rcDel" data-del="${esc(room)}" title="${esc(t_('recentForget'))}" aria-label="${esc(t_('recentForget'))}">✖</button></div>`; }).join('') + '</div>'; };
    paint(); window.addEventListener('langchange', paint);
    box.onclick = e => { const d = e.target.closest('.rcDel'), b = e.target.closest('.rcGo');
      if (d) { forgetRoom(d.dataset.del); const it = d.closest('.rcItem'); it && it.remove(); if (!box.querySelector('.rcItem')) box.classList.add('hidden'); }
      else if (b) go(b.dataset.room); };
  }
  async function roomSwGo() {
    const code = String($('rmCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), err = $('rmErr'); err.textContent = '';
    if (!/^[A-Z0-9]{4,6}$/.test(code)) { err.textContent = t_(code ? 'codeBad' : 'enterRoom'); $('rmCode').focus(); return; }
    if (code === curRoom) { err.textContent = t_('roomSwSame'); return; }
    $('rmGo').disabled = true; let g = null;
    try { g = await net.get(code, 'game'); } catch (e) {}
    $('rmGo').disabled = false;
    if (!g) { err.textContent = t_('roomNotFound', { room: code }); $('rmCode').select(); return; }
    if (await isClosed(code)) { err.textContent = t_('roomClosed', { room: code }); forgetRoom(code); $('rmCode').select(); return; }
    $('roomModal').classList.add('hidden');
    if (leaveGuard && !leaveGuard()) return; // đang chơi: hỏi trước như nút ⬅
    leaveGuard = null; try { sessionStorage.removeItem('santa-noauto'); } catch (e) {}
    location.assign(location.pathname + '?join=' + code); // tải lại trang cho sạch listener của phòng cũ
  }
  $('rmGo').onclick = roomSwGo; $('rmNo').onclick = () => $('roomModal').classList.add('hidden');
  $('roomModal').onclick = e => { if (e.target === $('roomModal')) $('roomModal').classList.add('hidden'); };
  $('rmCode').oninput = () => { const el = $('rmCode'), v = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (el.value !== v) el.value = v; $('rmErr').textContent = ''; };
  $('rmCode').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) roomSwGo(); else if (e.key === 'Escape') $('roomModal').classList.add('hidden'); };
  let leaveGuard = null, navLeaving = false, navUndo = false; // leaveGuard(): máy C / bảng vẽ hỏi trước khi rời ván đang chơi
  // Trang chủ có 3 khung: main (Tạo phòng / nhập mã), games (chọn trò chơi), join (vào phòng: tên, đội)
  let closeChooser = () => {}; // dừng màn hình "vào phòng" đang mở (gán trong openChooser)
  function homeView(v) {
    $('hostCard').classList.toggle('hidden', v !== 'main'); $('gamesCard').classList.toggle('hidden', v !== 'games'); $('joinCard').classList.toggle('hidden', v !== 'join');
    $('home').classList.toggle('joining', v === 'join'); $('home').classList.toggle('picking', v === 'games');
    if (v !== 'join') { $('joinErr').textContent = ''; closeChooser(); }
    if (v === 'games') renderGames();
  }
  const showJoin = () => homeView('join');
  const hideJoin = () => { homeView('main'); if (net) showRecent(); };
  function navBack() {
    if (navDepth() > 0) { navLeaving = true; history.back(); return; } // popstate bên dưới vẽ lại trang trước
    const cur = document.body.dataset.screen || 'home';
    if (cur.startsWith('host') || cur === 'player' || cur === 'guide') { location.href = location.pathname; return; }
    navLeft(cur); if (cur === 'home') return hideJoin();
    history.replaceState(null, '', location.pathname); hideJoin(); show('home');
  }
  let navLeft = () => {}; // dọn dẹp khi rời trang quản trị / album (gán ở dưới)
  $('btnBackHome').onclick = navBack;
  if (params.get('room')) showJoin();
  try { net = await Net.create(); } catch (e) { alert(t_('fbError') + e.message); return; }
  // Bản online: ảnh tự thêm lưu trên Firebase (pics/...), máy khác tải ảnh theo đường dẫn
  if (net.mode === 'firebase') Santa.picLoader = ref => net.db.ref(ref).get().then(s => s.val());
  await CustomPics.useCloud(net);
  // Báo mất mạng: hiện sau 2 giây mất kết nối (bỏ qua lúc đang kết nối lần đầu); dữ liệu sẽ tự gửi lại khi có mạng
  { let everOn = false, tm = null;
    net.onConnection(on => { clearTimeout(tm);
      if (on) { everOn = true; $('netBadge').classList.add('hidden'); }
      else tm = setTimeout(() => $('netBadge').classList.remove('hidden'), everOn ? 2000 : 6000); }); }
  if (net.mode === 'local') {
    const b = $('modeBanner'); b.classList.remove('hidden');
    b.setAttribute('data-i18n', 'localMode'); I18N.apply();
  } else { // icon nhỏ cạnh tên đội / mã phòng: 🌐 Firebase thật, 🏠 Emulator trên laptop (offline)
    document.querySelectorAll('.modeIcon').forEach(el => { el.textContent = net.emu ? '🏠' : '🌐';
      el.setAttribute('data-i18n-title', net.emu ? 'modeOffline' : 'modeOnline'); el.classList.remove('hidden'); });
    I18N.apply();
  }
  const hostOwnLink = () => `<br><a class="albLink hostOwn" target="_blank" rel="noopener" href="${SITE_URL}?ref=final">${esc(t_('hostOwn'))}</a><br><button class="albLink fbOpen">${esc(t_('fbShort'))}</button><br><button class="albLink roomOther">${esc(t_('roomOther'))}</button>`;
  // Mã QR vẽ thẳng lên canvas (poster, PDF)
  function drawQr(x, url, px, py, size) {
    try { const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), s = size / (n + 4);
      x.fillStyle = '#fff'; x.fillRect(px, py, size, size); x.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(px + (c + 2) * s, py + (r + 2) * s, Math.ceil(s), Math.ceil(s)); } catch (e) {}
  }
  const qrSvg = url => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { return ''; } };
  // Sao chép chữ: clipboard API (HTTPS / localhost), nếu không được thì dùng ô chữ ẩn (trang http trong mạng LAN)
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {}
    const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return ok;
  }
  // Giữ màn hình sáng; trình duyệt tự nhả khoá khi tab ẩn đi, nên xin lại khi tab hiện lại
  let wakeWant = false;
  async function wakeLock() { wakeWant = true; try { await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (wakeWant && document.visibilityState === 'visible') wakeLock(); });

  /* ================= TRỌNG TÀI (Activity / Tam sao thất bản) =================
     Quan: máy host chỉ để tạo phòng, tắt đi thì game vẫn chạy. Đồng hồ, chia thẻ, chấm đáp án, gợi ý, chuyển lượt / bước và lưu album
     chạy trên "máy trọng tài". Máy C và mọi người chơi trong phòng đều chạy referee(), nhưng chỉ máy đang giữ rooms/<room>/judge = {id, host, at}
     mới tự làm (lead()). Quyền này gia hạn mỗi JUDGE_BEAT ms; máy C luôn được ưu tiên lấy lại; máy giữ quyền tắt / ngủ quá JUDGE_STALE ms
     thì một máy người chơi đang online nhận thay. Máy giữ quyền tự coi là hết quyền sớm hơn 2 giây để hai máy không cùng làm. */
  const JUDGE_BEAT = 2500, JUDGE_STALE = 8000;
  let curRef = null; // trọng tài của trang này (người chơi: nút Bắt đầu / Chơi lại khi không có máy C)
  function referee(room, o = {}) {
    const me = DEVICE_ID, isHost = !!o.host, fx = o.fx || {};
    const beep = (...a) => { if (fx.beep) fx.beep(...a); };
    let game = {}, players = {}, deck = null, judge = null, okAt = 0, wasLead = false, archiving = false, stopped = false;
    let chSig = '', chOffs = [], chDone = [], chAdv = '';
    let actV0 = null, actTurn = null, actOffs = [], actWord = null, actGuesses = [], actFinishing = null, actAutoTm = null, actAutoN = null, actPickTm = null, actMoreK = 0, actHintAt = '', pickV = null, moreV = null, cmdV = null, bzV = null;
    const subs = [], save = patch => net.update(room, 'game', patch);
    const actKey = w => String(w).split('|')[0].trim().toLowerCase();
    // Từ đã ra trong cả phòng (Quan, BUG-03: "Hamburger" ra lại ở ván sau): rooms/<room>/actSeen = {p: từ đã chọn để vẽ, u: từ chỉ hiện trên thẻ}.
    // Nằm ngoài game nên không mất khi đổi trò (Tam sao thất bản rồi quay lại), đổi ngôn ngữ hay đổi bộ từ; lưu mọi dạng ngôn ngữ của từ (x).
    let seen = { p: [], u: [] };
    const actForms = c => [...new Set([c.w, ...Object.values(c.x || {})].filter(Boolean).map(actKey))];
    const actOff = () => new Set([...(game.played || []), ...seen.p].map(actKey));
    const actShown = () => new Set([...(game.used || []), ...seen.u].map(actKey));
    function seenAdd(k, keys) {
      const next = [...(seen[k] || []).filter(x => !keys.includes(x)), ...keys].slice(k === 'p' ? -3000 : -1500);
      seen = { ...seen, [k]: next }; net.set(room, 'actSeen/' + k, next).catch(() => {});
    }
    const lead = () => !stopped && !roomShut && !!judge && judge.id === me && Date.now() - okAt < JUDGE_STALE - 2000;
    // 🚫 người bị chặn (FEAT-07): ngồi ngoài lượt / bước này nếu đang bị chặn, hoặc bị chặn lúc lượt / bước bắt đầu (bỏ chặn: chơi từ lượt sau)
    const benched = (id, out) => isBlk(id) || (out || []).includes(id);
    const canPlay = id => !!id && (game.ring || []).includes(id) && !benched(id, (game.turn || {}).out);
    const outNow = ring => { const o = (ring || []).filter(isBlk); return o.length ? o : null; };
    const R = { lead, stop, guesses: () => actGuesses, startAct: startActGame, startChain: startChainGame, again, finish: actFinish, next: actNextTurn, end: actEnd, cheat: actCheat, buzz: actBuzzJudge, cur: () => actCur(),
      hostAway: () => !isHost && lead() }; // người chơi đang làm trọng tài = máy C không có mặt
    async function beat() {
      if (stopped) return;
      // máy C đang ẩn (tab nền bị trình duyệt làm chậm đồng hồ) thì không giành lại quyền từ người chơi
      try { if (await net.claim(room, 'judge', { id: me, host: isHost && !document.hidden }, JUDGE_STALE)) okAt = Date.now(); } catch (e) {}
      changed();
    }
    function changed() {
      const L = lead(); if (L === wasLead) return; wasLead = L;
      if (L) { actPickTimer(); pickV != null && onPick(); moreV && onMore(); cmdV && onCmd(); actCheck(); blkCheck(); } else { clearTimeout(actPickTm); clearTimeout(actAutoTm); actAutoTm = null; }
      if (o.onLead) o.onLead(L);
    }
    function stop() { stopped = true; subs.forEach(f => f()); blkUn(); actOffs.forEach(f => f()); chOffs.forEach(f => f()); clearInterval(beatTm); clearInterval(tickTm); changed(); }
    const plist = () => Object.entries(players).filter(([, p]) => p && p.name).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.at || 0) - (b.at || 0));
    const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    // Ván xong: lưu vào album (một lần)
    function archive() {
      if (game.phase !== 'final' || game.archive || archiving || !lead() || !isSolo(game)) return; archiving = true;
      (isChain(game) ? archiveChain(room, game) : archiveAct(room, game)).then(id => save({ archive: id })).catch(e => console.warn('archive', e)).finally(() => { archiving = false; });
    }
    // Cài đặt: máy C đưa từ các ô ở phòng chờ; người chơi bấm Bắt đầu thì lấy game.cfg (máy C lưu mỗi khi đổi), không có thì mặc định
    const cfgOf = c => Object.assign({ tDesc: 60, tDraw: 60, actDraw: 90, goal: 15, both: true, hints: true, voice: true, draw: true, say: false }, game.cfg || {}, c || {});
    async function again() {
      if (isChain(game)) { await net.set(room, 'chain', null); return net.set(room, 'game', { phase: 'lobby', play: 'chain', ...(game.cfg ? { cfg: game.cfg } : {}) }); }
      await Promise.all(['act', 'stream'].map(k => net.set(room, k, null).catch(() => {})));
      return net.set(room, 'game', { phase: 'lobby', play: 'activity', ...(game.played ? { played: game.played, lang: game.lang } : {}), ...(game.hostPlay === false ? { hostPlay: false } : {}), ...(game.wl ? { wl: game.wl } : {}), ...(game.cfg ? { cfg: game.cfg } : {}) });
    }

    /* ----- Tam sao thất bản ----- */
    async function startChainGame(c) {
      const ring = plist().filter(p => p.online && !isBlk(p.id)).map(p => p.id); if (ring.length < CH_MIN) return;
      countPlay('chain'); c = cfgOf(c);
      const names = Object.fromEntries(ring.map(id => [id, String(players[id].name).slice(0, 20)]));
      const tDesc = chSecs(c.tDesc, 60), tDraw = chSecs(c.tDraw, 60);
      beep(880, 0.05);
      await net.set(room, 'chain', null);
      await net.set(room, 'game', { phase: 'chain', play: 'chain', ring, names, avs: avsOf(ring, players), steps: ring.length, step: 0, tDesc, tDraw, endsAt: net.now() + tDesc * 1000, done: 0,
        gameId: newId(), ...(game.cfg ? { cfg: game.cfg } : {}) });
    }
    // chỉ theo dõi cờ "xong" của bước đang chơi (không tải tranh / giọng nói)
    function chSync() {
      const sig = isChain(game) && game.phase === 'chain' && game.ring ? game.gameId + ':' + (game.step || 0) : '';
      if (sig === chSig) return; chSig = sig; chOffs.forEach(f => f()); chOffs = []; chDone = [];
      if (!sig) return; const s = game.step || 0;
      game.ring.forEach((pid, j) => chOffs.push(net.on(room, `chain/s${chStory(game, j, s)}/e${s}/done`, v => { chDone[j] = !!v; chainCheck(); })));
    }
    // Chuyển bước khi mọi người đã xong; hết giờ thì chờ thêm tối đa 12 giây cho máy đang gửi (tin thoại), máy mất mạng thì bỏ qua
    function chainCheck() {
      if (!lead() || !isChain(game) || game.phase !== 'chain' || !game.ring) return;
      const s = game.step || 0, key = game.gameId + ':' + s; if (chAdv === key) return;
      const k = game.ring.filter((_, j) => chDone[j]).length, skip = pid => benched(pid, game.out);
      if ((game.done || 0) !== k) save({ done: k });
      // người bị chặn không phải làm bước này (câu chuyện của họ lấy bước có nội dung gần nhất, chInput)
      const all = game.ring.every((pid, j) => chDone[j] || skip(pid)), restOff = k > 0 && game.ring.every((pid, j) => chDone[j] || skip(pid) || !(players[pid] && players[pid].online));
      if (all || restOff || (game.up && net.now() - (game.upAt || 0) > 12000)) { chAdv = key; setTimeout(() => chainNext(key), all ? 900 : restOff ? 3000 : 0); }
    }
    function chainNext(key) {
      if (!lead() || game.phase !== 'chain' || game.gameId + ':' + (game.step || 0) !== key) { if (chAdv === key) chAdv = ''; return; }
      const s = (game.step || 0) + 1, steps = game.steps || chainN(game);
      if (s >= steps) { beep(1000, 0.3); return save({ phase: 'final', sv: null, up: null, upAt: null, paused: null, remain: null }); }
      beep(880, 0.15);
      return save({ step: s, endsAt: net.now() + (s % 2 ? game.tDraw : game.tDesc) * 1000, up: null, upAt: null, paused: null, remain: null, done: 0, out: outNow(game.ring) });
    }

    /* ----- Activity ----- */
    const deckOk = () => !!(deck && Array.isArray(deck.words) && deck.words.length);
    async function deckReady() { if (game.wl && !deckOk()) deck = await net.get(room, 'deck').catch(() => null); }
    async function startActGame(c) {
      // người bị chặn vẫn có quân trên bản đồ (bỏ chặn thì chơi từ lượt sau) nhưng không tính vào số người tối thiểu
      const ring = plist().filter(p => p.online).map(p => p.id), first = ring.find(id => !isBlk(id)); if (ring.filter(id => !isBlk(id)).length < ACT_MIN) return;
      c = cfgOf(c); if (!actCardsOk(c)) return; countPlay('activity'); await deckReady();
      const names = Object.fromEntries(ring.map(id => [id, String(players[id].name).slice(0, 20)]));
      beep(880, 0.05);
      await Promise.all(['act', 'stream'].map(k => net.set(room, k, null).catch(() => {})));
      const g = { phase: 'act', play: 'activity', ring, names, avs: avsOf(ring, players), host: ring.find(id => players[id] && players[id].host) || null, pos: Object.fromEntries(ring.map(id => [id, 0])),
        goal: Math.max(5, Math.min(40, parseInt(c.goal) || 15)), tDraw: chSecs(c.actDraw, 90), both: c.both !== false, hints: c.hints !== false, voice: c.voice !== false, draw: c.draw !== false, say: c.say === true, ...(game.wl && deckOk() ? { wl: game.wl } : {}), ...(ageSel(c.age) ? { age: ageSel(c.age) } : {}),
        lang: c.lang || I18N.lang, used: [], played: game.lang === (c.lang || I18N.lang) ? (game.played || []) : [], gameId: newId(), ...(game.cfg ? { cfg: game.cfg } : {}), ...(game.hostPlay === false ? { hostPlay: false } : {}) };
      await net.set(room, 'game', g); game = g; actStartTurn(1, first);
    }
    // Thẻ: 3 từ (1, 2, 3 điểm). Từ đã được chọn để vẽ (game.played, giữ qua "Chơi lại" cùng ngôn ngữ) không bao giờ ra lại (Quan);
    // từ chỉ hiện trên thẻ mà không được chọn (game.used) thì tránh khi còn từ khác. So theo chữ hiển thị nên "fish" ở 2 cấp cũng chỉ ra 1 lần.
    function actDeal(bank, played, shown) {
      const card = new Set(), all = [1, 2, 3].flatMap(p => bank[p] || []), rnd = l => l[Math.floor(Math.random() * l.length)];
      return [1, 2, 3].map(p => {
        const lvl = bank[p] || [], ok = w => !card.has(actKey(w)) && !played.has(actKey(w));
        const tiers = [lvl.filter(w => ok(w) && !shown.has(actKey(w))), lvl.filter(ok), all.filter(w => ok(w) && !shown.has(actKey(w))), all.filter(ok), lvl.filter(w => !card.has(actKey(w))), lvl];
        const w = rnd(tiers.find(l => l.length)); card.add(actKey(w)); return { w, p };
      });
    }
    // kho từ đang dùng: bank[1|2|3] = các từ hiển thị; by = từ -> mục của bộ từ riêng (game.wl); full = kho có sẵn chưa lọc (để tìm chỉ số)
    // Lọc theo nhóm tuổi (Quan): game.age = các nhóm đã chọn -> chỉ giữ từ hợp với ít nhất một nhóm (từ không ghi tuổi luôn được giữ)
    function actBank() {
      const fits = (a, b) => actAgeOk(game.age, a, b);
      if (game.wl && deckOk()) {
        const L = game.lang, mk = f => { const bank = { 1: [], 2: [], 3: [] }, by = new Map();
          for (const e of deck.words) { if (!f(e.a, e.b)) continue; const w = e.w[L] || e.w.en || Object.values(e.w)[0]; if (w && !by.has(w)) { by.set(w, e); (bank[e.p] || bank[2]).push(w); } }
          return { bank, by }; };
        const r = mk(fits); return actBankN(r.bank) >= ACT_AGE_MIN ? r : mk(() => true);
      }
      const full = (window.ACT_WORDS || {})[game.lang] || window.ACT_WORDS.en, A = window.ACT_AGES || {};
      const bank = Object.fromEntries([1, 2, 3].map(p => [p, (full[p] || []).filter((_, i) => fits((A[p] || [])[i]))]));
      return { bank: actBankN(bank) >= ACT_AGE_MIN ? bank : full, full };
    }
    function actNewCard() {
      // Bộ từ riêng (game.wl, từ file YAML): mỗi mục có từ + lời giải thích ở từng ngôn ngữ; h = chủ đề + lời giải thích cho gợi ý dần
      const { bank, by, full } = actBank();
      if (by) {
        return actDeal(bank, actOff(), actShown()).map(c => {
          const e = by.get(c.w); return { ...c, x: { ...e.w }, h: { cat: e.cat || null, tip: e.d || null }, ...(e.a ? { a: e.a } : {}), ...(e.b ? { b: e.b } : {}) }; });
      }
      // x = cùng từ đó trong mọi ngôn ngữ (kho từ các ngôn ngữ xếp cùng thứ tự), để người chơi đoán bằng ngôn ngữ nào cũng được
      return actDeal(bank, actOff(), actShown()).map(e => {
        const q = [1, 2, 3].find(l => (full[l] || []).includes(e.w)); if (!q) return e;
        const i = full[q].indexOf(e.w), a = ((window.ACT_AGES || {})[q] || [])[i]; return { ...e, x: actTrans(q, i), ...(a ? { a } : {}) }; });
    }
    // chồng "Thẻ mới" (Quan): còn bao nhiêu thẻ chưa lộ mặt = số từ chưa ra ở cấp ít từ nhất (mỗi thẻ có 1 từ mỗi cấp)
    function actLeft(used) {
      const { bank } = actBank(), off = new Set([...actOff(), ...used.map(actKey)]);
      const n = p => new Set((bank[p] || []).map(actKey).filter(k => !off.has(k))).size;
      // lọc theo tuổi làm các cấp lệch nhau (thẻ lấy bù từ cấp khác): đếm theo tổng số từ còn lại
      return ageSel(game.age) ? Math.floor((n(1) + n(2) + n(3)) / 3) : Math.min(...[1, 2, 3].map(n));
    }
    // chồng "Đã dùng" (Quan): act/pile/<key> = {n, k, by, st: 'skip' (đổi thẻ) | 'play' (đã vẽ, pick = từ đã chọn), c: [{w, p}], at}
    const actPileC = c => c.map(x => ({ w: x.w, p: x.p, ...(x.a ? { a: x.a } : {}), ...(x.b ? { b: x.b } : {}) }));
    const actToPile = (n, k, st, c, more) => net.set(room, `act/pile/t${n}k${k}`, { n, k, st, c: actPileC(c), at: net.now(), ...more }).catch(() => {});
    const actUsed = c => { seenAdd('u', c.flatMap(actForms)); return [...(game.used || []), ...c.map(x => actKey(x.w))].slice(-200); };
    async function actStartTurn(n, drawer) {
      await deckReady();
      const c = actNewCard(), used = actUsed(c), left = actLeft(used);
      await net.set(room, `act/t${n}/w`, { c, left });
      await net.set(room, 'stream/act', null).catch(() => {});
      if (n > 1) net.set(room, `act/t${n - 1}/sc`, null).catch(() => {}); // tiếng nói trực tiếp của lượt trước (đoạn hoàn chỉnh vẫn ở v/)
      await save({ turn: { n, drawer, state: 'card', at: net.now(), left, out: outNow(game.ring) }, used });
    }
    // Rút thẻ khác (Quan): người vẽ chạm vào chồng bài -> act/t<n>/more = {k, side}; trọng tài chia thẻ mới (k = số lần rút lại),
    // từ của thẻ cũ đã vào game.used nên thẻ mới tránh chúng. Đồng hồ tự chọn 30 giây tính lại từ đầu.
    async function actRedraw(n, v) {
      const t = game.turn || {}, k = +v.k || 0;
      if (!lead() || game.phase !== 'act' || t.n !== n || t.state !== 'card' || !actWord || k <= (actWord.k || 0) || k <= actMoreK) return;
      // thẻ mới luôn rút từ chồng "Thẻ mới" (trái); thẻ cũ trượt sang chồng "Đã dùng" (phải), prev = thẻ cũ cho hoạt ảnh trên máy người vẽ
      actMoreK = k; await deckReady();
      const side = 'L', old = actWord.c, c = actNewCard(), used = actUsed(c), left = actLeft(used);
      await net.set(room, `act/t${n}/w`, { c, k, side, left, prev: actPileC(old) });
      actToPile(n, actWord.k || 0, 'skip', old, { by: t.drawer });
      const u = game.turn || {}; if (u.n !== n || u.state !== 'card') return;
      await save({ turn: { ...u, redraw: k, side, left }, used });
      actPickTimer();
    }
    // người vẽ không chọn thẻ sau 30 giây: tự lấy từ 2 điểm
    function actPickTimer() {
      clearTimeout(actPickTm); const t = game.turn || {}, n = t.n;
      if (lead() && game.phase === 'act' && t.state === 'card') actPickTm = setTimeout(() => { const u = game.turn || {}; if (lead() && u.n === n && u.state === 'card') net.set(room, `act/t${n}/pick`, 1); }, 30000);
    }
    // pick = số thứ tự từ (vẽ), hoặc {i, m: 'voice'} khi người rút thẻ chọn 🎤 tả bằng lời (Quan)
    const onPick = () => { const v = pickV; actPicked(actTurn, v && typeof v === 'object' ? +v.i : +v, actModeOf(game, v)); };
    const onMore = () => actRedraw(actTurn, moreV);
    // người vẽ tự bấm "Vẽ xong" (chọn người) hoặc "Bỏ qua" trên máy của mình
    function onCmd() { const t = game.turn || {}, v = cmdV; if (!v || !lead() || t.n !== actTurn || t.state !== 'draw') return;
      if (v.k === 'bzOk' || v.k === 'bzNo') return actBuzzJudge(v.k === 'bzOk');
      if (v.k === 'skip') actFinish(null, true); else if (v.k === 'ok' && v.by !== t.drawer && canPlay(v.by)) actFinish(v.by); }
    // lượt mới: theo dõi thẻ đã chọn và các lượt đoán của lượt đó (mọi máy, để máy nào nhận làm trọng tài cũng có sẵn)
    function actSync() {
      const n = isAct(game) && game.phase === 'act' && game.turn ? game.turn.n : null;
      if (n === actTurn) { if (n && (game.turn || {}).state === 'card' && !actPickTm) actPickTimer(); return; }
      actTurn = n; actOffs.forEach(f => f()); actOffs = []; actWord = null; actGuesses = []; actFinishing = null; pickV = moreV = cmdV = bzV = null; actMoreK = 0; actV0 = null;
      clearTimeout(actPickTm); actPickTm = null; clearTimeout(actAutoTm); actAutoTm = null;
      if (!n) return;
      actOffs.push(net.on(room, `act/t${n}/w`, v => { if (v && v.c) { actWord = v; actCheck(); } }));
      // lượt tả bằng lời: lúc người tả gửi đoạn đầu tiên (đồng hồ điểm của người đoán chạy từ đây, Quan)
      // đồng hồ điểm lượt nói: từ lúc người đoán nghe được tiếng đầu tiên = đoạn đầu tiên gửi xong, hoặc sớm hơn khi tiếng đi trực tiếp (sc)
      let v0c = null, v0s = null; const v0 = () => { const a = [v0c, v0s].filter(Boolean); actV0 = a.length ? Math.min(...a) : null; };
      actOffs.push(net.on(room, `act/t${n}/v`, v => { const a = Object.values(v || {}).map(m => m && m.at).filter(Boolean); v0c = a.length ? Math.min(...a) : null; v0(); }));
      actOffs.push(net.on(room, `act/t${n}/sc`, v => { const a = Object.values(v || {}).map(m => m && m.at).filter(Boolean); v0s = a.length ? Math.min(...a) : null; v0(); }));
      actOffs.push(net.on(room, `act/t${n}/pick`, v => { pickV = v; if (v != null) onPick(); }));
      actOffs.push(net.on(room, `act/t${n}/more`, v => { moreV = v; if (v) onMore(); }));
      actOffs.push(net.on(room, `act/t${n}/cmd`, v => { cmdV = v; onCmd(); }));
      actOffs.push(net.on(room, `act/t${n}/bz`, v => { bzV = v; actBuzzCheck(); }));
      actOffs.push(net.on(room, `act/t${n}/g`, v => { actGuesses = Object.entries(v || {}).map(([k, m]) => ({ k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0)); actCheck(); if (o.onGuesses) o.onGuesses(); }));
      actPickTimer();
    }
    const actCur = () => { const t = game.turn || {}; return actWord && t.pick != null && actWord.c[t.pick]; };
    function actPicked(n, i, mode) {
      const t = game.turn || {}; if (!lead() || game.phase !== 'act' || t.n !== n || t.state !== 'card' || !actWord || !actWord.c[i]) return;
      clearTimeout(actPickTm); seenAdd('p', actForms(actWord.c[i]));
      beep(880, 0.15); save({ played: [...(game.played || []), actKey(actWord.c[i].w)].slice(-500), turn: { ...t, state: 'draw', pick: i, mode: mode || null, pickAt: net.now(), pts: actWord.c[i].p, endsAt: net.now() + (game.tDraw || 90) * 1000 } });
    }
    // 🙋 Giành quyền trả lời bằng giọng nói (Quan, cho bé chưa biết gõ): người đoán bấm 🙋 -> act/t<n>/bz/<k> = {by, at}.
    // Trọng tài lấy lượt bấm sớm nhất hợp lệ (sau lần chấm trước, không bị cấm), dừng đồng hồ: turn.buzz = {by, at}, paused.
    // Bé nói to đáp án; chủ phòng (R.buzz) hoặc người vẽ (cmd bzOk / bzNo) chấm. Sai: chạy tiếp, bé đó chờ ACT_BZ_BAN mới bấm lại.
    function actBuzzCheck() {
      const t = game.turn || {}; if (!lead() || game.say !== true || game.phase !== 'act' || t.state !== 'draw' || t.paused || t.buzz || actFinishing === t.n) return;
      const since = t.bzLast || t.pickAt || 0, ban = t.bzBan || {}, now = net.now();
      const b = Object.values(bzV || {}).filter(x => x && x.at > since && x.by !== t.drawer && canPlay(x.by) && !((ban[x.by] || 0) > x.at))
        .sort((a, c) => a.at - c.at)[0];
      if (!b) return;
      beep(990, 0.25);
      save({ turn: { ...t, buzz: { by: b.by, at: b.at }, paused: true, remain: Math.max(0, t.endsAt - now) } });
    }
    function actBuzzJudge(ok) {
      const t = game.turn || {}; if (game.phase !== 'act' || t.state !== 'draw' || !t.buzz) return;
      if (ok) return actFinish(t.buzz.by);
      const now = net.now(); beep(330, 0.4);
      save({ turn: { ...t, buzz: null, paused: null, remain: null, endsAt: now + (t.remain || 0), bzLast: now, bzBan: { ...(t.bzBan || {}), [t.buzz.by]: now + ACT_BZ_BAN } } });
    }
    // lúc người thắng gõ đáp án đúng (lượt đoán khớp gần nhất); không có thì là bây giờ (người vẽ chấm tay)
    function actWinAt(id) {
      const bz = (game.turn || {}).buzz; if (bz && bz.by === id) return bz.at;
      const cur = actCur(), m = cur && actGuesses.filter(g => g.by === id && actMatch(g.text, actForms(cur))).pop();
      const v = !m && actGuesses.filter(g => g.by === id && g.voice).pop(); // 🙋 trả lời bằng giọng nói: tính từ lúc gửi
      return m && m.at ? m.at : v && v.at ? v.at : net.now();
    }
    function actCheck() {
      const t = game.turn || {}, cur = actCur(); if (!lead() || t.state !== 'draw' || !cur) return;
      const hit = actGuesses.find(g => g.by !== t.drawer && canPlay(g.by) && actMatch(g.text, actForms(cur)));
      if (hit && !t.buzz) actFinish(hit.by);
    }
    // Gợi ý dần (Quan, tuỳ chọn game.hints): trọng tài ghi chủ đề / câu gợi ý vào turn khi tới 1/3 và 2/3 thời gian, điểm của lượt bớt theo
    function actGiveHint(st) {
      const t = game.turn || {}, cur = actCur(), key = game.gameId + ':' + t.n + ':' + st; if (!lead() || !cur || actHintAt === key || actFinishing === t.n) return; actHintAt = key;
      const h = actHintOf(game.lang, cur); if (!h) return;
      // bộ từ riêng có thể thiếu chủ đề / lời giải thích: bỏ bậc đó, không trừ điểm
      const tip = st >= 2 ? h.tip : null, given = (h.cat ? 1 : 0) + (tip ? 1 : 0);
      if (!given || (st >= 2 && !tip && t.hint)) return;
      beep(660, 0.12);
      save({ turn: { ...t, hint: st, cat: h.cat || null, tip, tips: tip ? h.tips || null : null, pts: actHintPts(cur.p, given) } });
    }
    // Máy C bấm tay (chấm người đoán / bỏ qua / kết thúc) cũng đi qua đây, kể cả khi lúc đó máy C chưa lấy lại quyền trọng tài
    function actFinish(winner, skip, cheat, blk) {
      const t = game.turn || {}; if (game.phase !== 'act' || t.state !== 'draw' || actFinishing === t.n) return; actFinishing = t.n;
      if (t.mode === 'voice') setTimeout(() => net.set(room, `act/t${t.n}/sc`, null).catch(() => {}), 8000); // mẩu nghe trực tiếp không cần giữ
      const cur = actCur(), card = (cur && cur.p) || t.pts || 0, pos = { ...(game.pos || {}) }, moved = {};
      // Tính điểm (Quan, để 2 người chơi không luôn bằng điểm): người vẽ luôn được trọn điểm của thẻ; người đoán được trọn điểm
      // nếu đúng trong ACT_FULL_MS đầu, sau đó ít dần theo thời gian (không quá người vẽ, ít nhất 1). Hết giờ / bỏ qua: không ai được, không trừ.
      const pts = winner ? actGuessPts(game, t, actWinAt(winner), card, t.mode === 'voice' ? actV0 || Infinity : null) : card, dp = winner && game.both !== false ? card : 0;
      if (winner) { moved[winner] = pts; if (dp) moved[t.drawer] = (moved[t.drawer] || 0) + dp; }
      const from = {}; for (const id of Object.keys(moved)) from[id] = pos[id] || 0; // để trọng tài huỷ lượt (ăn gian) trả quân về chỗ cũ
      for (const [id, d] of Object.entries(moved)) pos[id] = Math.max(0, Math.min(game.goal, (pos[id] || 0) + d));
      const champ = Object.keys(pos).filter(id => pos[id] >= game.goal);
      if (winner) { beep(1000, 0.3); if (fx.cheer) fx.cheer(); } else beep(cheat ? 300 : 440, 0.6);
      const got = winner ? (t.buzz && t.buzz.by === winner ? { voice: true } : actGot(actGuesses, winner, cur, game.lang)) : null;
      if (actWord) actToPile(t.n, actWord.k || 0, 'play', actWord.c, { by: t.drawer, pick: t.pick, ...(winner ? {} : { miss: true }), ...(t.mode === 'voice' ? { mode: 'voice' } : {}) });
      const wx = cur ? actWx(cur, game.lang) : null;
      net.set(room, `act/t${t.n}/res`, { drawer: t.drawer, word: cur ? cur.w.split('|')[0] : '?', wx, pts, hint: t.hint || null, winner: winner || null, skip: skip ? true : null, cheat: cheat ? true : null, blk: blk ? true : null, card, dp: dp || null, got, mode: t.mode || null }).catch(() => {});
      save({ pos, champ: champ.length ? champ : null, turn: { ...t, state: 'done', paused: null, winner: winner || null, skip: !winner && skip ? true : null, cheat: cheat ? true : null, blk: blk ? true : null, buzz: null, card, dp: dp || null, gpts: winner ? pts : null, word: cur ? cur.w.split('|')[0] : '?', wx, got, moved, from, doneAt: blk ? net.now() - ACT_NEXT_MS + 4000 : net.now() } }); // 🚫 lượt bị chặn: sang lượt sau sau 4 giây
    }
    // Báo ăn gian (Quan): chủ phòng là trọng tài, thấy người vẽ viết chữ lên tranh (hay gian lận kiểu khác) thì huỷ lượt.
    // Đang vẽ: kết thúc lượt, không ai được điểm. Đã có người đoán đúng: lấy lại điểm của người vẽ và người đoán, quân lùi về chỗ cũ.
    // Lượt vẫn mất (sang người kế tiếp như bình thường). Chỉ máy C gọi; giống chấm tay, không cần đang giữ quyền trọng tài.
    function actCheat() {
      const t = game.turn || {}; if (!isAct(game) || game.phase !== 'act' || t.cheat) return;
      if (t.state === 'draw') return actFinish(null, false, true);
      if (t.state !== 'done' || !t.winner) return;
      const pos = { ...(game.pos || {}) };
      for (const [id, d] of Object.entries(t.moved || {})) pos[id] = t.from && t.from[id] != null ? t.from[id] : Math.max(0, (pos[id] || 0) - d);
      const champ = Object.keys(pos).filter(id => pos[id] >= game.goal);
      clearTimeout(actAutoTm); actAutoTm = null; beep(300, 0.6);
      net.update(room, `act/t${t.n}/res`, { winner: null, cheat: true, cheatW: t.winner, pts: 0, dp: null, got: null }).catch(() => {});
      save({ pos, champ: champ.length ? champ : null, turn: { ...t, winner: null, cheat: true, cheatW: t.winner, gpts: null, dp: null, got: null, moved: {}, doneAt: net.now() } });
    }
    function actNextTurn() {
      // khoá theo ván + lượt: sau "Chơi lại" lượt 1 của ván mới không bị chặn vì ván cũ đã từng sang lượt từ lượt 1
      const t = game.turn || {}, key = game.gameId + ':' + t.n; if (game.phase !== 'act' || t.state !== 'done' || actAutoN === key) return; actAutoN = key;
      if (game.champ) return save({ phase: 'final' });
      save({ turn: { ...t, go: net.now() } }); // đếm ngược trên mọi máy dừng ngay, không chờ chia thẻ mới
      const ring = game.ring, k = ring.indexOf(t.drawer);
      let nx = ring[(k + 1) % ring.length];
      // người kế tiếp đang online và không bị chặn; không có thì người không bị chặn kế tiếp
      const nxt = f => { for (let j = 1; j <= ring.length; j++) { const id = ring[(k + j) % ring.length]; if (f(id)) return id; } return null; };
      nx = nxt(id => !isBlk(id) && players[id] && players[id].online) || nxt(id => !isBlk(id)) || nx;
      actStartTurn((t.n || 0) + 1, nx);
    }
    // tự sang lượt sau ACT_NEXT_MS sau khi lộ đáp án (tính từ turn.doneAt = giờ máy chủ, nên mọi máy đếm ngược giống nhau
    // và máy mới nhận làm trọng tài không chờ lại từ đầu)
    function actAuto() {
      const t = game.turn || {};
      if (!lead() || !isAct(game) || game.phase !== 'act' || t.state !== 'done' || actAutoTm) return;
      actAutoTm = setTimeout(() => { actAutoTm = null; const u = game.turn || {}; if (u.n === t.n && u.doneAt !== t.doneAt) return actAuto(); if (lead() && u.n === t.n && u.state === 'done' && game.phase === 'act') actNextTurn(); },
        Math.max(0, (t.doneAt || net.now()) + ACT_NEXT_MS - net.now()));
    }
    // Kết thúc sớm (máy C): lượt đang dở không tính, ai dẫn đầu bàn cờ lúc này thì thắng (hòa thì cùng thắng)
    function actEnd() {
      const t = game.turn || {}; if (!isAct(game) || game.phase !== 'act') return;
      actFinishing = t.n; clearTimeout(actAutoTm); actAutoTm = null; clearTimeout(actPickTm);
      const pos = game.pos || {}, who = (game.ring || []).filter(id => !isBlk(id)), top = Math.max(0, ...who.map(id => pos[id] || 0));
      const champ = top > 0 ? who.filter(id => (pos[id] || 0) === top) : null;
      beep(660, 0.3); return save({ phase: 'final', champ, ended: true, turn: t.state === 'done' ? t : { ...t, paused: null } });
    }
    // Hết giờ (Quan: Lilly gõ đúng "tornado" mà không được tính). Máy trọng tài vừa thức dậy / vừa nhận quyền có thể thấy đồng hồ
    // hết giờ trước khi lượt đoán (và lệnh "đoán đúng" của máy người vẽ) kịp về, nên lượt bị chấm "không ai đoán được".
    // Vì vậy trước khi chấm hết giờ, đọc lại lượt đoán / lệnh từ máy chủ; ai gõ đúng trước khi hết giờ (+ACT_LATE) vẫn được tính.
    const ACT_LATE = 2000;
    let actUpN = null;
    async function actTimeUp(n) {
      if (actUpN === n || actFinishing === n) return; actUpN = n;
      const wait = p => Promise.race([p, new Promise(r => setTimeout(() => r(undefined), 5000))]).catch(() => undefined);
      const [g, cmd, w] = await Promise.all([wait(net.get(room, `act/t${n}/g`)), wait(net.get(room, `act/t${n}/cmd`)), actWord ? null : wait(net.get(room, `act/t${n}/w`))]);
      const t = game.turn || {};
      if (!lead() || game.phase !== 'act' || t.n !== n || t.state !== 'draw' || t.paused || actFinishing === n) { actUpN = null; return; }
      if (w && w.c && !actWord) actWord = w;
      if (g) actGuesses = Object.entries(g).map(([k, m]) => ({ k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0));
      const end = (t.endsAt || 0) + ACT_LATE, ok = id => id && id !== t.drawer && canPlay(id);
      if (cmd && cmd.k === 'ok' && ok(cmd.by) && (cmd.at || 0) <= end) return actFinish(cmd.by);
      if (cmd && cmd.k === 'skip' && (cmd.at || 0) <= end) return actFinish(null, true);
      const cur = actCur(), hit = cur && actGuesses.find(m => ok(m.by) && (m.at || 0) <= end && actMatch(m.text, actForms(cur)));
      actFinish(hit ? hit.by : null);
    }
    // đồng hồ: hết giờ, gợi ý dần
    const tickTm = setInterval(() => {
      if (!lead()) return;
      if (isChain(game) && game.phase === 'chain' && !game.paused && !game.up && game.endsAt - net.now() <= 0) { beep(440, 0.6); save({ up: true, upAt: net.now() }); }
      chainCheck(); actAuto();
      const t = game.turn || {}; if (!isAct(game) || game.phase !== 'act' || t.state !== 'draw' || t.paused) return;
      const left = t.endsAt - net.now();
      if (game.hints && left > 0) { const st = actHintStage(game, t, net.now()); if (st > (t.hint || 0)) actGiveHint(st); }
      if (left <= 0) actTimeUp(t.n);
    }, 250);
    // 🚫 vừa chặn người đang vẽ / tả: lượt kết thúc ngay, không ai được điểm; đang chọn thẻ: thẻ vào chồng "Đã dùng", sang người kế tiếp.
    // Người đang giành quyền trả lời 🙋 bị chặn: huỷ lượt trả lời đó, đồng hồ chạy tiếp
    function blkCheck() {
      const t = game.turn || {}; if (!lead() || !isAct(game) || game.phase !== 'act' || actFinishing === t.n) return;
      if (isBlk(t.drawer) && t.state === 'draw') return actFinish(null, false, false, true);
      if (isBlk(t.drawer) && t.state === 'card') { actFinishing = t.n; clearTimeout(actPickTm);
        if (actWord) actToPile(t.n, actWord.k || 0, 'skip', actWord.c, { by: t.drawer });
        return save({ turn: { ...t, state: 'done', blk: true, winner: null, word: null, doneAt: net.now() - ACT_NEXT_MS + 4000 } }); }
      if (t.state === 'draw' && t.buzz && isBlk(t.buzz.by)) { const now = net.now(); save({ turn: { ...t, buzz: null, paused: null, remain: null, endsAt: now + (t.remain || 0), bzLast: now } }); }
    }
    const blkUn = watchBlocked(room, () => { blkCheck(); chainCheck(); });
    subs.push(net.on(room, 'judge', v => { judge = v; changed(); }));
    subs.push(net.on(room, 'actSeen', v => { seen = { p: (v && v.p) || [], u: (v && v.u) || [] }; }));
    subs.push(net.on(room, 'players', v => { players = v || {}; chainCheck(); }));
    subs.push(net.on(room, 'game', v => { game = v || {}; if (game.phase === 'lobby') deck = null; actSync(); chSync(); actAuto(); chainCheck(); archive(); actBuzzCheck(); blkCheck(); }));
    const beatTm = o.watch ? null : setInterval(beat, JUDGE_BEAT); if (!o.watch) beat(); // khán giả: chỉ xem, không nhận làm trọng tài
    return R;
  }

  /* ================= MÁY DẪN (C) ================= */
  async function startHost(room, resume, watch, play, pin) {
    // pin = PIN 4 số người dẫn đặt khi tạo phòng (FEAT-06); mở lại phòng (resume) thì hostPinOk hỏi PIN nếu máy này chưa biết
    // watch = khán giả: chỉ xem như máy C, không điều khiển, không ghi dữ liệu, không dùng micro
    let game = {}, teams = {}, drawings = {}, streams = {}, beepCtx = null, archiving = false;
    const meter = new Applause();
    if (!resume) {
      const n = I18N.teamNameCount(), idx = [...Array(n).keys()].sort(() => Math.random() - 0.5);
      const tm = Object.fromEntries(ALL_TEAMS.map((t, i) => [t, { nameIdx: idx[i % n] }]));
      const ph = pin ? pinHash(room, pin) : null;
      await net.set(room, '', { created: net.now(), ...(ph ? { pin: ph } : {}), game: { phase: 'lobby', teamCount: 2, scores: zeroScores(2), ...(['online', 'chain', 'activity'].includes(play) ? { play } : {}), ...(hostPlayOff() ? { hostPlay: false } : {}) }, teams: tm, ...(REF ? { ref: REF } : {}) });
      if (ph) savePin(room, ph, pin);
    }
    if (watch) {
      if (await roomGone(room)) return deadLink(room);
      (history.state && history.state.scr === 'host' || new URLSearchParams(location.search).get('watch') ? navSet : navPush)('host', '?watch=' + room); document.body.classList.add('spectator'); $('watchBadge').classList.remove('hidden');
    } else {
      if (resume && await roomGone(room)) { forgetHost(room); return deadLink(room); }
      if (resume && !(await hostPinOk(room))) return; // 🔒 chỉ ai biết PIN mới thành người dẫn (FEAT-06)
      rememberHost(room); // trang chủ hiện nút "Quay lại phòng" (Quan)
      (history.state && history.state.scr === 'host' || new URLSearchParams(location.search).get('host') ? navSet : navPush)('host', '?host=' + room);
      net.presence(room, 'host/online'); // để trang quản trị biết phòng đang có người
      net.set(room, 'seen', net.now()).catch(() => {}); // lần dùng cuối: phòng không 📌 lưu tự xoá sau KEEP_HOURS
      if (!resume) setTimeout(() => cleanupRooms().catch(() => {}), 3000); // dọn phòng cũ hết hạn (không chặn ván mới)
    }
    $('roomCode').textContent = room;
    { const mp = !watch && myPin(room), chip = $('pinChip'); let tm = 0; // 🔒 xem lại PIN (chỉ máy đã biết PIN; máy C hay chiếu lên màn lớn nên chỉ hiện 4 giây)
      chip.classList.toggle('hidden', !(mp && mp.p)); chip.textContent = '🔒';
      chip.onclick = () => { clearTimeout(tm); if (chip.textContent !== '🔒') { chip.textContent = '🔒'; return; }
        chip.textContent = '🔒 ' + mp.p; tm = setTimeout(() => { chip.textContent = '🔒'; }, 4000); }; }
    // ⬅ Trang chủ: phòng vẫn mở (máy vẽ vẫn nối), tải lại trang để bỏ mọi listener; đang chơi thì hỏi trước
    leaveGuard = () => watch || !game.phase || game.phase === 'lobby' || game.phase === 'final' || confirm(t_('leaveConfirm'));
    $('btnHome').onclick = () => { if (leaveGuard()) { leaveGuard = null; navBack(); } };
    watchClosed(room, !watch);
    // 🚪 Đóng phòng: hỏi một lần, rồi mọi máy trong phòng thấy thông báo kết thúc (watchClosed)
    $('btnCloseRoom').onclick = () => { if (watch || roomShut || !confirm(t_('closeRoomQ', { room }))) return;
      net.update(room, '', { closed: { at: net.now() }, judge: null }).catch(e => alert(e.message)); };
    const joinUrl = t => Net.shareUrl(`room=${room}&team=${t}`);
    for (const t of ALL_TEAMS) { const a = $('link' + t), url = joinUrl(t); a.href = a.textContent = url; $('qr' + t).innerHTML = qrSvg(url); $('qr' + t).onclick = () => window.open(url, '_blank'); $('qr' + t).title = url; }
    // Chơi online: link / QR riêng cho máy gợi ý của từng đội (thấy hình mẫu, gửi chữ / giọng nói)
    const guideUrl = t => Net.shareUrl(`room=${room}&team=${t}&role=guide`), roomUrl = Net.shareUrl(`join=${room}`);
    for (const t of ALL_TEAMS) { const a = $('glink' + t), url = guideUrl(t); a.href = a.textContent = url; $('gqr' + t).innerHTML = qrSvg(url); $('gqr' + t).onclick = () => window.open(url, '_blank'); $('gqr' + t).title = url; }
    // Mời người chơi ở xa (Quan): một link chung (người chơi tự chọn đội + vai) và lời mời có sẵn mọi link, sao chép hoặc chia sẻ một lần
    const teamInvite = t => isOnline(game) ? `${teamName(teams, t)}\n${t_('drawerLbl')}: ${joinUrl(t)}\n${t_('guideLbl')}: ${guideUrl(t)}` : `${teamName(teams, t)}: ${joinUrl(t)}`;
    // Nút Mời có ở mọi trò (Quan): online = link chung + link từng đội; tại chỗ = link từng iPad; Tam sao / Activity = một link chung
    const inviteText = only => isSolo(game) ? [t_('inviteHeadRoom', { room }), t_('inviteSolo', { url: roomUrl, code: room })].join('\n\n')
      : [t_(isOnline(game) ? 'inviteHead' : 'inviteHeadRoom', { room }), only ? teamInvite(only) : t_(isOnline(game) ? 'inviteAll' : 'inviteAllHall', { url: roomUrl }), ...(only ? [] : teamsOf(game).map(teamInvite))].join('\n\n');
    const copied = (ok, el) => { const m = $('qrCopied'); if (el) { const o = el.textContent; el.textContent = ok ? t_('copied') : t_('copyFail'); setTimeout(() => { el.textContent = o; }, 1800); return; }
      m.textContent = ok ? t_('copied') : t_('copyFail'); setTimeout(() => { m.textContent = ''; }, 2500); };
    $('btnInvite').onclick = () => {
      $('qrModalTitle').textContent = t_('inviteTitle'); $('qrModalHint').textContent = t_(isSolo(game) ? 'inviteHintSolo' : isOnline(game) ? 'inviteHint' : 'inviteHintHall', { room });
      $('qrModalCode').innerHTML = qrSvg(roomUrl); $('qrModalLink').href = $('qrModalLink').textContent = roomUrl;
      $('qrModalActs').classList.remove('hidden'); $('qrShare').classList.toggle('hidden', !navigator.share); $('qrModal').classList.remove('hidden');
    };
    $('qrCopy').onclick = async () => copied(await copyText(inviteText()));
    $('qrShare').onclick = () => navigator.share({ title: 'Santa Picasso', text: inviteText() }).catch(() => {});
    document.querySelectorAll('.copyTeam').forEach(b => b.onclick = async () => {
      const txt = inviteText(b.dataset.team);
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ title: 'Santa Picasso', text: txt }).catch(() => {});
      copied(await copyText(txt), b); });
    // Nút "Vào lại" khi đang chơi: QR + link tự vào phòng
    const rejoinTeam = t => {
      // Mã dùng một lần: chỉ QR này mới thay được máy vẽ đang online của đội (iPad hỏng / đứng)
      const tok = Math.random().toString(36).slice(2, 10);
      if (!watch) net.set(room, `teams/${t}/swap`, tok);
      const url = joinUrl(t) + '&auto=1&swap=' + tok;
      $('qrModalTitle').textContent = t_('rejoinTitle', { team: teamName(teams, t) }); $('qrModalHint').textContent = t_('rejoinHint');
      $('qrModalCode').innerHTML = qrSvg(url); $('qrModalLink').href = $('qrModalLink').textContent = url;
      $('qrModal').classList.remove('hidden');
    };
    document.querySelectorAll('.qrBtn').forEach(b => b.onclick = () => rejoinTeam(b.dataset.team));
    // 📱 Mời vào lại (Quan: máy người chơi bị lỗi). Trò chia đội: QR thay máy vẽ của đội.
    // Tam sao thất bản / Activity: QR một lần ?join=&as=<mã máy cũ>&swap=<mã> cho máy mới nhận lại chỗ của người chơi
    // (tên, avatar, điểm, lượt); máy cũ nếu sống lại thì bị đẩy ra (players/<id>/gen)
    const rejoinPlayer = pid => {
      const tok = Math.random().toString(36).slice(2, 10), p = players[pid] || {};
      if (!watch) net.update(room, `players/${pid}`, { swap: tok });
      const url = Net.shareUrl(`join=${room}&as=${encodeURIComponent(pid)}&swap=${tok}`);
      $('qrModalTitle').textContent = t_('rjPTitle', { name: (p.av ? p.av + ' ' : '') + (p.name || chName(game, pid)) }); $('qrModalHint').textContent = t_('rjPHint');
      $('qrModalCode').innerHTML = qrSvg(url); $('qrModalLink').href = $('qrModalLink').textContent = url;
      $('qrModal').classList.remove('hidden');
    };
    const rjPaint = () => {
      if ($('rjModal').classList.contains('hidden')) return;
      let rows;
      if (isSolo(game)) {
        const ids = game.phase && game.phase !== 'lobby' && game.ring ? game.ring : plist().map(p => p.id);
        rows = ids.filter(id => id !== DEVICE_ID && players[id] && !players[id].host).map(id => { const p = players[id];
          return `<button class="rjRow${p.online ? ' on' : ''}" data-p="${esc(id)}" style="--c:${chColor(game, id)}"><i></i><span class="rjAv">${esc(p.av || chAv(game, id))}</span><b>${esc(p.name || chName(game, id))}</b><small>${esc(t_(p.online ? 'rjOn' : 'rjOff'))}</small><span class="rjGo">📱</span></button>`; });
      } else rows = teamsOf(game).map(t => { const tm = teams[t] || {};
        return `<button class="rjRow${tm.online ? ' on' : ''}" data-t="${t}" style="--c:var(--${t})"><i></i><b>${esc(teamName(teams, t))}</b><small>${esc(t_(tm.online ? 'rjOn' : 'rjOff'))}</small><span class="rjGo">📱</span></button>`; });
      $('rjHint').textContent = t_(isSolo(game) ? 'rjHintSolo' : 'rjHintTeam');
      const html = rows.length ? rows.join('') : `<p class="chEmpty">${esc(t_('rjNone'))}</p>`;
      if ($('rjList').dataset.h !== html) { $('rjList').dataset.h = html; $('rjList').innerHTML = html; }
    };
    // 👥 Người chơi: trạng thái + chặn / bỏ chặn (Quan, FEAT-07). Chỉ máy chủ phòng (không phải khán giả); không chặn được chủ phòng.
    // Trạng thái: 🎮 người chơi · 🚫 bị chặn (xem như khán giả) · ⏳ vừa bỏ chặn, chơi từ lượt / bước sau · 👀 khán giả (vào sau khi ván đã bắt đầu)
    // Vẽ mù (trò chia đội): người chơi = máy vẽ của đội (teams/<t>/device, tên teams/<t>/who) và máy gợi ý (teams/<t>/guides/<máy>, tên gwho)
    const teamWho = id => { for (const t of teamsOf(game)) { const tm = teams[t] || {};
      if (tm.device === id) return { ...(tm.who || {}), t, role: 'draw' };
      if ((tm.guides || {})[id] != null || (tm.gwho || {})[id]) return { ...((tm.gwho || {})[id] || {}), t, role: 'guide' }; } return null; };
    const setBlock = (id, on) => {
      if (watch || !id || id === DEVICE_ID || (players[id] && players[id].host)) return;
      const w = !isSolo(game) && teamWho(id), p = players[id] || (w ? { name: w.name || teamName(teams, w.t), av: w.av } : (BLK[id] || {})), nm = (p.av ? p.av + ' ' : '') + (p.name || chName(game, id));
      if (on && !confirm(t_('plBlockQ', { name: nm }))) return;
      net.set(room, `blocked/${id}`, on ? { at: net.now(), name: String(p.name || chName(game, id) || '').slice(0, 20), ...(p.av ? { av: p.av } : {}) } : null).catch(e => alert(String(e && e.message || e)));
    };
    const plStatus = id => {
      const inGame = game.phase && game.phase !== 'lobby' && game.phase !== 'final', ring = game.ring || [];
      if (isBlk(id)) return 'plStBlocked';
      if (inGame && !ring.includes(id)) return 'plStSpect';
      if (inGame && ((game.turn || {}).out || game.out || []).includes(id)) return 'plStNext';
      return 'plStPlayer';
    };
    function plPaint() {
      if ($('plModal').classList.contains('hidden')) return;
      if (!isSolo(game)) return plPaintTeams();
      const L = plist().filter(p => !p.host && p.id !== DEVICE_ID);
      const rows = L.map(p => { const b = isBlk(p.id), st = plStatus(p.id);
        return `<div class="plRow${p.online ? ' on' : ''}${b ? ' blk' : ''}" style="--c:${chColor(game, p.id)}"><i></i><span class="rjAv">${esc(p.av || chAv(game, p.id))}</span>` +
          `<b>${esc(p.name || chName(game, p.id))}</b><small class="plSt ${st}">${esc(t_(st))}</small>` +
          `<button type="button" class="plBtn${b ? ' un' : ''}" data-blk="${esc(p.id)}">${esc(t_(b ? 'plUnblock' : 'plBlock'))}</button></div>`; });
      const html = rows.length ? rows.join('') : `<p class="chEmpty">${esc(t_('plNone'))}</p>`;
      if ($('plList').dataset.h !== html) { $('plList').dataset.h = html; $('plList').innerHTML = html; }
    }
    // Vẽ mù: mỗi đội có máy vẽ ✏️ và (chơi online) các máy gợi ý 🗣️; máy đã bị chặn mà không còn trong đội vẫn hiện để bỏ chặn
    function plPaintTeams() {
      const rows = [], seen = new Set(), who = x => x && x.name ? String(x.name).slice(0, 20) : '';
      const row = (id, t, role, nm, av, on) => { seen.add(id); const b = isBlk(id), st = b ? 'plStBlocked' : 'plStPlayer';
        rows.push(`<div class="plRow${on ? ' on' : ''}${b ? ' blk' : ''}" style="--c:${t ? `var(--${t})` : '#999'}"><i></i><span class="rjAv">${esc(av || (role === 'guide' ? '🗣️' : '✏️'))}</span>` +
          `<b>${esc(nm)}${t ? ` <small class="plTeam">${role === 'guide' ? '🗣️' : '✏️'} ${esc(teamName(teams, t))}</small>` : ''}</b><small class="plSt ${st}">${esc(t_(st))}</small>` +
          `<button type="button" class="plBtn${b ? ' un' : ''}" data-blk="${esc(id)}">${esc(t_(b ? 'plUnblock' : 'plBlock'))}</button></div>`); };
      for (const t of teamsOf(game)) { const tm = teams[t] || {};
        if (tm.device) row(tm.device, t, 'draw', who(tm.who) || teamName(teams, t), tm.who && tm.who.av, !!tm.online);
        for (const [id, v] of Object.entries(tm.guides || {})) if (!seen.has(id) && (v === true || isBlk(id))) row(id, t, 'guide', who((tm.gwho || {})[id]) || t_('guideLbl'), ((tm.gwho || {})[id] || {}).av, v === true); }
      for (const [id, b] of Object.entries(BLK)) if (!seen.has(id)) row(id, null, 'draw', who(b) || '?', b && b.av, false);
      const html = rows.length ? rows.join('') : `<p class="chEmpty">${esc(t_('plNone'))}</p>`;
      if ($('plList').dataset.h !== html) { $('plList').dataset.h = html; $('plList').innerHTML = html; }
    }
    $('btnPlayers').onclick = () => { if (watch) return; $('plModal').classList.remove('hidden'); $('plList').dataset.h = ''; plPaint(); };
    $('plClose').onclick = () => $('plModal').classList.add('hidden');
    $('plModal').onclick = e => { if (e.target === $('plModal')) $('plModal').classList.add('hidden'); };
    $('plList').onclick = e => { const b = e.target.closest('.plBtn'); if (b) setBlock(b.dataset.blk, !isBlk(b.dataset.blk)); };
    window.addEventListener('langchange', () => { $('plList').dataset.h = ''; plPaint(); });
    // 📣 Gửi thông báo đến mọi máy trong phòng (Quan, FEAT-04)
    let ntSent = null;
    const ntPaint = () => {
      $('ntQuick').innerHTML = t_('ntQuick').map(q => `<button type="button" class="qMsg">${esc(q)}</button>`).join('');
      const n = ntSent && ntSent.seen ? Object.keys(ntSent.seen).length : 0;
      $('ntLast').innerHTML = ntSent && ntSent.text ? t_('ntLast', { time: new Date(ntSent.at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), text: esc(ntSent.text), n }) : '';
    };
    if (watch) watchNotice(room);
    else { hostingRoom = room; net.on(room, 'notice', v => { ntSent = v; if (!$('ntModal').classList.contains('hidden')) ntPaint(); }); }
    $('btnNotice').onclick = () => { if (watch) return; ntPaint(); $('ntModal').classList.remove('hidden'); if (!isMobile()) setTimeout(() => $('ntText').focus(), 60); };
    $('ntQuick').onclick = e => { const b = e.target.closest('.qMsg'); if (b) { $('ntText').value = b.textContent; $('ntText').focus(); } };
    $('ntSend').onclick = async () => { const text = $('ntText').value.trim().slice(0, NT_MAX); if (!text || watch) return $('ntText').focus();
      $('ntSend').disabled = true;
      try { await net.set(room, 'notice', { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, at: net.now() }); $('ntText').value = ''; $('ntModal').classList.add('hidden'); }
      catch (e) { alert(String(e && e.message || e)); }
      $('ntSend').disabled = false; };
    $('ntText').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('ntSend').click(); } };
    $('ntClose').onclick = () => $('ntModal').classList.add('hidden');
    window.addEventListener('langchange', () => { if (!$('ntModal').classList.contains('hidden')) ntPaint(); });
    $('btnRejoin').onclick = () => { $('rjModal').classList.remove('hidden'); rjPaint(); };
    $('rjClose').onclick = () => $('rjModal').classList.add('hidden');
    $('rjList').onclick = e => { const b = e.target.closest('.rjRow'); if (!b || watch) return;
      $('rjModal').classList.add('hidden'); if (b.dataset.p) rejoinPlayer(b.dataset.p); else rejoinTeam(b.dataset.t); };
    window.addEventListener('langchange', rjPaint);
    // Link khán giả: xem giống máy C nhưng không có nút điều khiển
    document.querySelectorAll('.watchBtn').forEach(b => b.onclick = () => {
      const url = Net.shareUrl(`watch=${room}`);
      $('qrModalTitle').textContent = t_('watchTitle'); $('qrModalHint').textContent = t_('watchHint');
      $('qrModalCode').innerHTML = qrSvg(url); $('qrModalLink').href = $('qrModalLink').textContent = url;
      $('qrModal').classList.remove('hidden');
    });
    $('qrModalClose').onclick = () => { $('qrModal').classList.add('hidden'); $('qrModalActs').classList.add('hidden'); $('qrCopied').textContent = ''; };
    // Album của ván vừa chơi: QR để phụ huynh / người chơi mở trên điện thoại hoặc iPad
    $('btnAlbum').onclick = () => {
      const url = albumUrl(room, game.archive);
      $('qrModalTitle').textContent = t_('albumTitle'); $('qrModalHint').textContent = t_('albumHint');
      $('qrModalCode').innerHTML = qrSvg(url); $('qrModalLink').href = $('qrModalLink').textContent = url;
      $('qrModal').classList.remove('hidden');
    };
    // Thẻ đội ở phòng chờ: avatar bên trái, tên (2 dòng cố định) ở giữa, 🎲 bên phải
    const showName = t => { const [av, nm] = splitAvatar(teamName(teams, t)); $('av' + t).textContent = av; $('nm' + t).innerHTML = `<span class="nmTxt">${esc(nm)}</span>`; };
    // Đổi tên đội: bấm vào tên để gõ, 🎲 để lấy tên vui ngẫu nhiên
    document.querySelectorAll('.teamNameEdit').forEach(el => {
      const edit = () => {
        if (watch || el.querySelector('input')) return;
        const t = el.dataset.team, inp = document.createElement('input');
        inp.maxLength = 24; inp.value = teamName(teams, t); el.textContent = ''; el.appendChild(inp); inp.focus(); inp.select();
        let done = false;
        const commit = async ok => { if (done) return; done = true; const v = inp.value.trim();
          showName(t);
          if (ok && v && v !== teamName(teams, t)) await net.set(room, `teams/${t}/name`, v); };
        inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') commit(true); if (e.key === 'Escape') commit(false); };
        inp.onblur = () => commit(true);
      };
      el.onclick = e => { if (!e.target.closest('input')) edit(); }; el.onkeydown = e => { if (e.target === el && e.key === 'Enter') edit(); };
    });
    document.querySelectorAll('.dice').forEach(b => b.onclick = async () => {
      const t = b.dataset.team, n = I18N.teamNameCount(), used = ALL_TEAMS.map(x => teams[x] && teams[x].nameIdx);
      let i; do { i = Math.floor(Math.random() * n); } while (used.includes(i));
      await net.update(room, `teams/${t}`, { nameIdx: i, name: null });
    });
    // Chọn số đội (2–4) ở phòng chờ
    // Chọn trò chơi: dropdown gọn + nút ℹ️ mở hộp giới thiệu / cách chơi
    $('playSel').onchange = () => { const p = $('playSel').value; if (watch || game.phase !== 'lobby') { renderTeams(); return; }
      save({ play: ['online', 'chain', 'activity'].includes(p) ? p : null, ...(p === 'activity' ? { hostPlay: hostPlayOff() ? false : null } : {}) }); };
    $('btnGameInfo').onclick = () => openGameInfo($('playSel').value, watch ? 'watch' : 'host');
    $('teamCount').onclick = e => { const b = e.target.closest('[data-n]'); if (!b || watch || game.phase !== 'lobby') return;
      const n = +b.dataset.n; save({ teamCount: n, scores: zeroScores(n) }); };
    const save = patch => watch ? Promise.resolve() : net.update(room, 'game', patch);
    const beep = (f = 880, d = 0.15) => { if (watch) return; try { beepCtx = beepCtx || new AudioContext(); const o = beepCtx.createOscillator(), g = beepCtx.createGain();
      o.frequency.value = f; g.gain.value = 0.2; o.connect(g); g.connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + d); } catch (e) {} };
    // Trọng tài (đồng hồ, chấm điểm, chuyển lượt của Activity / Tam sao): máy C luôn ưu tiên giữ quyền; tắt máy C thì người chơi nhận thay
    const R = referee(room, { host: !watch, watch, fx: { beep, cheer: () => { for (let i = 0; i < 30; i++) setTimeout(spawnClapRes, i * 60); } },
      onGuesses: () => { if (isAct(game) && (game.phase === 'act' || game.phase === 'final')) renderAct(); } });
    // cài đặt ở phòng chờ -> game.cfg, để người chơi bấm Bắt đầu / Chơi lại khi máy C đã tắt vẫn dùng đúng cài đặt
    const hostCfg = () => ({ tDesc: chSecs($('chDescT').value, 60), tDraw: chSecs($('chDrawT').value, 60), actDraw: chSecs($('actDrawT').value, 90),
      goal: Math.max(5, Math.min(40, parseInt($('actGoal').value) || 15)), both: $('actBoth').checked, hints: $('actHints').checked, voice: $('actVoice').checked, draw: $('actCardDraw').checked, say: $('actSay').checked, lang: I18N.lang, age: ageSel(ageSet) });
    ['chDescT', 'chDrawT', 'actDrawT', 'actGoal', 'actBoth', 'actHints', 'actVoice', 'actCardDraw', 'actSay'].forEach(id => $(id).addEventListener('change', () => { if (!watch && game.phase === 'lobby') save({ cfg: hostCfg() }); }));
    ['actVoice', 'actCardDraw'].forEach(id => $(id).addEventListener('change', () => renderTeams()));
    // 🧒 nhóm tuổi (Quan, FEAT-03): ô chọn nhiều nhóm (danh sách ô tích + "Chọn tất cả"), nhóm đã chọn hiện thành chip trên ô.
    // Mặc định chọn tất cả; lựa chọn cuối được nhớ trên máy này cho phòng mới (localStorage santa-age = [4, 7, …])
    var ageSet = ACT_AGE_GROUPS.slice(), ageOpen = false; // var: renderTeams() có thể chạy trước dòng này
    try { const a = JSON.parse(localStorage.getItem('santa-age') || 'null'); if (Array.isArray(a)) ageSet = ACT_AGE_GROUPS.filter(g => a.includes(g)); } catch (e) {}
    function ageSetTo(l) {
      ageSet = ACT_AGE_GROUPS.filter(g => l.includes(g));
      try { localStorage.setItem('santa-age', JSON.stringify(ageSet)); } catch (e) {}
      if (!watch && game.phase === 'lobby') save({ cfg: hostCfg() });
      renderTeams();
    }
    function ageShow(on) { ageOpen = on && !$('ageBtn').disabled; $('ageList').classList.toggle('hidden', !ageOpen); $('ageBtn').setAttribute('aria-expanded', String(ageOpen)); $('ageField').classList.toggle('open', ageOpen);
      if (ageOpen) try { $('ageList').scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    $('ageBtn').onclick = () => ageShow(!ageOpen);
    $('ageList').onchange = e => {
      const c = e.target; if (!c || c.type !== 'checkbox') return;
      if (c.id === 'ageAllChk') return ageSetTo(c.checked ? ACT_AGE_GROUPS : []);
      ageSetTo([...$('ageList').querySelectorAll('input[data-g]:checked')].map(x => +x.dataset.g));
    };
    document.addEventListener('pointerdown', e => { if (ageOpen && !$('ageField').contains(e.target)) ageShow(false); });
    document.addEventListener('keydown', e => { if (ageOpen && e.key === 'Escape') { ageShow(false); $('ageBtn').focus(); } });

    net.on(room, 'teams', v => { teams = v || {}; renderTeams(); rjPaint(); plPaint(); });
    net.on(room, 'drawings', v => { drawings = v || {}; renderTeams(); maybeFinishCollect(); });
    let cfgIn = false; // tải lại trang máy C: các ô cài đặt lấy lại giá trị đã lưu
    const cfgLoad = c => { if (cfgIn || !c) return; cfgIn = true;
      for (const [id, k] of [['chDescT', 'tDesc'], ['chDrawT', 'tDraw'], ['actDrawT', 'actDraw'], ['actGoal', 'goal']]) if (c[k] != null) $(id).value = c[k];
      if (c.both != null) $('actBoth').checked = !!c.both; if (c.hints != null) $('actHints').checked = !!c.hints; if (c.voice != null) $('actVoice').checked = !!c.voice; if (c.draw != null) $('actCardDraw').checked = !!c.draw; if (c.say != null) $('actSay').checked = !!c.say;
      if ('age' in c || c.goal != null) ageSet = ageSel(c.age) || ACT_AGE_GROUPS.slice(); };
    net.on(room, 'game', v => { game = v || {}; cfgLoad(game.cfg); setHelpCtx(game, watch ? 'watch' : 'host'); render(); renderTeams(); hostPlayer(); if (game.phase === 'drawing') pauseBtn(); });
    // Chơi online: ảnh nhỏ bản vẽ trực tiếp của từng đội trên màn hình đang vẽ
    net.on(room, 'stream', v => { streams = v || {}; renderTeams(); });

    // ===== Tam sao thất bản trên máy C: danh sách người chơi, tiến độ từng bước, trình diễn câu chuyện =====
    let players = {}, chain = {}, chAdvancing = '', chLastSec = null;
    net.on(room, 'players', v => { players = v || {}; playersIn = true; hostPlayer(); renderTeams(); if (game.phase === 'chain') renderChain(); rjPaint(); plPaint(); });
    watchBlocked(room, () => { renderTeams(); plPaint(); if (game.phase === 'chain') renderChain(); if (isAct(game) && (game.phase === 'act' || game.phase === 'final')) renderAct(); });
    net.on(room, 'chain', v => { chain = v || {}; if (game.phase === 'chain') renderChain(); else if (game.phase === 'show' || game.phase === 'final') renderStory(); });
    $('chainQr').innerHTML = qrSvg(roomUrl); $('chainLink').href = $('chainLink').textContent = roomUrl; $('chainQr').onclick = () => window.open(roomUrl, '_blank'); $('chainQr').title = roomUrl;
    $('chainCopy').onclick = async () => copied(await copyText(roomUrl), $('chainCopy')); // chỉ chép link, không kèm lời mời (Quan)
    $('chainPlayers').onclick = e => { const k = e.target.closest('.chBlk'); if (k) return setBlock(k.dataset.blk, !isBlk(k.dataset.blk));
      const b = e.target.closest('.chRm'); if (b && !watch) net.set(room, `players/${b.dataset.id}`, null); };
    const plist = () => Object.entries(players).filter(([, p]) => p && p.name).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.at || 0) - (b.at || 0));
    function renderChainLobby() {
      const L = plist(), on = L.filter(p => p.online && !isBlk(p.id)), MIN = isAct(game) ? ACT_MIN : CH_MIN;
      $('chainN').textContent = on.length;
      // 🚫 / ✅ chặn / bỏ chặn ngay trên thẻ tên (FEAT-07); người bị chặn không được tính để bắt đầu
      const blkBtn = p => watch || p.host || p.id === DEVICE_ID ? '' : `<button class="chBlk" data-blk="${esc(p.id)}" title="${esc(t_(isBlk(p.id) ? 'plUnblock' : 'plBlock'))}">${isBlk(p.id) ? '✅' : '🚫'}</button>`;
      const html = L.length ? L.map((p, k) => `<span class="chP${p.online ? ' on' : ''}${isBlk(p.id) ? ' blk' : ''}${p.id === DEVICE_ID && !watch ? ' me' : ''}" style="--c:${CH_COLORS[k % CH_COLORS.length]}"${isBlk(p.id) ? ` title="${esc(t_('plStBlocked'))}"` : ''}><i></i>${p.av ? `<span class="chPAv">${esc(p.av)}</span>` : ''}${esc(p.name)}${p.host ? hostTagH({ host: p.id }, p.id) : ''}${blkBtn(p)}${!p.online && !watch ? `<button class="chRm" data-id="${esc(p.id)}" title="${esc(t_('chRemove'))}">✖</button>` : ''}</span>`).join('')
        : `<div class="chEmpty">${esc(t_('chNoPlayers'))}</div>`;
      if ($('chainPlayers').dataset.h !== html) { $('chainPlayers').dataset.h = html; $('chainPlayers').innerHTML = html; }
      $('chainNeed').textContent = on.length >= MIN ? t_('chReady', { n: on.length }) : t_('chNeed', { n: on.length, min: MIN });
      $('chainNeed').classList.toggle('ok', on.length >= MIN);
      // phải chọn ít nhất một loại thẻ (Quan, FEAT-09)
      const cardsOk = !isAct(game) || $('actCardDraw').checked || $('actVoice').checked;
      $('actCardsErr').classList.toggle('hidden', cardsOk); document.querySelector('.actCards').classList.toggle('none', !cardsOk);
      $('btnStart').disabled = on.length < MIN || !cardsOk;
    }
    async function startChainGame() { wakeLock(); return R.startChain(hostCfg()); }
    const chEnts = s => (game.ring || []).map((pid, j) => ((chain['s' + chStory(game, j, s)] || {})['e' + s]) || {});
    function renderChain() {
      if (!game.ring) return;
      const s = game.step || 0, steps = game.steps || chainN(game), ents = chEnts(s);
      $('chStepN').textContent = t_('chStepN', { s: s + 1, n: steps });
      $('chStepLbl').textContent = t_(s === 0 ? 'chStepIdea' : s % 2 ? 'chStepDraw' : 'chStepDesc');
      const dots = [...Array(steps)].map((_, k) => `<span class="chDot${k < s ? ' past' : k === s ? ' on' : ''}">${k === 0 ? '💭' : k % 2 ? '✏️' : '💬'}</span>`).join('<span class="chArrow">➜</span>');
      if ($('chDots').dataset.h !== dots) { $('chDots').dataset.h = dots; $('chDots').innerHTML = dots; }
      const grid = game.ring.map((pid, j) => { const e = ents[j], pl = players[pid] || {}, nm = chName(game, pid);
        const st = e.done ? 'done' : isBlk(pid) || (game.out || []).includes(pid) ? 'blk' : !pl.online ? 'off' : entHas(e) ? 'busy' : 'wait';
        return `<div class="chCard ${st}" style="--c:${chColor(game, pid)}"><span class="chAv">${esc(chAv(game, pid))}</span><b>${esc(nm)}</b><span class="chSt">${{ done: '✅', blk: '🚫', off: '📴', busy: '✍️', wait: s % 2 ? '✏️' : '💬' }[st]}</span></div>`; }).join('');
      if ($('chGrid').dataset.h !== grid) { $('chGrid').dataset.h = grid; $('chGrid').innerHTML = grid; }
      $('chCount').textContent = t_('chCountDone', { k: ents.filter(e => e.done).length, n: ents.length }) + (game.up ? ' · ' + t_('timeUp') : '');
      $('chPause').textContent = t_(game.paused ? 'resume' : 'pause'); $('chPause').classList.toggle('green', !!game.paused);
    }
    setInterval(() => {
      if (game.phase !== 'chain') return;
      if (game.paused) { $('chTimer').textContent = '⏸ ' + fmt(game.remain); $('chTimer').classList.remove('warn'); return; }
      const left = game.endsAt - net.now(), sec = Math.ceil(left / 1000);
      $('chTimer').textContent = fmt(left); $('chTimer').classList.toggle('warn', left < 10000);
      if (sec !== chLastSec && sec <= 5 && sec > 0) beep(660); chLastSec = sec;
    }, 250);
    $('chPause').onclick = () => { if (game.phase !== 'chain' || game.up) return;
      if (game.paused) save({ paused: false, endsAt: net.now() + (game.remain || 0) }); else save({ paused: true, remain: Math.max(0, game.endsAt - net.now()) }); };
    $('chSkip').onclick = () => { if (game.phase === 'chain') save({ endsAt: net.now(), paused: false }); };
    // trình diễn: máy C / khán giả tự xem, độc lập với mọi máy khác (storyPlayer)
    const sp = storyPlayer(() => game, i => chain['s' + i], () => !watch);
    function renderStory() { if (game.ring) sp.paint(); }
    $('stTabs').onclick = e => { const b = e.target.closest('.stTab'); if (b && !b.disabled) sp.go(+b.dataset.i); };
    $('stLog').onclick = e => { const b = e.target.closest('.stV'); if (b) stVoice(b, i => chain['s' + i]); };
    $('stAgain').onclick = () => R.again();
    $('stAlbum').onclick = () => $('btnAlbum').onclick();

    // ===== Activity trên máy C: chọn thẻ, chấm đáp án, đi trên bàn cờ =====
    let actStream = null, actAll = null, actAllOff = null;
    net.on(room, 'stream/act', v => { actStream = v; if (isAct(game) && game.phase === 'act') renderAct(); });
    watchPile(net, room, () => game);
    const actKey = w => String(w).split('|')[0].trim().toLowerCase();
    async function startActGame() { wakeLock(); return R.startAct(hostCfg()); }
    // FEAT-10: bấm tay thì đếm ngược dừng ngay (nhãn không còn số giây) cho tới khi lượt mới về
    let actNextGo = '';
    const actNextKey = () => (game.gameId || '') + ':' + ((game.turn || {}).n || 0);
    $('actNext').onclick = () => { if (watch) return; actNextGo = actNextKey(); actNextLbl(); R.next(); };
    function actNextLbl() {
      const t = game.turn || {}, b = $('actNext'), go = !!t.go || actNextGo === actNextKey();
      const s = t.state === 'done' && !go ? actNextLeft(t) : null, txt = t_(game.champ ? 'actSeeChamp' : 'actNextTurn') + (s != null ? ` (${s}s)` : '');
      if (b.textContent !== txt) b.textContent = txt;
      b.classList.toggle('counting', s != null); b.disabled = go;
    }
    // Chủ phòng kết thúc sớm: lượt đang dở không tính, ai dẫn đầu bàn cờ lúc này thì thắng (hòa thì cùng thắng)
    $('actEnd').onclick = () => { if (watch || !isAct(game) || game.phase !== 'act' || !confirm(t_('actEndQ'))) return; R.end(); };
    $('actSkip').onclick = () => { const t = game.turn || {}; if (t.state === 'draw') R.finish(null); else if (t.state === 'card') net.set(room, `act/t${t.n}/pick`, 1); };
    $('actBuzz').onclick = e => { const b = e.target.closest('[data-bz]'); if (b && !watch) R.buzz(b.dataset.bz === 'ok'); };
    $('actPause').onclick = () => { const t = game.turn || {}; if (t.state !== 'draw' || t.buzz) return;
      save({ turn: t.paused ? { ...t, paused: null, endsAt: net.now() + (t.remain || 0) } : { ...t, paused: true, remain: Math.max(0, t.endsAt - net.now()) } }); };
    $('actMark').onclick = e => { const b = e.target.closest('[data-id]'); if (b) R.finish(b.dataset.id); };
    $('actCheat').onclick = () => { const t = game.turn || {}; if (watch || !isAct(game) || game.phase !== 'act' || t.cheat || !confirm(t_('actCheatQ', { name: chName(game, t.drawer) }))) return; R.cheat(); };
    $('actAgain').onclick = () => R.again();
    $('actAlbum').onclick = () => $('btnAlbum').onclick();
    // 👁 Đáp án cho trọng tài (Quan: phải thấy đáp án mới chấm được ai đúng, ai sai, ai ăn gian). Giữ nút thì hiện từ, thả ra là ẩn,
    // vì máy C thường chiếu lên màn hình lớn. Không có khi chủ phòng cũng đang đoán lượt này (khán giả cũng không).
    const canPeek = () => { const t = game.turn || {}; return !watch && isAct(game) && game.phase === 'act' && t.state === 'draw' && (t.drawer === DEVICE_ID || !(game.ring || []).includes(DEVICE_ID)); };
    function peekHtml() {
      const cur = R.cur(); if (!cur) return `<div class="pkHead">${esc(t_('actPeekNone'))}</div>`;
      const ws = String(cur.w).split('|').map(x => x.trim()).filter(Boolean), alts = ws.slice(1);
      return `<div class="pkHead">${esc(t_('actPeekHead'))}</div>` + actAnsWord({ word: ws[0], wx: actWx(cur, game.lang) }, game.lang, 'actBig')
        + (alts.length ? `<small class="pkAlt">${esc(t_('actPeekAlt'))} ${esc(alts.join(', '))}</small>` : '') + `<div class="pkPts">${'⭐'.repeat(cur.p || 1)}${ageTag(cur.a, cur.b)}</div>`;
    }
    const peek = on => { on = on && canPeek(); const b = $('actPeekBox'); if (on) b.innerHTML = peekHtml(); b.classList.toggle('hidden', !on); $('actPeek').classList.toggle('on', on); };
    $('actPeek').addEventListener('pointerdown', e => { e.preventDefault(); try { $('actPeek').setPointerCapture(e.pointerId); } catch (_) {} peek(true); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('actPeek').addEventListener(ev, () => peek(false));
    $('actPeek').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); peek(true); } });
    $('actPeek').addEventListener('keyup', () => peek(false));
    $('actPeek').addEventListener('blur', () => peek(false));
    $('actPeek').addEventListener('contextmenu', e => e.preventDefault());
    setInterval(() => {
      const t = game.turn || {}; if (isAct(game) && game.phase === 'act' && t.state === 'done') actNextLbl();
      if (!isAct(game) || game.phase !== 'act' || t.state !== 'draw') return;
      if (t.paused) { $('actTimer').textContent = '⏸ ' + fmt(t.remain); return; }
      const left = t.endsAt - net.now(); $('actTimer').textContent = '⏱ ' + fmt(left); $('actTimer').classList.toggle('warn', left < 10000);
    }, 250);
    // Chủ phòng cũng chơi (Quan): gõ đáp án ngay trên màn hình bàn cờ
    $('actGuess').onsubmit = e => { e.preventDefault();
      const t = game.turn || {}, v = $('actGuessIn').value.trim();
      if (!v || watch || game.phase !== 'act' || t.state !== 'draw' || t.paused || t.drawer === DEVICE_ID || !(game.ring || []).includes(DEVICE_ID)) return;
      const at = net.now(); $('actGuessIn').value = '';
      net.set(room, `act/t${t.n}/g/${at.toString(36) + Math.random().toString(36).slice(2, 6)}`, { by: DEVICE_ID, text: v.slice(0, 60), at }).catch(() => {}); };
    // Máy C là một người chơi Activity (players/<DEVICE_ID>, tên + avatar đã lưu trên máy). Bật / tắt ở phòng chờ (game.hostPlay = false: không chơi).
    // Đến lượt chủ phòng vẽ: bảng vẽ của startAct (chạy kèm trong trang này) thay cho màn hình bàn cờ, xong lượt thì quay lại.
    let hpStop = null, hpBusy = false, hpStarted = false, playersIn = false;
    const hostPlays = () => !watch && isAct(game) && (game.phase === 'lobby' ? game.hostPlay !== false : (game.ring || []).includes(DEVICE_ID));
    const hostDraws = () => hostPlays() && game.phase === 'act' && (game.turn || {}).drawer === DEVICE_ID && ['card', 'draw'].includes((game.turn || {}).state);
    async function hostPlayer() {
      if (watch || hpBusy || !playersIn || !game.phase) return;
      const want = hostPlays();
      if (want && !hpStop) { hpBusy = true;
        try {
          if (!hpStarted) await uniqueTabId();
          let me = players[DEVICE_ID], ask = false;
          if (!me || !me.name) { const pr = loadProfile() || {}; ask = !pr.name;
            let nm = String(pr.name || t_('actHostName')).slice(0, 20);
            if (nameTaken(players, nm, DEVICE_ID)) { const base = nm.slice(0, 17); let k = 2; while (nameTaken(players, `${base} ${k}`, DEVICE_ID)) k++; nm = `${base} ${k}`; }
            const free = AVATARS.filter(a => !avTaken(players, a, DEVICE_ID)), av = pr.av && free.includes(pr.av) ? pr.av : free[Math.floor(Math.random() * free.length)] || null;
            me = { name: nm, at: net.now(), av, host: true }; await net.update(room, `players/${DEVICE_ID}`, me); }
          else if (!me.host) await net.update(room, `players/${DEVICE_ID}`, { host: true });
          // Chưa từng lưu tên trên máy này: hỏi tên + avatar ngay (Quan), không thì chủ phòng chỉ là "Chủ phòng"
          if (ask && game.phase === 'lobby') setTimeout(editMe, 300);
          hpStop = net.presence(room, `players/${DEVICE_ID}/online`);
          if (!hpStarted) { hpStarted = true; startAct(room, me.name, me.av, { back: () => { show('hostAct'); renderAct(); } }).catch(e => console.warn('host player', e)); }
        } finally { hpBusy = false; } }
      else if (!want && hpStop && game.phase === 'lobby') { hpStop(); hpStop = null; await net.set(room, `players/${DEVICE_ID}`, null).catch(() => {}); }
    }
    // "Bạn chơi với tên 🐧 Minh · ✏️ Đổi": đổi tên / avatar của chủ phòng ngay ở phòng chờ
    function editMe() { if (watch || !players[DEVICE_ID]) return;
      const me = players[DEVICE_ID] || {}, m = $('profileModal'), close = () => { m.classList.add('hidden'); $('profileBody').innerHTML = ''; };
      const def = nameKey(me.name || '').startsWith(nameKey(t_('actHostName'))) && !(loadProfile() || {}).name; // tên tạm "Chủ phòng": để trống cho dễ gõ
      profileUI($('profileBody'), { head: t_('hostProfHead'), btn: t_('save'), name: def ? '' : me.name, av: me.av, players: () => players, known: me.name, cancel: close,
        note: `<p class="pfHostNote">${esc(t_('hostProfNote', { tag: t_('hostTag') }))}</p>`,
        submit: (v, a) => { saveProfile(v, a); net.update(room, `players/${DEVICE_ID}`, { name: v, av: a }); close(); paintMe(); } });
      m.classList.remove('hidden'); }
    $('actMe').onclick = e => { if (!e.target.closest('button')) return; editMe(); };
    $('actHostPlay').onchange = () => { if (watch || game.phase !== 'lobby') return renderTeams(); const on = $('actHostPlay').checked; try { localStorage.setItem('santa-host-play', on ? '1' : '0'); } catch (e) {} save({ hostPlay: on ? null : false }); };
    // Bộ từ riêng (Quan): file YAML từ một URL http(s) (GitHub, Gist, Pages…) hoặc chọn từ máy. Cả bộ nằm ở rooms/<room>/deck
    // (máy C chia thẻ từ đó, kể cả sau khi tải lại trang), game.wl = {name, n, url} = đang dùng bộ này (null = kho có sẵn).
    var deck = null, wlOpen = false, wlMsg = '', wlPending = ''; // var: renderTeams() có thể chạy trước dòng này
    // Bộ từ có sẵn: bộ sưu tập (Đủ thứ, Nhí nhố) và theo chủ đề (Quan). Độ tuổi không còn là bộ riêng: lọc bằng 🧒 nhóm tuổi: file trong words/ của chính trang, nên chạy cả online lẫn offline
    const WL_PRESETS = { everyday: 'wlPevery', silly: 'wlPsilly',
      'cat-animals': 'wlPcAnimals', 'cat-food': 'wlPcFood', 'cat-christmas': 'wlPcXmas', 'cat-jobs': 'wlPcJobs',
      'cat-sports': 'wlPcSports', 'cat-home': 'wlPcHome', 'cat-vehicles': 'wlPcVehicles', 'cat-nature': 'wlPcNature' };
    // Trộn nhiều bộ (Quan): game.wl.mix = ['builtin', 'cat-food', …]; deck = các bộ gộp lại, bỏ từ trùng (theo từ tiếng Anh), xáo ngẫu nhiên
    const WL_MIX = ['builtin', ...Object.keys(WL_PRESETS)];
    const wlLabel = id => t_(id === 'builtin' ? 'wlBuiltinS' : WL_PRESETS[id]);
    var wlMixOpen = false, wlMixSel = null, wlMixK = 0;
    function wlMixSaved() { try { const a = JSON.parse(localStorage.getItem('santa-wl-mix') || '[]'); return Array.isArray(a) ? a.filter(id => WL_MIX.includes(id)) : []; } catch (e) { return []; } }
    // kho có sẵn (js/words.js) đổi sang dạng bộ từ: các ngôn ngữ xếp cùng thứ tự, gợi ý từ ACT_HINTS (chủ đề = khoá actCats)
    function builtinDeck() {
      const W = window.ACT_WORDS || {}, H = window.ACT_HINTS || {}, words = [];
      for (const p of [1, 2, 3]) ((W.en || {})[p] || []).forEach((_, i) => {
        const w = {}, d = {};
        for (const l of WordList.LANGS) { const x = ((W[l] || {})[p] || [])[i], h = ((H[l] || {})[p] || [])[i]; if (x) w[l] = x; if (h) d[l] = h; }
        const cat = H.cat && H.cat[p] && H.cat[p][i], a = ((window.ACT_AGES || {})[p] || [])[i];
        words.push({ p, w, ...(Object.keys(d).length ? { d } : {}), ...(cat ? { cat } : {}), ...(a ? { a } : {}) });
      });
      return { name: t_('wlBuiltinS'), words };
    }
    async function wlMixDeck(ids) {
      const ds = await Promise.all(ids.map(id => id === 'builtin' ? builtinDeck() : WordList.load('words/' + id + '.yaml')));
      const seen = new Set(), words = [];
      for (const d of ds) for (const e of d.words) { const k = actKey(e.w.en || Object.values(e.w)[0]); if (!seen.has(k)) { seen.add(k); words.push(e); } }
      for (let i = words.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [words[i], words[j]] = [words[j], words[i]]; }
      return { name: ids.map(wlLabel).join(' + '), mix: ids, words };
    }
    const wlPreset = u => { const m = /^words\/([\w-]+)\.yaml$/.exec(u || ''); return m && WL_PRESETS[m[1]] ? m[1] : null; };
    function deckOk() { return !!(deck && Array.isArray(deck.words) && deck.words.length); }
    function wlSum(d) { return { name: d.name || '', n: d.words.length, ...(d.url ? { url: d.url } : {}), ...(d.mix ? { mix: d.mix } : {}) }; }
    function wlLevels(d) { return [1, 2, 3].map(p => d.words.filter(e => e.p === p).length).join(' / '); }
    net.on(room, 'deck', v => { deck = v || null; renderTeams(); });
    async function wlUse(get) {
      if (watch || game.phase !== 'lobby') return;
      wlMsg = '⏳ ' + t_('wlLoading'); renderTeams();
      try {
        const d = await get();
        await net.set(room, 'deck', d); deck = d; wlMsg = '';
        await save({ wl: wlSum(d) }); wlPending = '';
      } catch (e) {
        wlPending = '';
        if (e.code === 'stale') return; // đã có lựa chọn trộn mới hơn
        wlMsg = '❌ ' + (e.code === 'net' ? t_('wlErrNet') : e.code === 'http' ? t_('wlErrHttp', { e: e.message }) : t_('wlErrRead', { e: e.message }));
      }
      renderTeams();
    }
    $('wlSel').onchange = () => {
      if (watch || game.phase !== 'lobby') return renderTeams();
      const v = $('wlSel').value;
      wlOpen = v === 'url'; wlMixOpen = v === 'mix'; wlMsg = ''; wlPending = ''; wlMixK++;
      if (v.startsWith('p:')) { wlPending = v; const u = 'words/' + v.slice(2) + '.yaml'; wlUse(() => WordList.load(u)); }
      else if (wlMixOpen) { if (!(game.wl && game.wl.mix)) wlMix(wlMixSaved()); }
      else if (!wlOpen) save({ wl: null });
      else {
        if (!$('wlUrl').value) try { $('wlUrl').value = localStorage.getItem('santa-wl-url') || ''; } catch (e) {}
        if (deckOk() && !wlPreset(deck.url) && !deck.mix) save({ wl: wlSum(deck) });
        else { if (game.wl) save({ wl: null }); if ($('wlUrl').value) $('wlLoad').onclick(); }
      }
      renderTeams();
    };
    // trộn các bộ đang chọn; lựa chọn cũ nhất bị bỏ nếu người dùng bấm nhanh nhiều ô (wlMixK)
    function wlMix(ids) {
      wlMixSel = ids; try { localStorage.setItem('santa-wl-mix', JSON.stringify(ids)); } catch (e) {}
      const k = ++wlMixK;
      if (!ids.length) { wlMsg = ''; save({ wl: null }); return renderTeams(); }
      wlPending = 'mix';
      wlUse(async () => { const d = await wlMixDeck(ids); if (k !== wlMixK) throw Object.assign(new Error('stale'), { code: 'stale' }); return d; })
        .then(() => { if (k === wlMixK && game.wl && game.wl.mix) { wlMixSel = null; renderTeams(); } });
    }
    $('wlMixChips').onchange = () => {
      if (watch || game.phase !== 'lobby') return renderTeams();
      wlMix(WL_MIX.filter(id => { const c = $('wlMixChips').querySelector(`input[value="${id}"]`); return c && c.checked; }));
    };
    $('wlLoad').onclick = () => { const u = $('wlUrl').value.trim(); if (!u) return $('wlUrl').focus();
      try { localStorage.setItem('santa-wl-url', u); } catch (e) {}
      wlUse(() => WordList.load(u)); };
    $('wlUrl').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('wlLoad').onclick(); } };
    $('wlFile').onclick = () => { if (!watch && game.phase === 'lobby') $('wlFileIn').click(); };
    $('wlFileIn').onchange = () => { const f = $('wlFileIn').files[0]; $('wlFileIn').value = ''; if (!f) return;
      wlUse(async () => WordList.fromText(await f.text(), f.name.replace(/\.(ya?ml|json|txt)$/i, ''))); };
    function renderDeck() {
      const on = !!game.wl, lobby = game.phase === 'lobby' && !watch;
      const pre = on && wlPreset(game.wl.url), mix = on && Array.isArray(game.wl.mix) ? game.wl.mix : null;
      $('wlSel').value = wlPending || (mix ? 'mix' : pre ? 'p:' + pre : wlMixOpen ? 'mix' : on || wlOpen ? 'url' : ''); $('wlSel').disabled = !lobby;
      const sv = $('wlSel').value; // bộ có sẵn: chỉ hiện dòng trạng thái, không cần ô địa chỉ / chọn file
      $('wlBox').classList.toggle('hidden', !sv);
      $('wlBox').querySelectorAll('.wlRow, .wlActs').forEach(el => el.classList.toggle('hidden', sv !== 'url'));
      ['wlUrl', 'wlLoad', 'wlFile'].forEach(id => { $(id).disabled = !lobby; });
      // trộn nhiều bộ: một ô chọn cho mỗi bộ (kho có sẵn + bộ sưu tập + bộ theo chủ đề)
      $('wlMix').classList.toggle('hidden', sv !== 'mix');
      const pick = wlMixSel || mix || [], chips = WL_MIX.map(id => `<label class="wlChip${pick.includes(id) ? ' on' : ''}"><input type="checkbox" value="${id}"${pick.includes(id) ? ' checked' : ''}${lobby ? '' : ' disabled'}><span>${esc(wlLabel(id))}</span></label>`).join('');
      if ($('wlMixChips').dataset.h !== chips) { $('wlMixChips').dataset.h = chips; $('wlMixChips').innerHTML = chips; }
      if (on && !pre && !$('wlUrl').value && game.wl.url) $('wlUrl').value = game.wl.url;
      const ok = on && deckOk() ? (mix ? '✅ ' + t_('wlMixOk', { k: mix.length, n: game.wl.n, lv: wlLevels(deck) }) : '✅ ' + t_('wlOk', { name: pre ? t_(WL_PRESETS[pre]) : game.wl.name || t_('wlCustom'), n: game.wl.n, lv: wlLevels(deck) })) : '';
      const html = esc(wlMsg || ok || (on ? '⚠️ ' + t_('wlMissing') : sv === 'mix' ? t_('wlMixNone') : ''));
      if ($('wlStatus').dataset.h !== html) { $('wlStatus').dataset.h = html; $('wlStatus').innerHTML = html; }
      $('wlStatus').classList.toggle('bad', /^❌|^⚠️/.test(wlMsg || (ok ? '' : html)));
      renderAge();
    }
    // 🧒 nhóm tuổi: chip của các nhóm đã chọn, danh sách ô tích, và số từ hợp tuổi trong bộ đang dùng (quá ít thì báo là sẽ dùng cả bộ)
    function renderAge() {
      if (!ageSet) return;
      const lobby = game.phase === 'lobby' && !watch, sel = ageSel(ageSet), all = ageSet.length === ACT_AGE_GROUPS.length;
      $('ageBtn').disabled = !lobby; if (!lobby && ageOpen) ageShow(false);
      const chips = !ageSet.length ? `<i class="ageChip none">${esc(t_('ageNoneSel'))}</i>`
        : all ? `<i class="ageChip">${esc(t_('ageAll'))}</i>` : ageSet.map(g => `<i class="ageChip">${esc(ageLbl(g))}</i>`).join('');
      if ($('ageChips').dataset.h !== chips) { $('ageChips').dataset.h = chips; $('ageChips').innerHTML = chips; }
      const list = `<label class="ageOpt ageAllOpt"><input type="checkbox" id="ageAllChk"${all ? ' checked' : ''}> <span>${esc(t_('ageSelAll'))}</span></label>`
        + ACT_AGE_GROUPS.map(g => `<label class="ageOpt"><input type="checkbox" data-g="${g}"${ageSet.includes(g) ? ' checked' : ''}> <span>${esc(t_('ageYears', { g: ageLbl(g) }))}</span></label>`).join('');
      if ($('ageList').dataset.h !== list) { $('ageList').dataset.h = list; $('ageList').innerHTML = list; }
      const ac = $('ageAllChk'); if (ac) ac.indeterminate = !all && ageSet.length > 0;
      let html = '', bad = false;
      if (sel) {
        let ws = [];
        if (game.wl && deckOk()) ws = deck.words.map(e => [e.a, e.b]);
        else { const W = (window.ACT_WORDS || {}).en || {}, A = window.ACT_AGES || {}; ws = [1, 2, 3].flatMap(p => (W[p] || []).map((_, i) => [(A[p] || [])[i]])); }
        const n = ws.filter(([a, b]) => actAgeOk(sel, a, b)).length, tagged = ws.some(([a]) => a);
        bad = n < ACT_AGE_MIN || !tagged;
        html = esc(!tagged ? '⚠️ ' + t_('ageNone') : bad ? '⚠️ ' + t_('ageFew', { n }) : '🧒 ' + t_('ageOk', { n, total: ws.length }));
      } else if (!ageSet.length) html = esc('🧒 ' + t_('ageNoneTip'));
      // người chơi trọng tài bấm Bắt đầu cũng dùng đúng nhóm tuổi
      if (lobby && game.phase && JSON.stringify((game.cfg || {}).age || null) !== JSON.stringify(sel)) save({ cfg: hostCfg() });
      const st = $('ageStatus'); if (st.dataset.h !== html) { st.dataset.h = html; st.innerHTML = html; }
      st.classList.toggle('hidden', !html); st.classList.toggle('bad', bad);
    }

    function renderAct() {
      if (!isAct(game) || !game.ring) return;
      const t = game.turn || {}, final = game.phase === 'final';
      // kết thúc: cột bên phải thành danh sách đáp án (tranh + từ + ai đoán đúng) thay cho các lượt đoán
      if (final && !actAllOff) actAllOff = net.on(room, 'act', v => { actAll = v || {}; if (game.phase === 'final') renderAct(); });
      else if (!final && actAllOff) { actAllOff(); actAllOff = null; actAll = null; }
      actVoiceSync(room, game, 'host', () => !watch && (game.turn || {}).drawer !== DEVICE_ID, renderAct);
      actView(beep).render(game, R.guesses(), actStream, { ans: actAll });
      // chấm tay: không có người vẽ và không có chính máy C (khi chủ phòng cũng chơi)
      const mark = t.state === 'draw' && !final ? `<div class="actMarkL">${esc(t_('actMarkL'))}</div>` + game.ring.filter(id => id !== t.drawer && id !== DEVICE_ID && !isBlk(id) && !(t.out || []).includes(id)).map(id => `<button data-id="${esc(id)}" style="--c:${chColor(game, id)}">✔ ${esc(chAvName(game, id))}</button>`).join('') : '';
      if ($('actMark').dataset.h !== mark) { $('actMark').dataset.h = mark; $('actMark').innerHTML = mark; }
      $('actPause').classList.toggle('hidden', t.state !== 'draw' || final || !!t.buzz); $('actPause').textContent = t_(t.paused ? 'resume' : 'pause');
      $('actSkip').classList.toggle('hidden', !(t.state === 'draw' || t.state === 'card') || final);
      $('actNext').classList.toggle('hidden', t.state !== 'done' || final); actNextLbl();
      $('actEnd').classList.toggle('hidden', final);
      $('actCheat').classList.toggle('hidden', final || !!t.cheat || !(t.state === 'draw' || (t.state === 'done' && t.winner)));
      const pk = canPeek(); $('actPeek').classList.toggle('hidden', !pk); if (!pk && !$('actPeekBox').classList.contains('hidden')) peek(false);
      // chủ phòng cũng chơi: ô đoán ngay dưới các lượt đoán (người vẽ là người khác)
      const canGuess = !watch && !final && t.state === 'draw' && t.drawer !== DEVICE_ID && game.ring.includes(DEVICE_ID);
      $('actGuess').classList.toggle('hidden', !canGuess); $('actGuessIn').disabled = $('actGuessGo').disabled = !!t.paused;
      $('actAgain').classList.toggle('hidden', !final); $('actAlbum').classList.toggle('hidden', !(final && game.archive));
    }

    function renderTeams() {
      // Chỉ cho bắt đầu khi tất cả các đội đã vào phòng
      const T = teamsOf(game), n = T.length;
      const online = isOnline(game);
      // 🚫 máy vẽ bị chặn = đội chưa có người vẽ (chủ phòng đưa chỗ cho máy khác bằng 📱 / QR của đội)
      const drOk = t => !!(teams[t] && teams[t].online && !isBlk(teams[t].device));
      const missing = T.filter(t => !drOk(t) || (online && !guideCount(teams[t])));
      $('btnStart').disabled = missing.length > 0;
      ['hostLobby', 'hostDraw'].forEach(id => $(id).classList.toggle('online', online));
      $('playSel').value = online ? 'online' : isSolo(game) ? game.play : 'hall'; $('playSel').disabled = !!watch || game.phase !== 'lobby';
      $('hostLobby').classList.toggle('chain', isChain(game)); $('hostLobby').classList.toggle('act', isAct(game)); $('hostLobby').classList.toggle('solo', isSolo(game));
      if (isSolo(game)) renderChainLobby();
      $('actHostPlay').checked = game.hostPlay !== false; $('actHostPlay').disabled = !!watch || game.phase !== 'lobby';
      if (isAct(game)) renderDeck();
      const hp = players[DEVICE_ID], meHtml = !watch && isAct(game) && game.hostPlay !== false && hp && hp.name
        ? `<span>${esc(t_('actMeAs', { who: (hp.av ? hp.av + ' ' : '') + hp.name }))}${hostTagH({ host: DEVICE_ID }, DEVICE_ID)}</span> <button type="button" class="linkBtn">${esc(t_('hostEdit'))}</button>` : '';
      if ($('actMe').dataset.h !== meHtml) { $('actMe').dataset.h = meHtml; $('actMe').innerHTML = meHtml; }
      document.querySelectorAll('#teamCount [data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
      $('joinBox').dataset.n = n; $('lobbyMain').classList.toggle('many', n > 2); document.querySelector('.drawLayout').classList.toggle('many', n > 2);
      document.querySelectorAll('.joinCol[data-team], .stRow[data-team]').forEach(el => el.classList.toggle('hidden', !T.includes(el.dataset.team)));
      for (const t of T) {
        const on = drOk(t), bd = teams[t] && teams[t].online && !on; // bd: máy vẽ đang nối nhưng bị chặn
        $('st' + t).className = 'st' + (on ? ' on' : '');
        // Đội đã có máy vẽ: làm mờ QR + ẩn link ở phòng chờ để người khác không quét được nữa
        $('qr' + t).closest('.joinCol').classList.toggle('joined', !!on);
        // Tên người chơi trên thẻ đội (Quan): "✏️ 🐧 Minh", máy gợi ý "🗣️ Lan, Hùng"
        const who = p => p && p.name ? (AVATARS.includes(p.av) ? p.av + ' ' : '') + String(p.name).slice(0, 20) : '', wd = on && who(teams[t].who);
        $('st' + t).textContent = on ? (wd ? '✏️ ' + wd : t_('connected')) : bd ? (who(teams[t].who) ? who(teams[t].who) + ' · ' : '') + t_('plStBlocked') : t_('notJoined');
        const gn = guideCount(teams[t]), gw = Object.entries((teams[t] && teams[t].guides) || {}).filter(([id, v]) => v === true && !isBlk(id)).map(([id]) => who(((teams[t].gwho) || {})[id])).filter(Boolean);
        $('gst' + t).className = 'st' + (gn ? ' on' : ''); $('gst' + t).textContent = gn ? (gw.length ? '🗣️ ' + gw.join(', ') + (gn > gw.length ? ` +${gn - gw.length}` : '') : t_('guidesOn', { n: gn })) : t_('notJoined');
        const lv = streams[t], img = online && game.phase === 'drawing' && lv && lv.r === game.round && lv.img;
        $('lv' + t).classList.toggle('hidden', !img); if (img && $('lv' + t).getAttribute('src') !== img) $('lv' + t).src = img;
        if (!$('nm' + t).querySelector('input')) showName(t);
        const done = drawings[game.round] && drawings[game.round][t];
        $('d' + t).className = 'st' + (done ? ' done' : on ? ' on' : '');
        const html = done || !on ? `${esc(teamName(teams, t))}: ${done ? t_('submitted') : bd ? '🚫 ' + esc(t_('plStBlocked')) : t_('disconnected')}`
          : `<span>${esc(teamName(teams, t))}</span><span class="drawAnim" title="${t_('drawingNow')}"><svg viewBox="0 0 120 34"><path d="M4,24 C18,4 30,30 44,14 S70,4 80,22 S104,30 116,10"/></svg><span class="pencil">✏️</span></span>`;
        if ($('d' + t).dataset.h !== html) { $('d' + t).dataset.h = html; $('d' + t).innerHTML = html; }
      }
    }

    let lastRendered = '';
    function render() {
      document.body.classList.toggle('soloRoom', isSolo(game)); plPaint();
      document.querySelectorAll('.rNum').forEach(e => e.textContent = `${game.round || ''}/${game.totalRounds || ''}`);
      // Ván xong: lưu vào album (một lần), rồi hiện nút "Xem lại & tải tranh"
      if (game.phase === 'final' && !game.archive && !watch && !archiving && !isSolo(game)) { archiving = true; // Activity / Tam sao: trọng tài lưu
        archiveGame(room, game, teams).then(id => save({ archive: id })).catch(e => console.warn('archive', e)).finally(() => { archiving = false; }); }
      $('btnAlbum').classList.toggle('hidden', !(game.phase === 'final' && game.archive));
      const key = [game.phase, game.round, game.revealTeam, game.restartId || '', nTeams(game)].join('|');
      if (key === lastRendered && game.phase !== 'reveal' && !isSolo(game)) return;
      const changed = key !== lastRendered; lastRendered = key;
      Santa.learn(game.custom); // ảnh tự thêm mà máy này (khán giả) chưa biết
      if (game.phase === 'lobby') show('hostLobby');
      else if (isChain(game) && game.phase === 'chain') { show('hostChain'); renderChain(); }
      else if (isChain(game) && (game.phase === 'show' || game.phase === 'final')) { show('hostStory'); renderStory(); }
      else if (isAct(game) && (game.phase === 'act' || game.phase === 'final')) { if (!hostDraws()) show('hostAct'); renderAct(); }
      else if (game.phase === 'drawing' || game.phase === 'collect') {
        show('hostDraw');
        const pose = game.order[(game.round - 1) % game.order.length];
        $('modelSvg').innerHTML = Santa.render(pose); $('poseName').textContent = Santa.name(pose); $('poseName').classList.toggle('long', Santa.name(pose).length > 60); document.querySelector('.drawLayout').classList.toggle('wide', Santa.isWide(pose));
        $('btnStopEarly').classList.toggle('hidden', game.phase !== 'drawing'); $('btnPause').classList.toggle('hidden', game.phase !== 'drawing'); $('btnNewPic').classList.toggle('hidden', game.phase !== 'drawing'); resetNewPic();
        if (game.phase === 'collect') { $('timer').textContent = t_('timeUp'); $('timer').classList.remove('warn'); }
      } else if (game.phase === 'reveal') { show('hostReveal'); if (changed) setupReveal(); else updateNextBtn(); }
      else if (game.phase === 'roundEnd' || game.phase === 'final') { show('hostResult'); renderResult(); }
      renderTeams(); if (game.phase === 'drawing') pauseBtn();
    }

    // vòng lặp đồng hồ
    let lastSec = null;
    setInterval(() => {
      if (game.phase !== 'drawing') return;
      if (game.paused) { $('timer').textContent = '⏸ ' + fmt(game.remain); $('timer').classList.remove('warn'); return; }
      const left = game.endsAt - net.now();
      $('timer').textContent = fmt(left); $('timer').classList.toggle('warn', left < 10000);
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSec && sec <= 5 && sec > 0) beep(660);
      lastSec = sec;
      if (left <= 0) { beep(440, 0.6); save({ phase: 'collect', collectAt: net.now() }); }
    }, 200);

    let collectTimer = null;
    function maybeFinishCollect() {
      if (game.phase !== 'collect') return;
      const d = drawings[game.round] || {};
      const go = () => { if (game.phase === 'collect') save({ phase: 'reveal', revealTeam: revealSeq(game, game.round)[0] }); };
      if (teamsOf(game).every(t => d[t])) { clearTimeout(collectTimer); setTimeout(go, 800); }
      else if (!collectTimer) collectTimer = setTimeout(() => { collectTimer = null; go(); }, 8000);
    }
    net.on(room, 'game/phase', p => { if (p === 'collect') { collectTimer = null; setTimeout(maybeFinishCollect, 50); } });

    // Thử micro ở phòng chờ: im lặng một chút để đo nền, rồi vỗ tay thử 5 giây
    let micTesting = false;
    $('btnMic').onclick = () => $('micModal').classList.remove('hidden');
    $('micClose').onclick = () => { if (!micTesting) $('micModal').classList.add('hidden'); };
    $('btnMicTest').onclick = async () => {
      if (micTesting) return; micTesting = true; $('btnMicTest').disabled = true;
      const msg = $('micMsg'), fill = $('micFill'); msg.className = 'micMsg'; msg.removeAttribute('data-i18n');
      try {
        await meter.init();
        msg.textContent = t_('quiet'); await meter.calibrate(1200);
        msg.textContent = t_('micClapNow');
        const res = await meter.measure(5000, ({ claps, above, remain }) => {
          fill.style.width = Math.min(100, above / 35 * 100) + '%';
          msg.textContent = t_('micLive', { n: claps, s: Math.ceil(remain / 1000) });
        });
        fill.style.width = '0';
        if (res.peak >= 6) { msg.textContent = t_('micOk', { n: res.claps }); msg.classList.add('ok'); }
        else { msg.textContent = t_('micQuiet'); msg.classList.add('bad'); }
      } catch (e) { msg.textContent = t_('micBad', { err: e.message }); msg.classList.add('bad'); }
      micTesting = false; $('btnMicTest').disabled = false;
    };
    $('btnStart').onclick = async () => {
      if (isChain(game)) return startChainGame();
      if (isAct(game)) return startActGame();
      const T = teamsOf(game);
      if (!T.every(t => teams[t] && teams[t].online)) return;
      countPlay(isOnline(game) ? 'online' : 'hall');
      wakeLock(); beep(880, 0.05);
      try { await meter.init(); } catch (e) { alert(t_('micFail', { err: e.message })); }
      const order = enabledPoses().sort(() => Math.random() - 0.5); // chỉ các hình được chọn trong Cài đặt
      const dur = Math.max(5, Math.round(parseFloat($('setDur').value || 3) * 60));
      await net.set(room, 'drawings', null); net.set(room, 'fans', null).catch(() => {});
      await Promise.all(['stream', 'chat'].map(k => net.set(room, k, null).catch(() => {})));
      await net.set(room, 'game', { phase: 'drawing', ...(isOnline(game) ? { play: 'online' } : {}), fans: $('setFans').checked, round: 1, totalRounds: Math.max(1, parseInt($('setRounds').value) || 4),
        duration: dur, measure: Math.max(3, parseInt($('setMeasure').value) || 8), order, custom: customMap(order), endsAt: net.now() + dur * 1000,
        teamCount: T.length, scores: zeroScores(T.length), results: {}, gameId: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    };
    $('btnStopEarly').onclick = () => save({ endsAt: net.now(), paused: false });
    $('btnPause').onclick = () => {
      if (game.phase !== 'drawing') return;
      if (game.paused) save({ paused: false, endsAt: net.now() + (game.remain || 0) });
      else save({ paused: true, remain: Math.max(0, game.endsAt - net.now()) });
    };
    // Chơi lại lượt này với hình khác (khi hình này đã vẽ rồi)
    const resetNewPic = () => $('newPicModal').classList.add('hidden');
    $('btnNewPic').onclick = () => { if (game.phase === 'drawing') $('newPicModal').classList.remove('hidden'); };
    $('newPicNo').onclick = resetNewPic;
    $('newPicYes').onclick = async () => {
      resetNewPic();
      if (game.phase !== 'drawing' || !game.order) return;
      const order = [...game.order], i = (game.round - 1) % order.length;
      // ưu tiên hình chưa chơi (các vị trí sau lượt hiện tại), nếu hết thì lấy bất kỳ hình khác
      const future = []; for (let k = game.round; k < order.length; k++) future.push(k);
      const k = future.length ? future[Math.floor(Math.random() * future.length)] : (i + 1 + Math.floor(Math.random() * (order.length - 1))) % order.length;
      [order[i], order[k]] = [order[k], order[i]];
      try {
        await net.set(room, `drawings/${game.round}`, null);
        await save({ order, endsAt: net.now() + game.duration * 1000, paused: false, remain: null, restartId: Date.now() });
      } catch (e) { alert(e.message); }
    };
    const pauseBtn = () => { $('btnPause').textContent = t_(game.paused ? 'resume' : 'pause'); $('btnPause').classList.toggle('green', !!game.paused); };

    // ---- chấm bài ----
    let measuring = false;
    function setupReveal() {
      const t = game.revealTeam, r = game.round, img = drawings[r] && drawings[r][t];
      const pose = game.order[(r - 1) % game.order.length];
      $('revTeam').textContent = teamName(teams, t); $('revTeam').className = 't' + t;
      $('revImg').classList.toggle('hidden', !img); $('revMissing').classList.toggle('hidden', !!img);
      if (img) $('revImg').src = img;
      $('refSvg').innerHTML = Santa.render(pose);
      const res = (game.results && game.results[r] && game.results[r][t]);
      $('clapNum').textContent = res ? res.claps : 0; $('barFill').style.width = '0';
      $('manualClaps').value = res ? res.claps : '';
      $('meterMsg').className = 'meterMsg'; $('meterMsg').textContent = res ? t_('measured') : t_(watch ? 'watchWaitClap' : 'pressMeasure');
      measuredUI(!!res);
      updateNextBtn(); fanUI();
    }
    function updateNextBtn() {
      const r = game.round, t = game.revealTeam;
      const res = game.results && game.results[r] || {}, next = revealSeq(game, r).find(x => x !== t && !res[x]);
      const b = $('btnNextTeam');
      b.classList.toggle('hidden', !res[t]);
      b.textContent = next ? t_('nextTeam', { team: teamName(teams, next) }) : t_('seeRound');
    }
    async function saveClaps(claps, fans) { // fans = {claps, n}: phần của khán giả (đã cộng trong claps)
      const r = game.round, t = game.revealTeam, v = fans && fans.n ? { claps, fans: fans.claps, fanN: fans.n } : { claps };
      // cập nhật ngay tại chỗ, không chờ Firebase báo về (tránh nút "Tiếp" không hiện)
      game.results = game.results || {}; game.results[r] = { ...(game.results[r] || {}), [t]: v };
      updateNextBtn();
      await net.set(room, `game/results/${r}/${t}`, v);
      updateNextBtn();
    }
    $('btnManual').onclick = async () => { const v = parseInt($('manualClaps').value); if (isNaN(v)) return;
      $('clapNum').textContent = v; await saveClaps(v); measuredUI(true); };
    $('btnMeasure').onclick = async () => {
      if (measuring) return; measuring = true; $('btnMeasure').disabled = true;
      const msg = $('meterMsg'), r = game.round, t = game.revealTeam;
      let fanSum = 0, fanN = 0, offFans = null;
      try {
        await meter.init();
        // Khán giả góp tiếng vỗ tay: mỗi máy ghi fans/<r>/<t>/<máy> = số tiếng vỗ tay của nó (đo lại thì xoá số cũ)
        if (game.fans !== false) { await net.set(room, `fans/${r}/${t}`, null).catch(() => {});
          offFans = net.on(room, `fans/${r}/${t}`, v => { const a = Object.values(v || {}).map(x => Math.max(0, Math.round(+x) || 0)).filter(x => x > 0);
            fanSum = a.reduce((s, x) => s + x, 0); fanN = a.length; }); }
        if (!meter.calibratedRound || meter.calibratedRound !== game.round) {
          msg.className = 'meterMsg'; msg.textContent = t_('quiet'); net.set(room, 'live', { claps: 0, above: 0, k: 'quiet', r: game.round, t: game.revealTeam, at: Date.now() }).catch(() => {});
          await meter.calibrate(1500); meter.calibratedRound = game.round;
        }
        for (const c of ['3', '2', '1']) { msg.className = 'meterMsg go'; msg.textContent = c; beep(600); await new Promise(r => setTimeout(r, 800)); }
        msg.textContent = t_('clapNow'); beep(1000, 0.3);
        let lastLive = 0; clapFx.h = clapFx.f = clapFx.lh = clapFx.lf = 0;
        // f = phần của khán giả trong claps: máy khán giả hiện emoji riêng cho phần này
        const live = (claps, above, k, p) => net.set(room, 'live', { claps, above, f: fanSum, k, p: p || null, r: game.round, t: game.revealTeam, at: Date.now() }).catch(() => {});
        live(0, 0, 'clapNow');
        const res = await meter.measure(game.measure * 1000, ({ claps: mine, above, remain }) => {
          const claps = mine + fanSum;
          if (Date.now() - lastLive > 250) { lastLive = Date.now(); live(claps, above, 'secLeft', { s: Math.ceil(remain / 1000) }); }
          $('clapNum').textContent = claps;
          $('barFill').style.width = Math.min(100, above / 35 * 100) + '%';
          showClaps(mine, fanSum);
          msg.className = 'meterMsg'; msg.textContent = t_('secLeft', { s: Math.ceil(remain / 1000) });
        });
        $('barFill').style.width = '0';
        // máy khán giả bắt đầu đo trễ hơn một chút (mạng): chờ số cuối của họ
        if (offFans && fanN) { msg.textContent = t_('fanWait'); await new Promise(ok => setTimeout(ok, 1800)); }
        if (offFans) { offFans(); offFans = null; }
        showClaps(res.claps, fanSum);
        const total = res.claps + fanSum, fans = { claps: fanSum, n: fanN };
        const rk = fanN ? 'resultFans' : 'result', rp = { n: total, f: fanSum, k: fanN };
        $('clapNum').textContent = total; msg.textContent = t_(rk, rp); beep(1200, 0.2);
        live(total, 0, rk, rp);
        $('manualClaps').value = total;
        await saveClaps(total, fans);
        measuredUI(true);
      } catch (e) { msg.textContent = t_('micErr', { err: e.message }); $('hostReveal').classList.add('micFail'); }
      if (offFans) offFans();
      measuring = false; $('btnMeasure').disabled = false;
    };
    // Đã đo xong: ẩn nút đo to, chỉ còn nút "Tiếp" nổi bật; "Đo lại" là nút nhỏ phòng khi cần
    function measuredUI(done) {
      $('btnMeasure').classList.toggle('hidden', done); $('btnMeasure').disabled = false;
      $('btnRemeasure').classList.toggle('hidden', !done);
    }
    $('btnRemeasure').onclick = () => { measuredUI(false); $('btnMeasure').click(); };
    // Chỉ tiếng vỗ tay đo bằng micro máy chủ mới bay lên 👏; phần của khán giả bay lên bằng emoji khác (Quan)
    // clapFx.h / .f = số đã hiện hiệu ứng, .lh / .lf = số nhận lần trước (số giảm = lượt đo mới)
    const FAN_FX = ['🙌', '💖', '🎉', '⭐', '🥳'], clapFx = { h: 0, f: 0, lh: 0, lf: 0 };
    function showClaps(h, f) { // h = máy chủ, f = khán giả
      if (h < clapFx.lh) clapFx.h = 0; if (f < clapFx.lf) clapFx.f = 0; clapFx.lh = h; clapFx.lf = f;
      while (clapFx.h < h) { clapFx.h += 3; spawnClap(false); }
      while (clapFx.f < f) { clapFx.f += 2; spawnClap(true); }
    }
    function spawnClap(fan) {
      const p = document.createElement('div'); p.className = fan ? 'clapP fan' : 'clapP';
      p.textContent = fan ? FAN_FX[Math.floor(Math.random() * FAN_FX.length)] : '👏';
      p.style.left = Math.random() * 95 + '%'; $('clapRain').appendChild(p); setTimeout(() => p.remove(), 1900);
    }
    $('btnNextTeam').onclick = async () => {
      const r = game.round, t = game.revealTeam, T = teamsOf(game);
      const res = (game.results && game.results[r]) || {}, next = revealSeq(game, r).find(x => x !== t && !res[x]);
      if (next) return save({ revealTeam: next });
      // Đội vỗ tay to nhất thắng lượt (bằng nhau thì cùng thắng); winner = 'A', 'AC'… hoặc 'draw'
      const w = topTeams(T, x => res[x] ? res[x].claps : 0), winner = w.length ? w.join('') : 'draw';
      const scores = { ...zeroScores(T.length), ...(game.scores || {}) };
      w.forEach(x => scores[x] = (scores[x] || 0) + 1);
      await net.set(room, `game/results/${r}/winner`, winner);
      await save({ phase: r >= game.totalRounds ? 'final' : 'roundEnd', scores, revealTeam: null });
    };
    // khán giả: nhận số tiếng vỗ tay trực tiếp từ máy C
    if (watch) { let liveSeen = false;
      net.on(room, 'live', v => {
        const first = !liveSeen; liveSeen = true; lastLive = v;
        if (!v || game.phase !== 'reveal' || v.r !== game.round || v.t !== game.revealTeam) return;
        if (!first) fanLive(v); // giá trị cũ lúc mới mở trang không tính
        $('clapNum').textContent = v.claps || 0; $('barFill').style.width = Math.min(100, (v.above || 0) / 35 * 100) + '%';
        const m = $('meterMsg'); m.className = 'meterMsg'; m.textContent = t_(v.k, v.p || undefined);
        if (v.k === 'clapNow') clapFx.h = clapFx.f = clapFx.lh = clapFx.lf = 0;
        const f = Math.max(0, +v.f || 0); showClaps(Math.max(0, (v.claps || 0) - f), f);
      });
    }
    // ---- khán giả góp tiếng vỗ tay (Quan) ----
    // Máy khán giả bấm 🙌: dùng micro của nó (cần HTTPS hoặc localhost), không có micro thì bấm nút 👏 (mỗi lần = 2).
    // Đo theo nhịp máy C qua "live": 'quiet' = đo tiếng ồn nền, 'clapNow' = đo trong game.measure giây.
    let fan = null, fanBusy = false, lastLive = null;
    const FAN_TAP = 2;
    function fanUI() {
      const on = watch && game.fans !== false && game.phase === 'reveal';
      $('fanBox').classList.toggle('hidden', !on); if (!on) return;
      $('btnFanJoin').classList.toggle('hidden', !!fan);
      if (!fanBusy) { $('btnFanTap').classList.add('hidden'); $('fanMsg').textContent = fan ? t_(fan.mode === 'mic' ? 'fanMic' : 'fanTap') : ''; }
    }
    $('btnFanJoin').onclick = async () => {
      if (fan || fanBusy) return; fanBusy = true; $('btnFanJoin').disabled = true;
      try { await meter.init(); $('fanMsg').textContent = t_('fanQuiet'); await meter.calibrate(1200); fan = { mode: 'mic' }; }
      catch (e) { fan = { mode: 'tap' }; }
      fan.at = lastLive && lastLive.at; // lượt đo đang diễn ra (nếu có) thì bỏ qua
      fanBusy = false; $('btnFanJoin').disabled = false; fanUI();
    };
    async function fanLive(v) {
      if (!fan || fanBusy || game.fans === false) return;
      if (v.k === 'quiet' && fan.mode === 'mic') { fanBusy = true; $('fanMsg').textContent = t_('fanQuiet');
        try { await meter.calibrate(1400); } catch (e) {} fanBusy = false; fanUI(); return; }
      if (v.k !== 'clapNow' || v.at === fan.at) return;
      fan.at = v.at; fanBusy = true;
      const path = `fans/${v.r}/${v.t}/${DEVICE_ID}`, ms = (game.measure || 8) * 1000, msg = $('fanMsg');
      let lastW = 0, n = 0;
      const put = (x, force) => { msg.textContent = t_('fanMine', { n: x });
        if (force || Date.now() - lastW > 400) { lastW = Date.now(); return net.set(room, path, x).catch(() => {}); } };
      try {
        if (fan.mode === 'mic') n = (await meter.measure(ms, ({ claps }) => put(claps))).claps;
        else {
          const b = $('btnFanTap'); let lastTap = 0; b.classList.remove('hidden');
          b.onpointerdown = e => { e.preventDefault(); const now = performance.now(); if (now - lastTap < 80) return; lastTap = now; n += FAN_TAP; put(n); };
          put(0, true); await new Promise(ok => setTimeout(ok, ms)); b.onpointerdown = null; b.classList.add('hidden');
        }
        await put(n, true);
      } catch (e) {}
      fanBusy = false; $('btnFanJoin').classList.toggle('hidden', !!fan);
    }
    net.on(room, 'game/results', v => { if (v) game.results = v; if (game.phase === 'reveal') updateNextBtn(); });

    let quietFx = false;
    window.addEventListener('langchange', () => {
      renderTeams();
      if (game.phase === 'drawing') pauseBtn();
      lastRendered = ''; quietFx = true; if (!measuring) render(); else renderTeams(); quietFx = false;
      if (game.phase === 'reveal') updateNextBtn();
    });
    function renderResult() {
      const r = game.round, res = (game.results && game.results[r]) || {}, T = teamsOf(game), sc = { ...zeroScores(T.length), ...(game.scores || {}) };
      const final = game.phase === 'final', many = T.length > 2;
      const claps = t => res[t] ? res[t].claps || 0 : 0, tot = t => totalClaps(game.results, t);
      const val = t => final ? (sc[t] || 0) : claps(t);
      const wins = final ? topTeams(T, val) : (res.winner && res.winner !== 'draw' ? res.winner.split('') : []);
      const names = ts => ts.map(t => teamName(teams, t)).join(' & ');
      // Xếp hạng (đồng hạng khi bằng điểm); 3–4 đội: thẻ xếp theo hạng, có huy chương. Chung cuộc: bằng lượt thắng thì xếp theo tổng vỗ tay (chỉ để sắp thẻ)
      const rankOf = t => 1 + T.filter(x => val(x) > val(t)).length, MEDAL = ['', '🥇', '🥈', '🥉', '4️⃣'];
      const sorted = [...T].sort((x, y) => val(y) - val(x) || (final ? tot(y) - tot(x) : 0) || T.indexOf(x) - T.indexOf(y));
      $('versus').classList.toggle('many', many); $('versus').dataset.n = T.length;
      document.querySelector('#versus .vs-mid').classList.toggle('hidden', many);
      for (const t of ALL_TEAMS) {
        const col = $('res' + t), on = T.includes(t);
        col.classList.toggle('hidden', !on);
        if (!on) { Fireworks.stop(col); continue; }
        const img = drawings[r] && drawings[r][t];
        col.style.order = many ? sorted.indexOf(t) : '';
        col.querySelector('.rank').textContent = many ? MEDAL[rankOf(t)] + ' ' : '';
        col.querySelector('.rName').textContent = teamName(teams, t);
        col.querySelector('img').src = img || 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><text x="200" y="160" text-anchor="middle" font-size="24">' + t_('noImg') + '</text></svg>');
        col.querySelector('.claps').textContent = final ? t_((sc[t] || 0) === 1 ? 'roundWon1' : 'roundsWon', { n: sc[t] || 0 }) : `${claps(t)} 👏`;
        // Chung cuộc: luôn cho thấy tổng số tiếng vỗ tay của đội để mọi người hiểu vì sao đội nào thắng
        const sub = col.querySelector('.clapSub');
        sub.textContent = final ? t_('clapsTotal', { n: tot(t) }) : ''; sub.classList.toggle('hidden', !final);
        const win = wins.includes(t);
        col.classList.toggle('win', win);
        const cg = col.querySelector('.congrats'), box = col;
        if (win) { cg.textContent = final ? t_('congratsChamp') : I18N.pick('congrats'); cg.classList.remove('hidden');
          if (!quietFx) Fireworks.start(box, final ? 10000 : 6000); }
        else { cg.classList.add('hidden'); Fireworks.stop(box); }
      }
      // Hoà: nói rõ là các đội bằng điểm nhau (không phải lỗi game)
      const top = T.filter(t => val(t) === Math.max(...T.map(val)));
      const tie = top.length > 1 ? t_(final ? 'tieRounds' : 'tieClaps', { team: names(top), n: val(top[0]) }) : '';
      $('tieLine').textContent = tie; $('tieLine').classList.toggle('hidden', !tie);
      $('hostResult').classList.toggle('dense', final || !!tie);
      const list = (f, ico) => sorted.map(t => `${teamName(teams, t)} ${f(t)} ${ico}`).join(' · ');
      if (final) {
        $('resTitle').textContent = wins.length === 1 ? t_('champion', { team: names(wins) }) : wins.length ? t_('champions', { team: names(wins) }) : t_('drawAll');
        $('scoreLine').textContent = t_('finalScore', { list: list(t => sc[t] || 0, '⭐') });
        $('btnNextRound').textContent = t_('playAgain');
        if (wins.length && !quietFx) for (let i = 0; i < 40; i++) setTimeout(spawnClapRes, i * 60);
      } else {
        $('resTitle').textContent = !wins.length ? t_('roundDraw', { r }) : t_(wins.length > 1 ? 'roundWinN' : 'roundWin', { r, team: names(wins) });
        $('scoreLine').textContent = '⭐ ' + sorted.map(t => `${teamName(teams, t)} ${sc[t] || 0}`).join(' · ') + ' ⭐';
        $('btnNextRound').textContent = t_('nextRound', { r: r + 1 });
      }
    }
    function spawnClapRes() { const p = document.createElement('div'); p.className = 'clapP'; p.textContent = ['🎉', '🎅', '⭐', '🎁'][Math.floor(Math.random() * 4)];
      p.style.left = Math.random() * 95 + '%'; p.style.position = 'fixed'; document.body.appendChild(p); setTimeout(() => p.remove(), 1700); }
    $('btnNextRound').onclick = async () => {
      if (game.phase === 'final') { await net.set(room, 'drawings', null); await Promise.all(['stream', 'chat'].map(k => net.set(room, k, null).catch(() => {})));
        return net.set(room, 'game', { phase: 'lobby', teamCount: nTeams(game), scores: zeroScores(nTeams(game)), ...(isOnline(game) ? { play: 'online' } : {}) }); }
      const r = game.round + 1;
      await save({ phase: 'drawing', round: r, endsAt: net.now() + game.duration * 1000, paused: false });
    };
  }

  /* ================= MÁY VẼ (A / B) ================= */
  // Mỗi tab có một mã máy riêng (sessionStorage: giữ nguyên khi tải lại trang, khác nhau giữa các tab);
  // mỗi đội chỉ có một máy vẽ (teams/<t>/device). Tab "nhân bản" chép cả sessionStorage, nên hỏi các tab khác qua
  // BroadcastChannel: nếu có tab đang dùng cùng mã thì tạo mã mới.
  const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  let DEVICE_ID = sessionStorage.getItem('santa-device') || newId(); sessionStorage.setItem('santa-device', DEVICE_ID);
  const PAGE = newId(), tabCh = window.BroadcastChannel ? new BroadcastChannel('santa-tabs') : null;
  if (tabCh) tabCh.onmessage = e => { if (e.data && e.data.q === DEVICE_ID && e.data.from !== PAGE) tabCh.postMessage({ dup: DEVICE_ID }); };
  let slotClaimed = false; // vừa nhận lại chỗ bằng QR 📱: giữ mã máy cũ dù tab cũ (cùng trình duyệt) vẫn đang mở
  const uniqueTabId = () => new Promise(ok => { if (!tabCh || slotClaimed) return ok();
    const ch = new BroadcastChannel('santa-tabs'), my = DEVICE_ID;
    ch.onmessage = e => { if (e.data && e.data.dup === my && DEVICE_ID === my) { DEVICE_ID = newId(); sessionStorage.setItem('santa-device', DEVICE_ID); } };
    ch.postMessage({ q: my, from: PAGE }); setTimeout(() => { ch.close(); ok(); }, 250); });
  // Bảng vẽ + công cụ (bút sáp, cọ, hình dán, tẩy, xô sơn…): dùng chung cho máy vẽ của đội và chế độ Tam sao thất bản
  function setupBoardUI() {
    const board = new Board($('board'));
    const fit = () => { const w = $('board').parentElement, W = w.clientWidth, c = $('pChat');
      // iPad dọc + khung chat mở: bảng vẽ chỉ cao vừa đủ, phần còn lại bên dưới dành cho khung chat
      w.parentElement.style.flex = matchMedia('(orientation: portrait)').matches && !c.classList.contains('hidden') && !c.classList.contains('min') ? `0 1 ${Math.round(W * 3 / 4) + 12}px` : '';
      const H = w.clientHeight;
      const s = Math.min(W / 4, H / 3); $('board').style.width = s * 4 + 'px'; $('board').style.height = s * 3 + 'px'; };
    window.addEventListener('resize', fit); fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe($('board').parentElement);

    const toolBtns = () => document.querySelectorAll('#brushCol [data-w], #bEraser, #bFill, #bSelect');
    document.querySelectorAll('#brushCol [data-w]').forEach(b => b.onclick = () => {
      toolBtns().forEach(x => x.classList.remove('on')); b.classList.add('on'); board.width = +b.dataset.w; board.brush = b.dataset.brush || ''; board.eraser = false; board.fillMode = false; board.selectMode = false; });
    // Ô xem trước của từng cọ: nét mẫu đúng loại cọ, độ dày và màu đang chọn
    const paintPreviews = c => { $('brushCol').classList.toggle('lightC', c === '#ffffff');
      document.querySelectorAll('#brushCol .brush').forEach(b => Board.preview(b.querySelector('canvas'), b.dataset.brush || '', +b.dataset.w, c, 1.4)); };
    paintPreviews('#1d1d1d');
    let lastW = document.querySelector('#brushCol [data-w].on'); const defW = lastW;
    document.querySelectorAll('#brushCol [data-w]').forEach(b => b.addEventListener('click', () => lastW = b));
    $('bEraser').onclick = () => { toolBtns().forEach(x => x.classList.remove('on')); $('bEraser').classList.add('on'); board.eraser = true; board.fillMode = false; board.selectMode = false; };
    $('bFill').onclick = () => { toolBtns().forEach(x => x.classList.remove('on')); $('bFill').classList.add('on'); board.fillMode = true; board.eraser = false; board.selectMode = false; };
    // 👆 Công cụ chọn: chạm vào hình dán đã đặt để chọn lại (vẽ bằng công cụ khác thì vẽ đè lên hình dán bình thường)
    $('bSelect').onclick = () => { toolBtns().forEach(x => x.classList.remove('on')); $('bSelect').classList.add('on'); board.selectMode = true; board.fillMode = false; board.eraser = false; };
    // Bảng màu bên trái
    const COLORS = ['#1d1d1d', '#7a7a7a', '#e53935', '#ff7a1a', '#ffc83d', '#7cd84a', '#1e9e4a', '#39b8ff', '#2f5bff', '#8b5cf6', '#ff6fb5', '#8d5a2b', '#f6c7a1', '#ffffff'];
    // Mỗi màu là một cây bút sáp (SVG) chĩa vào bảng vẽ; màu đang chọn to hơn và nhô ra
    const crayon = c => `<svg viewBox="0 0 100 30" aria-hidden="true"><g stroke="rgba(42,35,80,.35)" stroke-width="1.5" stroke-linejoin="round">`
      + `<rect x="1" y="3" width="66" height="24" rx="4" fill="${c}"/><rect x="14" y="3" width="34" height="24" fill="#fff" fill-opacity=".28"/>`
      + `<path d="M67 3 L88 11 L88 19 L67 27 Z" fill="#f4d3a6"/><path d="M88 11 L99 15 L88 19 Z" fill="${c}"/></g>`
      + `<rect x="4" y="6" width="58" height="3" rx="1.5" fill="#fff" opacity=".35"/></svg>`;
    $('palette').innerHTML = COLORS.map(c => `<button class="swatch${c === '#1d1d1d' ? ' on' : ''}" data-c="${c}" aria-label="${c}">${crayon(c)}</button>`).join('');
    board.color = '#1d1d1d';
    $('palette').onclick = e => { const b = e.target.closest('.swatch'); if (!b) return;
      document.querySelectorAll('.swatch').forEach(x => x.classList.remove('on')); b.classList.add('on'); board.color = b.dataset.c; paintPreviews(b.dataset.c); if (stk) { stk.color = b.dataset.c; board.moveSticker(stk, stk.x, stk.y, stk.size); } $('bFill').style.color = b.dataset.c; $('bSticker').style.color = b.dataset.c; if (!tray.classList.contains('hidden')) renderTray();
      // Chọn bút sáp khi đang dùng tẩy hoặc xô sơn: quay về cọ vẽ đã chọn trước đó (xô sơn chỉ đổi màu theo)
      // Đang chọn hình dán: đổi màu hình rồi dán cố định, để chạm tiếp lên bảng là vẽ được ngay
      if (stk) finishSticker();
      if (board.eraser || board.fillMode || board.selectMode) (lastW || document.querySelector('#brushCol [data-w]')).click(); };
    // Chỉ hiện tuỳ chọn "bỏ qua chạm tay" khi máy thật sự dùng bút cảm ứng
    board.onpen = () => $('penOpt').classList.remove('hidden');
    board.width = 8;
    // ===== Hình dán: kéo từ khay thả vào bảng, kéo để di chuyển, kéo góc để đổi cỡ, ✖ để xoá; chạm ra ngoài là dán cố định =====
    const tray = $('stickerTray'), sel = $('stickerSel'); let stk = null, stkOrig = null; // stkOrig: trạng thái cũ khi chọn lại hình đã đặt (để Undo)
    const renderTray = () => {
      // dựng các ô một lần rồi chỉ vẽ lại (Safari dọn canvas cũ rất chậm: không tạo 9 canvas mới mỗi lần mở khay)
      if (!tray.querySelector('.stk')) tray.innerHTML = Board.STICKERS.map(k => `<button class="stk" data-k="${k}"><canvas width="96" height="96"></canvas></button>`).join('');
      tray.querySelectorAll('.stk').forEach(b => { const x = b.querySelector('canvas').getContext('2d'); x.clearRect(0, 0, 96, 96); Board.drawSticker(x, { sticker: b.dataset.k, x: 48, y: 48, size: 84, color: board.color }); });
      const r = $('bSticker').getBoundingClientRect();
      tray.style.left = (r.right + 12) + 'px'; tray.style.top = Math.max(8, Math.min(innerHeight - 330, r.top - 140)) + 'px';
    };
    const placeSel = () => {
      if (!stk) { sel.classList.add('hidden'); return; }
      const wr = sel.parentElement.getBoundingClientRect(), [cx, cy, k] = board.toClient(stk.x, stk.y), sz = stk.size * k;
      Object.assign(sel.style, { left: (cx - wr.left - sz / 2) + 'px', top: (cy - wr.top - sz / 2) + 'px', width: sz + 'px', height: sz + 'px', transform: `rotate(${stk.rot || 0}rad)` });
      sel.classList.remove('hidden');
    };
    function finishSticker() { if (stk) { stk = null; board.doneSticker(); } stkOrig = null; sel.classList.add('hidden'); }
    // Lượt vẽ mới (Activity / Tam sao thất bản): công cụ về mặc định (bút dạ, màu đen). Trước đây tẩy / màu trắng / 👆 / xô sơn
    // của lượt vẽ trước vẫn còn, nên chạm vào bảng không thấy nét nào và người chơi tưởng bị treo (playtest 20.12, chỉ tải lại trang mới hết)
    function resetTools() {
      finishSticker(); tray.classList.add('hidden'); if ($('bClear').dataset.arm) clearOff();
      const sw = $('palette').querySelector('.swatch[data-c="#1d1d1d"]'); if (sw) sw.click();
      if (defW) defW.click();
    }
    $('bSticker').onclick = () => { finishSticker(); if (!board.enabled) return; renderTray(); tray.classList.toggle('hidden'); };
    tray.addEventListener('pointerdown', e => {
      const b = e.target.closest('.stk'); if (!b) return; e.preventDefault();
      const kind = b.dataset.k, x0 = e.clientX, y0 = e.clientY; let ghost = null;
      const mv = ev => {
        if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) {
          ghost = document.createElement('canvas'); ghost.width = ghost.height = 96; ghost.className = 'stkGhost';
          ghost.getContext('2d').drawImage(b.querySelector('canvas'), 0, 0); document.body.appendChild(ghost); tray.classList.add('hidden'); }
        if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        tray.classList.add('hidden'); let x = 600, y = 450;
        if (ghost) { ghost.remove(); ghost.width = ghost.height = 0; const r = $('board').getBoundingClientRect();
          if (ev.type === 'pointercancel' || ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
          [x, y] = board.toLogical(ev.clientX, ev.clientY); }
        if (!board.enabled) return;
        finishSticker(); stk = board.addSticker(kind, x, y, 240, board.color); placeSel();
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    // Chỉnh hình đang chọn: kéo thân = di chuyển, nút ⟳ = xoay, nút góc = đổi cỡ, ✖ = xoá;
    // trên iPad: hai ngón tay để xoay + phóng to/thu nhỏ. Chạm ra ngoài (một ngón) = dán cố định.
    const ptrs = new Map(); let gest = null;
    const startGesture = () => {
      const ps = [...ptrs.values()].map(p => board.toLogical(p.x, p.y));
      if (ps.length >= 2) { const [a, b] = ps; gest = { mode: 'pinch', d0: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, a0: Math.atan2(b[1] - a[1], b[0] - a[0]),
        m0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], x0: stk.x, y0: stk.y, s0: stk.size, r0: stk.rot || 0 }; }
      else if (gest && gest.mode !== 'pinch') { const [x, y] = ps[0]; Object.assign(gest, { lx: x, ly: y, x0: stk.x, y0: stk.y }); }
    };
    const onMove = ev => {
      if (!stk || !gest || !ptrs.has(ev.pointerId)) return; ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); ev.preventDefault();
      const [x, y] = board.toLogical(ev.clientX, ev.clientY);
      if (gest.mode === 'pinch' && ptrs.size >= 2) { const [a, b] = [...ptrs.values()].map(p => board.toLogical(p.x, p.y));
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        board.moveSticker(stk, gest.x0 + m[0] - gest.m0[0], gest.y0 + m[1] - gest.m0[1], gest.s0 * d / gest.d0, gest.r0 + ang - gest.a0); }
      else if (gest.mode === 'rotate') board.moveSticker(stk, stk.x, stk.y, stk.size, Math.atan2(y - stk.y, x - stk.x) + Math.PI / 2);
      else if (gest.mode === 'resize') { const r = -(stk.rot || 0), dx = x - stk.x, dy = y - stk.y;
        const rx = dx * Math.cos(r) - dy * Math.sin(r), ry = dx * Math.sin(r) + dy * Math.cos(r);
        board.moveSticker(stk, stk.x, stk.y, Math.max(Math.abs(rx), Math.abs(ry)) * 2); }
      else if (gest.mode === 'move') board.moveSticker(stk, gest.x0 + x - gest.lx, gest.y0 + y - gest.ly, stk.size);
      placeSel();
    };
    const onUp = ev => { if (!ptrs.delete(ev.pointerId)) return;
      if (!ptrs.size) { gest = null; removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp); }
      else if (stk) { gest = { mode: 'move' }; startGesture(); } };
    $('board').parentElement.addEventListener('pointerdown', e => {
      let fresh = false;
      if (!stk) { // chạm vào hình dán đã đặt (chỉ khi đang dùng công cụ 👆): chọn lại để di chuyển, đổi cỡ, xoay, đổi màu, xoá
        if (!board.enabled || !board.selectMode || e.target !== $('board')) return;
        const [x, y] = board.toLogical(e.clientX, e.clientY), hit = board.hitSticker(x, y); if (!hit) return;
        stkOrig = { x: hit.x, y: hit.y, size: hit.size, rot: hit.rot, color: hit.color, idx: board.strokes.indexOf(hit) };
        stk = board.editSticker(hit); placeSel(); fresh = true;
      }
      const onSel = fresh || sel.contains(e.target);
      if (!onSel && !ptrs.size) { finishSticker(); e.stopPropagation(); e.preventDefault(); return; } // chạm ra ngoài: dán cố định
      e.stopPropagation(); e.preventDefault();
      const lay = e.target.closest('.stkFwd, .stkBack');
      if (lay) { if (!ptrs.size) { board.layerSticker(stk, lay.classList.contains('stkFwd') ? 1 : -1); placeSel(); } return; }
      if (e.target.closest('.stkDel') && !ptrs.size) { board.removeSticker(stk); stk = null; stkOrig = null; sel.classList.add('hidden'); return; }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { gest = { mode: e.target.closest('.stkRot') ? 'rotate' : e.target.closest('.stkResize') ? 'resize' : 'move' };
        addEventListener('pointermove', onMove, { passive: false }); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp); }
      startGesture();
    }, true);
    document.addEventListener('pointerdown', e => { if (!tray.classList.contains('hidden') && !tray.contains(e.target) && !e.target.closest('#bSticker')) tray.classList.add('hidden'); }, true);
    // chọn công cụ khác cũng là xong hình đang chỉnh
    document.querySelectorAll('#brushCol [data-w], #bFill, #bEraser, #bClear').forEach(b => b.addEventListener('pointerdown', finishSticker));
    window.addEventListener('resize', placeSel);
    $('bUndo').onclick = () => {
      if (stk && stkOrig) { const { idx, ...o } = stkOrig; Object.assign(stk, o); if (stk.rot == null) delete stk.rot;
        const i = board.strokes.indexOf(stk); board.strokes.splice(i, 1); board.strokes.splice(idx, 0, stk); board.redraw(); finishSticker(); return; } // chọn lại hình cũ: trả về như trước
      if (stk) { board.removeSticker(stk); stk = null; sel.classList.add('hidden'); return; } board.undo(); };
    // Xoá hết: bấm 2 lần (lần đầu nút đỏ hỏi "Chắc chưa?")
    const clearLb = () => $('bClear').querySelector('.daLb'), clearOff = () => { delete $('bClear').dataset.arm; $('bClear').classList.remove('arm'); clearLb().textContent = t_('clearS'); };
    $('bClear').onclick = () => { if (board.isEmpty()) return; if ($('bClear').dataset.arm) { board.clear(); clearOff(); }
      else { $('bClear').dataset.arm = 1; $('bClear').classList.add('arm'); clearLb().textContent = t_('clearSure'); setTimeout(clearOff, 2500); } };
    $('bPenOnly').onchange = e => board.penOnly = e.target.checked;
    $('bFull').onclick = () => { const d = document.documentElement; (document.fullscreenElement ? document.exitFullscreen() : (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d)); setTimeout(fit, 300); };
    return { board, finishSticker, fit, resetTools };
  }
  // Khung chat bên phải bảng vẽ (lời gợi ý chữ / giọng nói). set(list, số tin mới), play(tin thoại), reset()
  function pChatUI(fit) {
    let chatList = [];
    const voice = new Audio();
    // iPad chỉ cho phát âm thanh sau một lần chạm: lần chạm đầu tiên phát một tiếng im lặng để "mở khoá" loa
    document.addEventListener('pointerdown', () => { if (!vSrc) { voice.src = SILENT_WAV; voice.play().catch(() => {}); } }, { capture: true, once: true });
    // Tin nhắn thoại: bấm nút ▶ thì nó mở rộng thành một bảng nhỏ có nút ⏸/▶ và thanh tiến trình dạng sóng âm (bấm vào sóng để tua)
    const VBARS = 28, vPeaks = {};
    let vKey = null, vSrc = null, vRaf = 0, vCtx = null;
    const ICO_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
    const ICO_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor"/></svg>';
    const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    // sóng giả (khi trình duyệt không giải mã được): cố định theo mã tin nhắn để lần nào vẽ cũng giống nhau
    const fakePeaks = k => { let h = 7; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      return Array.from({ length: VBARS }, (_, i) => { h = (h * 1103515245 + 12345) >>> 0; const env = Math.sin(Math.PI * (i + .5) / VBARS) * .6 + .4; return Math.max(.15, env * (.35 + .65 * ((h >>> 16) % 1000) / 1000)); }); };
    // sóng thật: giải mã tiếng, lấy độ lớn trung bình của từng đoạn
    async function loadPeaks(m) {
      if (vPeaks[m.k] && !vPeaks[m.k].fake) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        vCtx = vCtx || new AC();
        const buf = await (await fetch(m.voice)).arrayBuffer();
        const ab = await new Promise((ok, no) => { const p = vCtx.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); });
        const d = ab.getChannelData(0), n = Math.floor(d.length / VBARS); if (!n) return;
        const rms = Array.from({ length: VBARS }, (_, i) => { let q = 0; for (let j = i * n; j < (i + 1) * n; j += 4) q += d[j] * d[j]; return Math.sqrt(q / (n / 4)); });
        const mx = Math.max(...rms) || 1; vPeaks[m.k] = rms.map(v => Math.max(.12, v / mx));
        const el = vEl(m.k); if (el && el.classList.contains('vPanel')) el.outerHTML = voiceHtml(m);
      } catch (e) {}
    }
    const peaksOf = k => vPeaks[k] || (vPeaks[k] = Object.assign(fakePeaks(k), { fake: true }));
    const vDur = m => (vSrc === m.k && isFinite(voice.duration) && voice.duration > 0) ? voice.duration : Math.max(1, m.dur || 1);
    const vEl = k => $('pChatLog').querySelector(`[data-k="${CSS.escape(k)}"]`);
    function voiceHtml(m) {
      if (m.k !== vKey) return `<button class="vMsg" data-k="${esc(m.k)}">▶ 🔊 ${Math.round(m.dur || 1)}s</button>`;
      const on = vSrc === m.k && !voice.paused, d = vDur(m), t = vSrc === m.k ? voice.currentTime : 0;
      const bars = peaksOf(m.k).map(h => `<i style="height:${Math.round(h * 100)}%"></i>`).join('');
      return `<span class="vPanel${on ? ' on' : ''}" data-k="${esc(m.k)}"><button class="vPlay" title="${esc(t_(on ? 'voicePause' : 'voicePlay'))}">${on ? ICO_PAUSE : ICO_PLAY}</button>` +
        `<span class="vWave" style="--p:${Math.min(1, t / d).toFixed(3)}"><span class="vBars">${bars}</span><span class="vBars vDone" aria-hidden="true">${bars}</span></span>` +
        `<span class="vTime">${mmss(on || t ? t : d)}</span></span>`;
    }
    // cập nhật bảng đang mở: nút ⏸/▶, thanh sóng, thời gian
    function vTick() {
      cancelAnimationFrame(vRaf);
      const m = chatList.find(x => x.k === vKey), el = vKey && vEl(vKey); if (!m || !el || !el.classList.contains('vPanel')) return;
      const on = vSrc === vKey && !voice.paused, t = vSrc === vKey ? voice.currentTime : 0, d = vDur(m);
      if (el.classList.contains('on') !== on) { el.classList.toggle('on', on); const b = el.querySelector('.vPlay'); b.innerHTML = on ? ICO_PAUSE : ICO_PLAY; b.title = t_(on ? 'voicePause' : 'voicePlay'); }
      el.querySelector('.vWave').style.setProperty('--p', Math.min(1, t / d).toFixed(3));
      el.querySelector('.vTime').textContent = mmss(on || t ? t : d);
      if (on) vRaf = requestAnimationFrame(vTick);
    }
    ['play', 'playing', 'pause', 'ended', 'loadedmetadata', 'durationchange'].forEach(ev => voice.addEventListener(ev, vTick));
    voice.addEventListener('ended', () => { if (vSrc) { voice.currentTime = 0; vTick(); } });
    // mở bảng của tin m (bảng cũ thu lại thành nút) và phát từ đầu
    const playVoice = m => { if (!m || !m.voice) return;
      const old = vKey; vKey = m.k; vSrc = m.k; voice.src = m.voice; voice.play().catch(() => vTick());
      [old, m.k].forEach(k => { const el = k && vEl(k), x = k && chatList.find(y => y.k === k); if (el && x) el.outerHTML = voiceHtml(x); });
      loadPeaks(m); };
    // Khung chat bên phải (dạng app chat): tin cũ ở trên, tin mới nhất ở dưới cùng, to và nền vàng. Bấm tiêu đề để thu gọn / mở ra
    let chatMin = false, unread = 0;
    try { chatMin = localStorage.getItem('santa-chat-min') === '1'; } catch (e) {}
    const setMin = v => { chatMin = v; $('pChat').classList.toggle('min', v); if (!v) unread = 0; badge();
      try { localStorage.setItem('santa-chat-min', v ? '1' : ''); } catch (e) {} fit(); if (!v) { const l = $('pChatLog'); l.scrollTop = l.scrollHeight; } };
    const badge = () => { $('pChatBadge').textContent = unread > 9 ? '9+' : unread; $('pChatBadge').classList.toggle('hidden', !chatMin || !unread); };
    $('pChatHead').onclick = () => setMin(!chatMin);
    function renderPChat(ping) {
      const log = $('pChatLog');
      log.innerHTML = chatList.length ? chatList.map((m, i) => chatBubble(m, 'in' + (i === chatList.length - 1 ? ' last' : ''), voiceHtml)).join('')
        : `<div class="chatEmpty">${esc(t_('pChatEmpty'))}</div>`;
      log.scrollTop = log.scrollHeight; vTick();
      if (ping) { if (chatMin) { unread += ping; badge(); } $('pChat').classList.remove('ping'); void $('pChat').offsetWidth; $('pChat').classList.add('ping'); }
    }
    setMin(chatMin);
    $('pChatLog').onclick = e => {
      const b = e.target.closest('.vMsg'); if (b) return playVoice(chatList.find(m => m.k === b.dataset.k));
      const pn = e.target.closest('.vPanel'), m = pn && chatList.find(x => x.k === pn.dataset.k); if (!m) return;
      const w = e.target.closest('.vWave');
      if (w) { // bấm vào sóng âm: tua đến chỗ đó
        const r = w.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        if (vSrc !== m.k) { vSrc = m.k; voice.src = m.voice; }
        const go = () => { try { voice.currentTime = f * vDur(m); } catch (er) {} voice.play().catch(() => {}); vTick(); };
        if (voice.readyState >= 1) go(); else voice.addEventListener('loadedmetadata', go, { once: true });
        return;
      }
      if (!e.target.closest('.vPlay')) return;
      if (vSrc === m.k && !voice.paused) voice.pause(); // ⏸ → dừng, nút biến lại thành ▶
      else { if (vSrc !== m.k) { vSrc = m.k; voice.src = m.voice; } voice.play().catch(() => {}); }
      vTick();
    };
    return { set(list, ping) { chatList = list; renderPChat(ping); }, reset() { chatList = []; vKey = vSrc = null; voice.pause(); renderPChat(); },
      play: playVoice, render: () => renderPChat(), open: () => { if (chatMin) setMin(false); } };
  }
  // Giữ ⬅ 5 giây mới rời bảng vẽ (Quan: trẻ con bấm nhầm). Vòng quanh nút giảm dần, hết vòng thì quay lại; thả tay sớm thì thôi
  function holdBack() {
      { const btn = $('pBack'), HOLD = 5000; let t0 = 0, raf = 0, hintTm = 0;
        const stop = () => { cancelAnimationFrame(raf); raf = 0; btn.classList.remove('holding'); btn.style.setProperty('--p', 1); };
        const tick = () => { const p = 1 - (performance.now() - t0) / HOLD;
          if (p > 0) { btn.style.setProperty('--p', p); raf = requestAnimationFrame(tick); return; }
          stop(); leaveGuard = null; try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {} navBack(); };
        btn.onpointerdown = e => { e.preventDefault(); if (raf) return; try { btn.setPointerCapture(e.pointerId); } catch (x) {}
          t0 = performance.now(); btn.classList.add('holding'); $('pBackHint').classList.add('hidden'); raf = requestAnimationFrame(tick); };
        btn.onpointerup = btn.onpointercancel = () => { if (!raf) return;
          if (performance.now() - t0 < HOLD) { clearTimeout(hintTm); $('pBackHint').classList.remove('hidden'); hintTm = setTimeout(() => $('pBackHint').classList.add('hidden'), 2500); }
          stop(); };
        btn.oncontextmenu = e => e.preventDefault(); }
  }
  // Nét vẽ lưu tạm trong localStorage (để tải lại trang không mất tranh) của các phòng cũ: xoá khi vào phòng khác,
  // nếu không sau vài buổi chơi localStorage (~5 MB) đầy và việc lưu tạm âm thầm hỏng
  const purgeStale = (pre, keep) => { try { Object.keys(localStorage).filter(k => k.startsWith(pre) && !k.startsWith(keep)).forEach(k => localStorage.removeItem(k)); } catch (e) {} };
  // 🚫 Vẽ mù: máy vẽ / máy gợi ý bị chặn không vẽ, không gửi gợi ý trong lượt vẽ. Bỏ chặn giữa lượt thì chơi lại từ lượt sau:
  // nhớ lượt (gameId:round) mà máy còn bị chặn (sessionStorage santa-blkr:<room>, giữ qua tải lại trang)
  function teamBench(room, getGame) {
    const key = 'santa-blkr:' + room; let r = ''; try { r = sessionStorage.getItem(key) || ''; } catch (e) {}
    const rk = () => { const g = getGame(); return (g.gameId || '') + ':' + (g.round || 0); };
    return { on() {
      const g = getGame(), live = g.phase === 'drawing' || g.phase === 'collect';
      if (isBlk(DEVICE_ID) && g.phase && g.phase !== 'lobby' && r !== rk()) { r = rk(); try { sessionStorage.setItem(key, r); } catch (e) {} }
      return live && (isBlk(DEVICE_ID) || r === rk()); } };
  }
  async function startPlayer(room, team, name, force) {
    const game0 = await net.get(room, 'game');
    if (!game0) throw new Error(t_('roomNotFound', { room }));
    if (!teamsOf(game0).includes(team)) throw new Error(t_('teamNotInRoom', { n: nTeams(game0) }));
    await assertOpen(room);
    // Đội đã có máy khác đang online: chặn, trừ khi bấm "Thay máy". Máy cũ đã tắt / mất mạng thì cho vào luôn (vào lại khi iPad hỏng)
    await uniqueTabId();
    const tm0 = (await net.get(room, `teams/${team}`)) || {};
    const swap = force && tm0.swap && force === tm0.swap;
    // 🚫 máy bị chặn không lấy được chỗ vẽ của đội khác (tải lại trang ở đội của mình thì được, vẫn chỉ xem); máy vẽ cũ bị chặn thì đội coi như trống
    const blkd = (await net.get(room, 'blocked').catch(() => null)) || {};
    if (blkd[DEVICE_ID] && tm0.device !== DEVICE_ID) throw new Error(t_('blkJoin'));
    if (!swap && tm0.online && tm0.device && tm0.device !== DEVICE_ID && !blkd[tm0.device]) { const e = new Error(t_('teamBusy')); e.busy = true; throw e; }
    if (swap) await net.set(room, `teams/${team}/swap`, null); // mã chỉ dùng được một lần
    await net.set(room, `teams/${team}/device`, DEVICE_ID);
    { const pf = loadProfile(); net.set(room, `teams/${team}/who`, pf ? { name: pf.name, av: pf.av || null } : null).catch(() => {}); } // tên người vẽ hiện trên thẻ đội (Quan)
    (history.state && history.state.scr === 'player' ? navSet : navPush)('player', `?room=${room}&team=${team}`);
    if (name) await net.set(room, `teams/${team}/name`, name);
    let stopPresence = net.presence(room, `teams/${team}/online`), kicked = false;
    show('player'); wakeLock(); setRoomChip(room);
    const { board, finishSticker, fit } = setupBoardUI();
    let game = {}, teams = {}, myRound = null, submitted = {}, myRestart, myGame;
    const bench = teamBench(room, () => game);
    // ⬅ trên bảng vẽ: về trang vào phòng; đang chơi thì hỏi trước. Trang trước không tự vào lại phòng (santa-noauto)
    leaveGuard = () => { const ok = kicked || game.phase === 'final' || confirm(t_('leaveBoard'));
      if (ok) try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {}
      return ok; };
    // Giữ ⬅ 5 giây mới rời bảng vẽ (Quan: trẻ con bấm nhầm). Vòng quanh nút giảm dần, hết vòng thì quay lại; thả tay sớm thì thôi
    holdBack();
    const pTeam = $('pTeam'); pTeam.className = 'pTeam ' + team;

    const overlay = html => { $('pOverlay').classList.toggle('hidden', !html); if (html) { delete $('pMsg').dataset.h; $('pMsg').innerHTML = html; } };
    // Bảng điểm nhỏ trên máy vẽ: đội mình in đậm, để thấy rõ khi các đội bằng điểm
    const scoreBox = (val, ico, sub) => { const T = teamsOf(game);
      const rows = [...T].sort((x, y) => val(y) - val(x) || (sub ? sub(y) - sub(x) : 0) || T.indexOf(x) - T.indexOf(y))
        .map(t => `<span class="${t === team ? 'me' : ''}">${esc(teamName(teams, t))}: ${val(t)} ${ico}${sub ? ` (${sub(t)} 👏)` : ''}</span>`);
      return `<div class="pScores">${rows.join('')}</div>`; };
    const keyPrefix = () => `santa-strokes:${room}:${team}:`;
    const saveKey = () => `${keyPrefix()}${game.gameId || ''}:${game.round}`;
    const purgeSaved = keep => { try { Object.keys(localStorage).filter(k => k.startsWith(keyPrefix()) && k !== keep).forEach(k => localStorage.removeItem(k)); } catch (e) {} };
    purgeStale('santa-strokes:', `santa-strokes:${room}:`);
    board.onchange = () => { streamDirty = true; try { localStorage.setItem(saveKey(), board.serialize()); } catch (e) {} };
    async function submit() {
      const r = game.round; if (kicked || !r || submitted[r] || bench.on()) return; submitted[r] = true;
      // vào lại sau khi đã nộp: không ghi đè bài đã gửi
      if (board.isEmpty() && await net.get(room, `drawings/${r}/${team}`)) { render(); return; }
      finishSticker(); board.enabled = false; overlay(t_('sending'));
      await net.set(room, `drawings/${r}/${team}`, board.exportImage());
      render();
    }
    net.on(room, 'teams', v => { teams = v || {}; pTeam.textContent = teamName(teams, team); });
    net.on(room, 'game', v => { game = v || {}; if (followGame(room, 'team', game)) return; setHelpCtx(game, 'draw'); render(); chatSync(); streamDirty = true; });
    // ===== Chơi online: nhận lời gợi ý (chữ / giọng nói) từ máy gợi ý của đội, gửi bản vẽ trực tiếp cho máy gợi ý =====
    let chatOff = null, chatR = null, heard = null, streamDirty = false;
    const pc = pChatUI(fit);
    function chatSync() {
      const on = isOnline(game) && !kicked && !bench.on();
      if ($('pChat').classList.contains('hidden') === on) { $('pChat').classList.toggle('hidden', !on); fit(); }
      const r = on && game.phase && game.phase !== 'lobby' ? game.round : null;
      if (r === chatR) return; chatR = r; if (chatOff) { chatOff(); chatOff = null; }
      heard = null; pc.reset();
      if (r) chatOff = net.on(room, `chat/${r}/${team}`, v => {
        const list = Object.entries(v || {}).map(([k, m]) => ({ k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0));
        const fresh = heard ? list.filter(m => !heard.has(m.k)) : []; // lần đầu (vào lại trang): không phát lại tin cũ
        heard = new Set(list.map(m => m.k)); pc.set(list, fresh.length);
        const v1 = fresh.filter(m => m.voice).pop(); if (v1 && game.phase === 'drawing') pc.play(v1);
      });
    }
    // Bản vẽ trực tiếp: ảnh nhỏ gửi tối đa ~1,5 lần mỗi giây khi bảng vẽ thay đổi
    $('board').addEventListener('pointermove', () => { if (board.enabled) streamDirty = true; });
    window.addEventListener('pointerup', () => { if (board.enabled) streamDirty = true; });
    setInterval(() => {
      if (!streamDirty || kicked || bench.on() || !isOnline(game) || game.phase !== 'drawing' || submitted[game.round] || document.hidden) return;
      streamDirty = false; net.set(room, `stream/${team}`, { img: board.snapshot(), r: game.round, at: net.now() }).catch(() => {});
    }, 700);
    // Máy khác đã thay chỗ máy này: dừng vẽ, không gửi bài, không báo online nữa; có nút lấy lại
    net.on(room, `teams/${team}/device`, v => {
      if (v && v !== DEVICE_ID && !kicked) { kicked = true; if (stopPresence) stopPresence(); stopPresence = null; finishSticker(); render(); chatSync(); }
    });
    function render() {
      const p = game.phase, r = game.round, me = teamName(teams, team);
      if (kicked) { board.enabled = false; $('pTimer').textContent = ''; overlay(t_('replaced')); return; }
      // 🚫 bị chặn trong lượt vẽ (hoặc vừa bỏ chặn giữa lượt): không vẽ, không nộp bài, chơi lại từ lượt sau
      if (bench.on()) { finishSticker(); board.enabled = false; $('pTimer').textContent = ''; overlay(t_(isBlk(DEVICE_ID) ? 'blkSpect' : 'blkNext')); return; }
      // ván mới (về sảnh, hoặc máy ngủ lỡ mất sảnh rồi gặp gameId khác): xoá bảng vẽ và nét đã lưu
      const newGame = p !== 'lobby' && game.gameId && myGame && game.gameId !== myGame;
      if (p === 'lobby' || newGame) { submitted = {}; myRound = null; if (!board.isEmpty()) board.clear(); purgeSaved(); }
      if (p !== 'lobby' && game.gameId) myGame = game.gameId;
      if (p === 'drawing') { // người dẫn đổi hình: xoá bảng vẽ, vẽ lại từ đầu
        const rid = game.restartId || 0;
        if (myRound === r && myRestart !== rid) { board.clear(); localStorage.removeItem(saveKey()); submitted[r] = false; }
        myRestart = rid;
      }
      if (p === 'drawing') {
        if (myRound !== r) { myRound = r; purgeSaved(saveKey()); const sv = localStorage.getItem(saveKey()); sv ? board.load(sv) : board.clear(); } // nét của lượt trước không cần nữa (bài đã nộp)
        if (!submitted[r]) {
          if (game.paused) { board.enabled = false; overlay(t_('pausedP')); $('pTimer').textContent = '⏸ ' + fmt(game.remain); return; }
          board.enabled = true; overlay(null); return; }
      }
      if (p === 'collect' && !submitted[r]) { if (myRound !== r) { myRound = r; const sv = localStorage.getItem(saveKey()); sv ? board.load(sv) : board.clear(); } submit(); return; }
      board.enabled = false; $('pTimer').textContent = '';
      const res = game.results && game.results[r];
      if (p === 'lobby' || !p) overlay(t_(isOnline(game) ? 'waitStartOnline' : 'waitStart', { team: esc(me), room: esc(room) }));
      else if (p === 'drawing' || p === 'collect') overlay(t_('waitOthers'));
      else if (p === 'reveal') overlay(game.revealTeam === team ? t_('judgingYou') : t_('judgingOther'));
      else if (p === 'roundEnd') { const won = res && res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
        overlay((won.includes(team) ? t_(won.length > 1 ? 'youTieRound' : 'youWinRound', { r }) : res && res.winner === 'draw' ? t_('roundDrawP', { r }) : t_('loseRound', { r })) +
          scoreBox(t => res && res[t] ? res[t].claps || 0 : 0, '👏')); }
      else if (p === 'final') { const sc = game.scores || {}, w = topTeams(teamsOf(game), t => sc[t] || 0);
        overlay((w.includes(team) ? t_('youChamp') : w.length ? t_('otherChamp') : t_('drawP')) +
          scoreBox(t => sc[t] || 0, '⭐', t => totalClaps(game.results, t)) +
          (game.archive ? `<br><a class="albLink" target="_blank" href="${esc(albumUrl(room, game.archive))}">${esc(t_('albumBtn'))}</a>` : '') + hostOwnLink()); }
    }
    watchBlocked(room, () => { render(); chatSync(); });
    window.addEventListener('langchange', () => { pTeam.textContent = teamName(teams, team); render(); pc.render(); });
    setInterval(() => {
      if (kicked || bench.on() || game.phase !== 'drawing' || game.paused) return;
      const left = game.endsAt - net.now();
      $('pTimer').textContent = '⏱ ' + fmt(left);
      if (left <= 0) submit();
    }, 250);
  }

  /* ================= Chơi online: MÁY GỢI Ý ================= */
  // Thấy hình mẫu và bản vẽ trực tiếp của máy vẽ cùng đội; gửi lời gợi ý bằng chữ hoặc giọng nói (chat/<lượt>/<đội>/<key>).
  // Một đội có thể có nhiều máy gợi ý (teams/<t>/guides/<máy> = true khi đang mở).
  const VOICE_MAX = 60; // giây mỗi tin nhắn thoại
  const VOICE_BYTES = 640000; // tự gửi sớm hơn nếu file ghi âm sắp quá 900k ký tự (base64 ×4/3), VD iPad bỏ qua audioBitsPerSecond
  // Ô gõ chữ + ghi âm kiểu WhatsApp (máy gợi ý, và lượt "tả" của Tam sao thất bản).
  // send(m) gửi {text} hoặc {voice, dur} và trả về Promise<true nếu đã gửi>; after() chạy khi ghi âm xong / huỷ.
  // live (tuỳ chọn, Activity tả bằng lời): {begin() -> {sid, path} | null, push(L, i, mẩu), end(L, số mẩu)} = gửi tiếng nói trực tiếp trong lúc ghi
  function voiceComposer(send, after, onRec, live) {
    let rec = null;
    $('gSendBtn').onclick = () => { const v = $('gText').value.trim().slice(0, 200); if (!v) return; $('gText').value = ''; send({ text: v }); $('gText').focus(); };
    $('gText').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) $('gSendBtn').click(); };
    const micMsg = (txt, bad) => { $('gMicMsg').textContent = txt || ''; $('gMicMsg').classList.toggle('bad', !!bad); };
    // Bấm 🎤: panel ghi âm kiểu WhatsApp che ô gõ chữ + nút Gửi (Quan): chấm đỏ + thời gian + sóng âm trực tiếp,
    // 🗑 xoá (không gửi), ⏸ tạm dừng / 🎤 ghi tiếp, nút gửi tròn xanh. Tự gửi khi đủ VOICE_MAX giây (không tính lúc tạm dừng; 5 giây cuối thời gian đỏ lên).
    const recPanel = (on, sending) => { const P = $('gRecPanel'); P.classList.toggle('hidden', !on); P.parentNode.classList.toggle('recording', !!on);
      P.classList.toggle('sending', !!sending); if (!on) P.classList.remove('paused');
      ['gRecSend', 'gRecCancel', 'gRecPause'].forEach(id => { $(id).disabled = !!sending; }); };
    const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    let starting = false;
    $('gMic').onclick = async () => {
      // chạm 2 lần nhanh (hoặc 🙋 + 🎤) trong lúc chờ quyền micro: trước đây mở 2 bộ ghi, bộ thứ nhất mất nút điều khiển,
      // giữ micro + AudioContext tới 60 giây rồi tự gửi thêm một tin trùng
      if (rec || starting) return; starting = true;
      try { await startRec(); } finally { starting = false; }
    };
    async function startRec() {
      micMsg('');
      // AudioContext tạo ngay trong lần bấm (iPad chỉ cho chạy âm thanh trong thao tác của người dùng)
      let ac = null; try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); } catch (e) {}
      const fail = m => { if (ac) ac.close().catch(() => {}); return micMsg(m, true); };
      if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fail(t_('micNo', { err: window.isSecureContext ? 'MediaRecorder' : 'HTTPS' }));
      let ms; try { ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { return fail(t_('micNo', { err: e.message })); }
      const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x));
      let mr; try { mr = new MediaRecorder(ms, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 }); }
      catch (e) { ms.getTracks().forEach(x => x.stop()); return fail(t_('micNo', { err: e.message })); }
      const parts = []; rec = mr; let cancelled = false, recMs = 0, runFrom = Date.now(), bytes = 0;
      // nghe trực tiếp: lấy mẫu micro (ScriptProcessor, chạy được cả trên iPad cũ), gửi mỗi LIVE_MS; lúc tạm dừng thì không gửi
      let lv = null;
      if (live && ac) try { const L = live.begin(); if (L) {
        const sp = ac.createScriptProcessor(4096, 1, 1), z = ac.createGain(), enc = liveEnc(ac.sampleRate); let seq = 0; z.gain.value = 0;
        ac.createMediaStreamSource(ms).connect(sp); sp.connect(z); z.connect(ac.destination);
        sp.onaudioprocess = e => { if (mr.state === 'recording') enc.add(e.inputBuffer.getChannelData(0)); };
        const flush = () => { const b = enc.take(); if (b) live.push(L, seq++, b); }, fi = setInterval(flush, LIVE_MS);
        lv = { sid: L.sid, end() { clearInterval(fi); flush(); sp.onaudioprocess = null; try { sp.disconnect(); } catch (e) {} live.end(L, seq); } };
      } } catch (e) { console.warn('live voice', e); lv = null; }
      const elapsed = () => (recMs + (mr.state === 'recording' ? Date.now() - runFrom : 0)) / 1000;
      // sóng âm: mỗi 100 ms thêm một vạch theo độ to của micro, vạch mới nhất ở bên phải
      let an = null, buf = null; const levels = [];
      try { an = ac.createAnalyser(); an.fftSize = 512;
        ac.createMediaStreamSource(ms).connect(an); buf = new Uint8Array(an.fftSize); } catch (e) { an = null; }
      const cv = $('gRecWave');
      const draw = () => { const w = cv.clientWidth, h = cv.clientHeight, dpr = window.devicePixelRatio || 1; if (!w) return;
        if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
        const step = 5, n = Math.floor(w / step), list = levels.slice(-n); g.fillStyle = '#8696a0';
        list.forEach((v, i) => { const bh = Math.max(3, v * h); const x = w - (list.length - i) * step;
          g.beginPath(); (g.roundRect ? g.roundRect(x, (h - bh) / 2, 3, bh, 1.5) : g.rect(x, (h - bh) / 2, 3, bh)); g.fill(); }); };
      const sample = () => { if (mr.state !== 'recording') return; let v = 0.05;
        if (an) { an.getByteTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) { const d = (buf[i] - 128) / 128; sum += d * d; }
          v = Math.min(1, Math.sqrt(Math.sqrt(sum / buf.length)) * 1.6); }
        levels.push(v); if (levels.length > 200) levels.shift(); draw(); };
      // Dừng ghi: cộng phần đang ghi vào recMs TRƯỚC khi stop(), vì sau stop() mr.state đã là 'inactive'
      // và elapsed() chỉ còn recMs (lỗi cũ: dur = 0 => "quá ngắn", không gửi gì).
      mr.finish = () => { if (mr.state === 'inactive') return;
        if (mr.state === 'recording') { recMs += Date.now() - runFrom; runFrom = Date.now(); }
        mr.stop(); };
      mr.ondataavailable = e => { if (e.data && e.data.size) { parts.push(e.data); bytes += e.data.size; if (bytes >= VOICE_BYTES) mr.finish(); } };
      const tick = () => { const el = elapsed(); $('gRecTime').textContent = mmss(Math.floor(Math.min(el, VOICE_MAX)));
        $('gRecTime').classList.toggle('ending', el >= VOICE_MAX - 5);
        if (el >= VOICE_MAX) mr.finish(); };
      const iv = setInterval(tick, 250), iw = setInterval(sample, 100);
      const canPause = typeof mr.pause === 'function';
      $('gRecPause').classList.toggle('hidden', !canPause);
      $('gRecPause').onclick = () => {
        if (mr.state === 'recording') { recMs += Date.now() - runFrom; mr.pause(); $('gRecPanel').classList.add('paused'); }
        else if (mr.state === 'paused') { runFrom = Date.now(); mr.resume(); $('gRecPanel').classList.remove('paused'); }
        tick(); };
      $('gRecSend').onclick = () => mr.finish();
      $('gRecCancel').onclick = () => { cancelled = true; mr.finish(); };
      mr.onstop = async () => {
        const dur = Math.round(Math.min(elapsed(), VOICE_MAX) * 10) / 10;
        clearInterval(iv); clearInterval(iw); if (lv) lv.end(); ms.getTracks().forEach(x => x.stop()); if (ac) ac.close().catch(() => {});
        const blob = new Blob(parts, { type: mr.mimeType || type || 'audio/webm' });
        const done = msg => { rec = null; $('gRecTime').classList.remove('ending'); recPanel(false); bgmMute('rec', false); if (onRec) onRec(false); after(); if (msg !== undefined) micMsg(...[].concat(msg)); };
        if (cancelled) return done('');
        if (dur < 0.6 || !blob.size) return done(t_('voiceShort'));
        recPanel(true, true); $('gRecTime').textContent = t_('voiceSending');
        const data = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(''); fr.readAsDataURL(blob); });
        if (!data || data.length > 900000) return done([t_('voiceBig'), true]);
        try { done(await send({ voice: data, dur, ...(lv ? { sid: lv.sid } : {}) }) ? t_('voiceSent') : ''); } catch (e) { done([e.message, true]); }
      };
      mr.start(1000); recPanel(true); tick(); draw(); bgmMute('rec', true); if (onRec) onRec(true);
    }
    return { get rec() { return rec; }, stop() { if (rec) rec.finish(); },
      // chờ tin thoại đang ghi được gửi xong (tối đa ~12 giây)
      async idle() { for (let i = 0; rec && i < 80; i++) await new Promise(r => setTimeout(r, 150)); } };
  }
  async function startGuide(room, team) {
    const game0 = await net.get(room, 'game');
    if (!game0) throw new Error(t_('roomNotFound', { room }));
    if (!teamsOf(game0).includes(team)) throw new Error(t_('teamNotInRoom', { n: nTeams(game0) }));
    await assertOpen(room);
    await uniqueTabId();
    (history.state && history.state.scr === 'guide' ? navSet : navPush)('guide', `?room=${room}&team=${team}&role=guide`);
    net.presence(room, `teams/${team}/guides/${DEVICE_ID}`);
    { const pf = loadProfile(); if (pf) net.set(room, `teams/${team}/gwho/${DEVICE_ID}`, { name: pf.name, av: pf.av || null }).catch(() => {}); }
    show('guide'); wakeLock(); setRoomChip(room);
    let game = {}, teams = {}, stream = null, drawing = null, chatList = [], subR = null, offs = [], lastModel = null, comp = null;
    const bench = teamBench(room, () => game);
    leaveGuard = () => { const ok = !game.phase || game.phase === 'lobby' || game.phase === 'final' || confirm(t_('leaveGuide'));
      if (ok) try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {}
      return ok; };
    $('gBack').onclick = () => { if (!leaveGuard || leaveGuard()) { leaveGuard = null; navBack(); } };
    const voice = new Audio();
    // lượt mới: theo dõi tin nhắn và bài đã nộp của lượt đó
    const subscribe = () => {
      const r = game.phase && game.phase !== 'lobby' ? game.round : null;
      if (r === subR) return; subR = r; offs.forEach(f => f()); offs = []; chatList = []; drawing = null; renderLog();
      if (!r) return;
      offs.push(net.on(room, `chat/${r}/${team}`, v => { chatList = Object.entries(v || {}).map(([k, m]) => ({ k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0)); renderLog(); }));
      offs.push(net.on(room, `drawings/${r}/${team}`, v => { drawing = v; render(); }));
    };
    net.on(room, 'teams', v => { teams = v || {}; render(); });
    net.on(room, `stream/${team}`, v => { stream = v; render(); });
    net.on(room, 'game', v => { game = v || {}; if (followGame(room, 'team', game)) return; setHelpCtx(game, 'guide'); subscribe(); render(); });
    const status = html => { if ($('gStatus').dataset.h !== html) { $('gStatus').dataset.h = html; $('gStatus').innerHTML = html; } };
    const scoreLine = (val, ico) => teamsOf(game).map(t => `<span class="${t === team ? 'me' : ''}">${esc(teamName(teams, t))}: ${val(t)} ${ico}</span>`).join(' · ');
    function render() {
      const p = game.phase, r = game.round, me = teamName(teams, team), online = isOnline(game);
      $('gTeam').textContent = me; $('gTeam').className = 'pTeam ' + team;
      Santa.learn(game.custom);
      const pose = p && p !== 'lobby' && game.order ? game.order[(r - 1) % game.order.length] : null;
      const mk = pose == null ? 'none|' + I18N.lang : pose + '|' + I18N.lang;
      if (mk !== lastModel) { lastModel = mk;
        $('gModel').innerHTML = pose == null ? `<div class="gEmpty">${esc(t_('gModelLater'))}</div>` : Santa.render(pose) + `<div class="gPoseName">${esc(Santa.name(pose))}</div>`; }
      const img = (p !== 'drawing' && drawing) || (pose != null && stream && stream.r === r ? stream.img : null);
      $('gLive').classList.toggle('hidden', !img); if (img && $('gLive').getAttribute('src') !== img) $('gLive').src = img;
      $('gLiveEmpty').classList.toggle('hidden', !!img); $('gLiveEmpty').textContent = t_(pose == null ? 'gModelLater' : 'liveEmpty');
      $('gLiveDot').classList.toggle('hidden', !(p === 'drawing' && img && !game.paused));
      const can = online && p === 'drawing' && !game.paused && !bench.on();
      $('gChat').classList.toggle('off', !can);
      const rec = comp && comp.rec;
      document.querySelectorAll('.gSend input, .gSend button, .gQuick button').forEach(b => { if (!rec || !b.closest('.gRecPanel')) b.disabled = !can; });
      if (!can && rec) rec.finish();
      const res = game.results && game.results[r];
      if (!online) status(t_('gHallMode'));
      else if (!p || p === 'lobby') status(t_('gWaitStart', { team: esc(me), room: esc(room) }));
      else if (p === 'drawing' && bench.on()) status(t_(isBlk(DEVICE_ID) ? 'blkSpect' : 'blkNext'));
      else if (p === 'drawing') status(game.paused ? t_('pausedP') : t_('gDescribe'));
      else if (p === 'collect') status(t_('timeUp'));
      else if (p === 'reveal') status(game.revealTeam === team ? t_('gJudgingYou') : t_('judgingOther'));
      else if (p === 'roundEnd') { const won = res && res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
        status((won.includes(team) ? t_(won.length > 1 ? 'youTieRound' : 'youWinRound', { r }) : res && res.winner === 'draw' ? t_('roundDrawP', { r }) : t_('loseRound', { r })) +
          '<div class="gScores">' + scoreLine(t => res && res[t] ? res[t].claps || 0 : 0, '👏') + '</div>'); }
      else if (p === 'final') { const sc = game.scores || {}, w = topTeams(teamsOf(game), t => sc[t] || 0);
        status((w.includes(team) ? t_('youChamp') : w.length ? t_('otherChamp') : t_('drawP')) + '<div class="gScores">' + scoreLine(t => sc[t] || 0, '⭐') + '</div>' +
          (game.archive ? `<a class="albLink" target="_blank" href="${esc(albumUrl(room, game.archive))}">${esc(t_('albumBtn'))}</a>` : '') + hostOwnLink()); }
    }
    setInterval(() => {
      if (game.phase !== 'drawing') { $('gTimer').textContent = ''; return; }
      $('gTimer').textContent = game.paused ? '⏸ ' + fmt(game.remain) : '⏱ ' + fmt(game.endsAt - net.now());
    }, 250);
    // ---- gửi lời gợi ý ----
    const send = m => { if (!isOnline(game) || game.phase !== 'drawing' || !game.round || bench.on()) return Promise.resolve(false);
      const at = net.now(), k = at.toString(36) + Math.random().toString(36).slice(2, 6);
      return net.set(room, `chat/${game.round}/${team}/${k}`, { ...m, at }).then(() => true); };
    comp = voiceComposer(send, () => render());
    const quick = () => { $('gQuick').innerHTML = t_('quickMsgs').map(q => `<button class="qMsg">${esc(q)}</button>`).join(''); render(); };
    quick();
    $('gQuick').onclick = e => { const b = e.target.closest('.qMsg'); if (b) send({ text: b.textContent }); };
    function renderLog() {
      const log = $('gLog');
      log.innerHTML = chatList.length ? chatList.map(m => chatBubble(m, 'out')).join('') : `<div class="chatEmpty">${esc(t_('gLogEmpty'))}</div>`;
      log.scrollTop = log.scrollHeight;
    }
    $('gLog').onclick = e => { const b = e.target.closest('.vMsg'), m = b && chatList.find(x => x.k === b.dataset.k); if (m) { voice.src = m.voice; voice.play().catch(() => {}); } };
    watchBlocked(room, () => render());
    window.addEventListener('langchange', () => { lastModel = null; quick(); renderLog(); });
  }

  /* ================= Tam sao thất bản (game.play = 'chain') =================
     Không chia đội: ≥ 3 người chơi, mỗi người một máy (players/<máy> = {name, at, online}).
     Lúc bắt đầu, máy C chốt vòng tròn game.ring = [máy...] (thứ tự vào phòng) và game.names.
     Có N câu chuyện (N = số người), mỗi câu chuyện N bước: bước chẵn = tả (chữ / giọng nói), bước lẻ = vẽ.
     Ở bước s, người thứ j làm câu chuyện i = (j - s) mod N, nên A gửi cho B, B gửi cho C, C gửi cho A.
     Dữ liệu: chain/s<i>/e<s> = {by, done, img} (vẽ) hoặc {by, done, msgs: {k: {text} | {voice, dur}, at}} (tả).
     Hết giờ (game.up) thì mọi máy tự gửi phần đang làm; máy C chuyển bước khi đủ bài hoặc sau 12 giây chờ.
     Xong bước cuối thì game.phase = 'final': mỗi máy tự trình diễn các câu chuyện dạng chat, độc lập (storyPlayer). */
  const isChain = g => !!g && g.play === 'chain';
  const isAct = g => !!g && g.play === 'activity';
  const isSolo = g => isChain(g) || isAct(g); // không chia đội: mỗi người một máy, vào phòng bằng tên
  const ACT_MIN = 2;
  const CH_MIN = 3;
  const chainN = g => ((g && g.ring) || []).length;
  const chStory = (g, j, s) => { const N = chainN(g); return ((j - s) % N + N) % N; }; // câu chuyện người j làm ở bước s
  const chWho = (g, i, s) => g.ring[(i + s) % chainN(g)]; // người làm bước s của câu chuyện i
  const chKind = s => s % 2 ? 'draw' : 'desc';
  const entMsgs = e => Object.entries((e && e.msgs) || {}).map(([k, m]) => ({ k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0));
  const entHas = e => !!e && (!!e.img || entMsgs(e).length > 0);
  // Đầu vào của bước s: bài của bước trước; nếu người đó không gửi gì thì lấy bài gần nhất có nội dung
  const chInput = (story, s) => { for (let k = s - 1; k >= 0; k--) { const e = story && story['e' + k]; if (entHas(e)) return { k, e }; } return null; };
  const CH_COLORS = ['#2f80ff', '#ff7a1a', '#16a34a', '#a855f7', '#e53935', '#0891b2', '#db2777', '#ca8a04', '#4f46e5', '#059669'];
  const chColor = (g, pid) => CH_COLORS[Math.max(0, ((g && g.ring) || []).indexOf(pid)) % CH_COLORS.length];
  const chName = (g, pid) => (g && g.names && g.names[pid]) || '?';
  // Avatar người chơi (Tam sao thất bản / Activity, Quan): chọn lúc vào phòng; ván cũ không có avatar thì dùng chữ cái đầu của tên
  const AVATARS = ['🎅', '🤶', '🧝', '⛄', '🦌', '🐧', '🐻', '🐼', '🐨', '🐱', '🐶', '🦊', '🐰', '🐯', '🦁', '🐸', '🐵', '🦄', '🐲', '🦉', '🐙', '🦖', '🐝', '👻'];
  const chAv = (g, pid) => (g && g.avs && g.avs[pid]) || [...chName(g, pid)][0] || '?';
  // Chủ phòng cũng chơi (Activity): sau tên có "(chủ phòng)" để mọi người biết (Quan). Chỉ để hiển thị, tên file vẫn dùng chName.
  const hostTagT = (g, pid) => g && g.host && g.host === pid ? ` (${t_('hostTag')})` : '';
  const hostTagH = (g, pid) => g && g.host && g.host === pid ? ` <small class="hostTag">(${esc(t_('hostTag'))})</small>` : '';
  const chAvName = (g, pid) => (g && g.avs && g.avs[pid] ? g.avs[pid] + ' ' : '') + chName(g, pid) + hostTagT(g, pid);
  const avTaken = (players, av, me) => Object.entries(players || {}).some(([id, p]) => id !== me && p && p.name && p.av === av);
  const avsOf = (ring, players) => Object.fromEntries(ring.filter(id => players[id] && AVATARS.includes(players[id].av)).map(id => [id, players[id].av]));
  // Tên người chơi không được trùng (Quan): so sánh không phân biệt hoa/thường và khoảng trắng thừa, giữ dấu (Lan ≠ Lân)
  const nameKey = s => String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const nameTaken = (players, name, me) => Object.entries(players || {}).some(([id, p]) => id !== me && p && nameKey(p.name) === nameKey(name));
  const nameTakenMsg = (players, name, me, noAsk) => { const base = String(name).trim().slice(0, 17); let n = 2; while (nameTaken(players, `${base} ${n}`, me)) n++;
    const holder = Object.values(players || {}).find(p => p && nameKey(p.name) === nameKey(name));
    return t_('chNameTaken', { name: String(name).trim(), alt: `${base} ${n}` }) + (holder && !holder.online && !noAsk ? ' ' + t_('rjAsk') : ''); };
  // Người giữ tên đó (để hiện nút "↩️ Đó là mình"): không tính máy C (chủ phòng)
  const nameHolder = (players, name, me) => Object.entries(players || {}).find(([id, p]) => id !== me && p && !p.host && nameKey(p.name) === nameKey(name));
  // Kiểm tra lại trên dữ liệu mới nhất ngay trước khi ghi (máy đã vào với tên này rồi thì cho vào lại)
  async function checkName(room, me, name, old) {
    if (old.name && nameKey(old.name) === nameKey(name)) return;
    const players = await net.get(room, 'players');
    if (nameTaken(players, name, me)) throw new Error(nameTakenMsg(players, name, me));
  }
  // 📱 Vào lại bằng máy khác (Quan): máy C tạo mã một lần players/<id>/swap; máy mới mở ?join=&as=<id>&swap=<mã> thì nhận mã máy cũ
  // (DEVICE_ID) và ghi players/<id>/gen = mã. Máy nào giữ mã máy đó mà gen khác gen của tab mình thì đã bị thay: không vào, tự rời phòng.
  const genKey = room => 'santa-gen:' + room;
  const myGen = room => { try { return sessionStorage.getItem(genKey(room)) || ''; } catch (e) { return ''; } };
  async function claimSlot(room, pid, tok) {
    const p = await net.get(room, `players/${pid}`);
    if (!p || !p.name || p.swap !== tok) return false;
    await net.update(room, `players/${pid}`, { swap: null, gen: tok });
    DEVICE_ID = pid; slotClaimed = true; try { sessionStorage.setItem('santa-device', pid); sessionStorage.setItem(genKey(room), tok); sessionStorage.removeItem('santa-noauto'); } catch (e) {}
    savePid(room, pid, tok);
    return true;
  }
  // Nhớ mã người chơi theo phòng trong localStorage (BUG-02, playtest 20.12): đóng tab / trình duyệt xoá tab / mở lại link trong tab mới
  // thì sessionStorage mất, máy có mã mới và không vào lại được chỗ cũ. Mở lại ?join=<phòng> trên cùng trình duyệt thì lấy lại mã cũ.
  const PIDS = 'santa-pids', pidKey = room => netKind() + ':' + room;
  const readPids = () => { try { const o = JSON.parse(localStorage.getItem(PIDS)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const savedPid = room => readPids()[pidKey(room)] || null;
  function savePid(room, id, gen) { try { const o = readPids(); o[pidKey(room)] = { id, gen: gen || '', t: Date.now() };
    const keep = Object.entries(o).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)).slice(0, 12);
    localStorage.setItem(PIDS, JSON.stringify(Object.fromEntries(keep))); } catch (e) {} }
  function forgetPid(room, id) { try { const o = readPids(); if (o[pidKey(room)] && o[pidKey(room)].id === id) { delete o[pidKey(room)]; localStorage.setItem(PIDS, JSON.stringify(o)); } } catch (e) {} }
  // Dùng mã người chơi đã lưu (chỉ khi máy hiện tại chưa có trong phòng mà mã cũ thì còn)
  function adoptPid(room, sv) { DEVICE_ID = sv.id; try { sessionStorage.setItem('santa-device', sv.id); if (sv.gen) sessionStorage.setItem(genKey(room), sv.gen); else sessionStorage.removeItem(genKey(room)); } catch (e) {} }
  // ↩️ "Đó là mình" (BUG-02): tên đã có người giữ nhưng máy đó không còn chạy (mất mạng, hết pin, tab bị đóng, máy khác…).
  // Hỏi máy cũ: ghi players/<id>/ping = mã; máy còn chạy trả lời players/<id>/pong = mã ngay (answerPing). Không ai trả lời sau
  // PING_MS thì nhận chỗ đó như mã 📱 của người dẫn (gen mới: máy cũ nếu sống lại sẽ tự rời phòng). Không cần chờ Firebase báo offline.
  const PING_MS = 3500;
  async function reclaimSlot(room, pid) {
    const p = await net.get(room, `players/${pid}`);
    if (!p || !p.name || p.host) throw new Error(t_('rjUsed'));
    const tok = newId();
    const alive = await new Promise(ok => { let off = null, done = false;
      const end = v => { if (done) return; done = true; clearTimeout(tm); if (off) off(); ok(v); };
      const tm = setTimeout(() => end(false), PING_MS);
      off = net.on(room, `players/${pid}/pong`, v => { if (v === tok) end(true); });
      net.set(room, `players/${pid}/ping`, { k: tok, at: net.now() }).catch(() => end(false)); });
    if (alive) { net.set(room, `players/${pid}/ping`, null).catch(() => {}); throw new Error(t_('rjLive', { name: p.name })); }
    await net.update(room, `players/${pid}`, { gen: tok, ping: null, pong: null, swap: null });
    DEVICE_ID = pid; slotClaimed = true; try { sessionStorage.setItem('santa-device', pid); sessionStorage.setItem(genKey(room), tok); sessionStorage.removeItem('santa-noauto'); } catch (e) {}
    savePid(room, pid, tok);
    return p;
  }
  // Máy đang chơi: trả lời ngay khi một máy khác hỏi "máy này còn chạy không?"
  const answerPing = (room, me) => net.on(room, `players/${me}/ping`, v => { if (v && v.k && DEVICE_ID === me) net.set(room, `players/${me}/pong`, v.k).catch(() => {}); });
  // Máy này đã được thay: lấy mã máy mới, quay về trang vào phòng và báo cho người dùng
  function replacedOut(room, stop) {
    if (stop) stop(); // bỏ onDisconnect, để máy mới không bị báo là offline
    forgetPid(room, DEVICE_ID); DEVICE_ID = newId();
    try { sessionStorage.setItem('santa-device', DEVICE_ID); sessionStorage.removeItem(genKey(room)); sessionStorage.setItem('santa-noauto', '1'); sessionStorage.setItem('santa-replaced', room); } catch (e) {}
    leaveGuard = null; location.replace(location.pathname + `?join=${room}` + location.search.replace(/^\?/, '&').split('&').filter(kv => /^(mode|lan)=/.test(kv)).map(kv => '&' + kv).join(''));
  }
  // Chủ phòng đổi trò ở phòng chờ (vd. Activity -> Tam sao thất bản, BUG-04): máy người chơi đang chạy màn của trò cũ,
  // nên tải lại trang vào phòng (?join=) để vào đúng trò; Tam sao / Activity tự vào lại bằng tên cũ, trò chia đội thì chọn đội
  const playKind = g => isChain(g) ? 'chain' : isAct(g) ? 'act' : 'team';
  let following = false;
  function followGame(room, kind, g) {
    if (!g || !g.phase || playKind(g) === kind) return false;
    if (following) return true; following = true;
    leaveGuard = null; try { sessionStorage.removeItem('santa-noauto'); } catch (e) {}
    location.replace(location.pathname + `?join=${room}` + location.search.replace(/^\?/, '&').split('&').filter(kv => /^(mode|lan)=/.test(kv)).map(kv => '&' + kv).join(''));
    return true;
  }
  // Gọi khi vào phòng (Tam sao / Activity): đã bị thay thì không cho vào; trả về hàm theo dõi để máy cũ sống lại cũng tự rời đi
  async function guardSlot(room, me) {
    const g = await net.get(room, `players/${me}/gen`);
    if (g && g !== myGen(room)) { forgetPid(room, DEVICE_ID); DEVICE_ID = newId(); try { sessionStorage.setItem('santa-device', DEVICE_ID); } catch (e) {} throw new Error(t_('rjReplaced')); }
  }
  const watchSlot = (room, me, stop) => net.on(room, `players/${me}/gen`, g => { if (g && g !== myGen(room)) replacedOut(room, stop()); });
  const chSecs = (v, d) => Math.max(15, Math.min(600, Math.round(parseFloat(v) || d)));
  // Thời gian trình diễn tự động: gõ chữ (ms mỗi ký tự, tối đa ST_TYPE_MAX), đọc, nghe tin thoại, xem tranh
  const ST_TYPE = 40, ST_TYPE_MAX = 4500, ST_STORY_GAP = 3000;
  const entChars = e => entMsgs(e).reduce((a, m) => a + (m.text ? [...m.text].length : 0), 0);
  const entVoice = e => entMsgs(e).reduce((a, m) => a + (m.voice ? Math.max(1, m.dur || 1) : 0), 0);
  const stTypeOut = c => Math.min(c * ST_TYPE, ST_TYPE_MAX);
  // bước vừa hiện đứng yên bao lâu trước khi người kế tiếp bắt đầu "gõ"
  const stDwell = e => { if (!entHas(e)) return 2200; if (e.img) return 6000;
    const c = entChars(e), v = entVoice(e); return stTypeOut(c) + (c ? 1800 + Math.min(c * 50, 6000) : 0) + (v ? v * 1000 + 1200 : 0); };
  // "… đang gõ / đang vẽ / đang ghi âm" hiện bao lâu trước khi bước s xuất hiện
  const stTypeMs = (e, s) => s % 2 ? 2600 : 1400 + Math.min(entChars(e) * 25, 2000);
  // Một câu chuyện dạng chat: mỗi bước là một bong bóng (người tả bên trái, người vẽ bên phải). dl = nút tải tranh (album)
  function storyHtml(g, story, i, n, dl, ty) {
    let h = '';
    for (let s = 0; s < Math.min(n, g.steps || chainN(g)); s++) {
      const e = (story && story['e' + s]) || {}, pid = e.by || chWho(g, i, s), nm = chName(g, pid), msgs = entMsgs(e);
      const act = t_(s === 0 ? 'stIdea' : s % 2 ? 'stDrew' : 'stDescribed'), img = imgSrc(e.img);
      const body = img ? `<img class="stImg" src="${img}" alt="">` + (dl ? `<button class="small albDl chDl" data-i="${i}" data-s="${s}">${esc(t_('download'))}</button>` : '')
        : msgs.length ? msgs.map(m => m.voice ? `<button class="vMsg stV" data-k="${esc(m.k)}">▶ 🔊 ${Math.round(m.dur || 1)}s</button>` : `<div class="stTxt">${esc(m.text || '')}</div>`).join('')
        : `<div class="stNone">${esc(t_('stNothing'))}</div>`;
      h += `<div class="stEnt ${s % 2 ? 'draw' : 'desc'}" data-i="${i}" data-s="${s}"><div class="stWho"><span class="stAv" style="background:${chColor(g, pid)}">${esc(chAv(g, pid))}</span><b>${esc(nm)}</b> <span class="stAct">${esc(act)}</span></div><div class="stBody">${body}</div></div>`;
    }
    const s = n, steps = g.steps || chainN(g);
    if (ty && s < steps) { // người kế tiếp "đang gõ…" (ba chấm nhảy như trong ứng dụng chat)
      const e = (story && story['e' + s]) || {}, pid = e.by || chWho(g, i, s), nm = chName(g, pid), msgs = entMsgs(e);
      const act = t_(s % 2 ? 'stDrawingNow' : msgs.length && msgs.every(m => m.voice) ? 'stRecNow' : 'stTypingNow');
      h += `<div class="stEnt typing ${s % 2 ? 'draw' : 'desc'}"><div class="stWho"><span class="stAv" style="background:${chColor(g, pid)}">${esc(chAv(g, pid))}</span><b>${esc(nm)}</b> <span class="stAct">${esc(act)}</span></div><div class="stBody"><div class="stDots"><i></i><i></i><i></i></div></div></div>`;
    }
    return h;
  }
  // Chữ của tin nhắn vừa đến hiện dần từng ký tự, như người đó đang gõ
  function stTypewriter(ent, scroll) {
    const els = [...ent.querySelectorAll('.stTxt')], texts = els.map(el => [...el.textContent]), total = texts.reduce((a, t) => a + t.length, 0);
    if (!total) return;
    const per = stTypeOut(total) / total; let k = 0, c = 0;
    els.forEach(el => { el.textContent = ''; el.classList.add('hidden'); });
    els[0].classList.remove('hidden'); els[0].classList.add('typingNow');
    const tick = () => {
      if (!ent.isConnected) return;
      if (c >= texts[k].length) { els[k].classList.remove('typingNow'); k++; c = 0;
        if (k >= els.length) { scroll(); return; }
        els[k].classList.remove('hidden'); els[k].classList.add('typingNow'); }
      c++; els[k].textContent = texts[k].slice(0, c).join('');
      if (c % 12 === 0) scroll();
      setTimeout(tick, per);
    };
    setTimeout(tick, per);
  }
  // Phát tin thoại trong câu chuyện (bấm ▶ 🔊), hoặc lần lượt cả bước vừa hiện (máy C tự phát)
  const stAudio = new Audio(); let stQueue = [];
  const stPlay = list => { stQueue = list.filter(m => m && m.voice); const nx = () => { const m = stQueue.shift(); if (!m) return; stAudio.onended = nx; stAudio.src = m.voice; stAudio.play().catch(() => {}); }; stAudio.pause(); nx(); };
  const stVoice = (btn, storyOf) => { const ent = btn.closest('.stEnt'); if (!ent) return;
    const story = storyOf(+ent.dataset.i), m = entMsgs(story && story['e' + ent.dataset.s]).find(x => x.k === btn.dataset.k); if (m) stPlay([m]); };
  // Màn hình câu chuyện (máy C, khán giả, máy người chơi): tiêu đề, nút chọn câu chuyện, đoạn chat
  function paintStory(g, story, i, n, final, maxI, ty) {
    const N = chainN(g);
    $('stTitle').textContent = (final ? t_('stEnd', { n: N }) + ' · ' : '') + t_('stTitle', { i: i + 1, n: N, name: chName(g, g.ring[i]) });
    const tabs = [...Array(N)].map((_, k) => `<button class="stTab${k === i ? ' on' : ''}" data-i="${k}"${k > maxI ? ' disabled' : ''} style="--c:${chColor(g, g.ring[k])}">${k + 1}</button>`).join('');
    if ($('stTabs').dataset.h !== tabs) { $('stTabs').dataset.h = tabs; $('stTabs').innerHTML = tabs; }
    const html = story === undefined && !ty ? '⏳' : storyHtml(g, story, i, n, false, ty), log = $('stLog');
    if (log.dataset.h === html) return false;
    const oldN = +(log.dataset.n || 0), oldTy = log.dataset.ty === '1', same = log.dataset.i === String(i);
    const grew = same && (n > oldN || (!!ty && !oldTy && n === oldN));
    log.dataset.h = html; log.dataset.i = i; log.dataset.n = n; log.dataset.ty = ty ? '1' : ''; log.innerHTML = html;
    const last = log.lastElementChild, scroll = () => last && last.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (grew && last) {
      last.classList.add('new'); setTimeout(scroll, 60);
      if (!last.classList.contains('typing')) stTypewriter(last, scroll);
    } else if (!same) log.scrollTop = 0;
    return true;
  }

  // Trình diễn câu chuyện trên từng máy, độc lập (Quan): máy C, người chơi và khán giả đều tự xem, không ai chờ ai.
  // Tự chạy như chat: "… đang gõ" → tin nhắn hiện dần → đứng yên cho mọi người đọc → bước sau → câu chuyện sau.
  // Mỗi máy có nút ⏸ / ▶, ⏩ hiện cả câu chuyện, chọn câu chuyện bất kỳ (bấm số), 🔁 xem lại khi hết.
  // st = {i, n, ty, p, end}: câu chuyện i, đã hiện n bước, ty = đang "gõ" bước n, p = tạm dừng, end = đã xem hết
  function storyPlayer(getGame, getStory, host) {
    const st = { i: 0, n: 0, ty: 1, p: false, end: false }; let key = null, timer = null, sig = '', last = null;
    const restart = k => { Object.assign(st, { i: k, n: 0, ty: 1, end: false }); sig = ''; };
    const P = {
      st,
      go(k) { restart(k); P.paint(); },
      all() { const g = getGame(); st.n = g.steps || chainN(g); st.ty = 0; sig = ''; P.paint(); },
      toggle() { if (st.end) { st.p = false; return P.go(0); } st.p = !st.p; if (st.p) stAudio.pause(); sig = ''; P.paint(); },
      paint() {
        const g = getGame(); if (!g.ring) return;
        const k = g.gameId || ''; if (k !== key) { key = k; st.p = false; restart(0); last = null; }
        const N = chainN(g), steps = g.steps || N, story = getStory(st.i);
        paintStory(g, story, st.i, st.n, st.end, N - 1, st.ty);
        $('stPause').textContent = t_(st.end ? 'stReplay' : st.p ? 'stResume' : 'stPause'); $('stPause').classList.toggle('paused', st.p);
        $('stAll').classList.toggle('hidden', st.n >= steps);
        $('stAgain').classList.toggle('hidden', !(host() && g.phase === 'final')); $('stAlbum').classList.toggle('hidden', !(g.phase === 'final' && g.archive)); $('stOwn').classList.toggle('hidden', !(g.phase === 'final' && !host()));
        if (last && last.i === st.i && st.n > last.n && story) stPlay(entMsgs(story['e' + (st.n - 1)]));
        last = { i: st.i, n: st.n };
        // hẹn bước tiếp theo
        const s2 = [st.i, st.n, st.ty ? 1 : 0, st.p ? 1 : 0, st.end ? 1 : 0, story === undefined ? 0 : 1].join(':');
        if (s2 === sig) return; sig = s2; clearTimeout(timer);
        if (st.p || st.end || story === undefined) return;
        const S = story || {}; let wait, next;
        if (st.ty) { wait = stTypeMs(S['e' + st.n], st.n); next = () => { st.n++; st.ty = 0; }; }
        else if (st.n < steps) { wait = stDwell(S['e' + (st.n - 1)]); next = () => { st.ty = 1; }; }
        else if (st.i < N - 1) { wait = stDwell(S['e' + (steps - 1)]) + ST_STORY_GAP; next = () => restart(st.i + 1); }
        else { wait = stDwell(S['e' + (steps - 1)]); next = () => { st.end = true; }; }
        timer = setTimeout(() => { if (sig !== s2) return; next(); sig = ''; P.paint(); }, wait);
      },
    };
    $('stPause').onclick = () => P.toggle();
    $('stAll').onclick = () => P.all();
    return P;
  }

  /* ---- Máy người chơi (Tam sao thất bản): tả trên màn hình "guide", vẽ trên bảng vẽ "player" ---- */
  async function startChain(room, name, av) {
    const game0 = await net.get(room, 'game');
    if (!game0) throw new Error(t_('roomNotFound', { room }));
    await assertOpen(room);
    await uniqueTabId();
    await guardSlot(room, DEVICE_ID);
    const me = DEVICE_ID, old = (await net.get(room, `players/${me}`)) || {};
    name = String(name || old.name || '').trim().slice(0, 20) || '?';
    await checkName(room, me, name, old);
    av = AVATARS.includes(av) ? av : AVATARS.includes(old.av) ? old.av : null;
    await net.update(room, `players/${me}`, { name, at: old.at || net.now(), av });
    try { localStorage.setItem('santa-name', name); if (av) localStorage.setItem('santa-av', av); } catch (e) {}
    (history.state && history.state.scr === 'chain' ? navSet : navPush)('chain', `?join=${room}`);
    const stopP = net.presence(room, `players/${me}/online`); watchSlot(room, me, () => stopP); answerPing(room, me); savePid(room, me, myGen(room));
    document.body.classList.add('chainP'); $('guide').classList.add('chain');
    show('player'); wakeLock(); setRoomChip(room);
    const { board, finishSticker, fit, resetTools } = setupBoardUI();
    const pc = pChatUI(fit);
    let game = {}, players = {}, story, storyI = null, storyOff = null, myKey = null, finishing = null, myDone = null, comp = null, played = null, modelSig = '', listSig = '';
    leaveGuard = () => { const ok = !game.phase || !['chain'].includes(game.phase) || !(game.ring || []).includes(me) || confirm(t_('leaveChain'));
      if (ok) try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {}
      return ok; };
    holdBack();
    $('gBack').onclick = $('btnHome').onclick = () => { if (!leaveGuard || leaveGuard()) { leaveGuard = null; navBack(); } };
    // chỉ vẽ lại khi nội dung đổi, để hoạt ảnh rút thẻ không bị chạy lại ở mỗi lần cập nhật
    const overlay = html => { $('pOverlay').classList.toggle('hidden', !html); if (html && $('pMsg').dataset.h !== html) { $('pMsg').dataset.h = html; $('pMsg').innerHTML = html; } };
    const setI18n = (el, key) => { el.dataset.i18n = key; el.textContent = t_(key); };
    setI18n($('pChat').querySelector('.chatTitle'), 'chToDraw'); setI18n($('gChat').querySelector('.chatTitle'), 'chMyDesc'); setI18n($('gRole'), 'chRoleDesc'); $('gText').dataset.i18nPh = 'chDescPh'; $('gText').placeholder = t_('chDescPh');
    // 🚫 bị chặn (hoặc vừa bỏ chặn giữa bước này): không có bước để làm, xem như khán giả
    const chBench = () => game.phase === 'chain' && (game.ring || []).includes(me) && (isBlk(me) || (game.out || []).includes(me));
    const pos = () => { const j = (game.ring || []).indexOf(me); if (j < 0 || game.phase !== 'chain' || chBench()) return null;
      const s = game.step || 0; return { j, s, i: chStory(game, j, s), kind: chKind(s), key: `${game.gameId}:${s}` }; };
    const viewI = () => sp.st.i;
    const sp = storyPlayer(() => game, i => { if (i !== storyI) { sync(); return undefined; } return story; }, () => !!(curRef && curRef.hostAway()));
    const saveKey = P => `santa-chain:${room}:${P.key}`;
    const purgeSaved = keep => { try { Object.keys(localStorage).filter(k => k.startsWith(`santa-chain:${room}:`) && k !== keep).forEach(k => localStorage.removeItem(k)); } catch (e) {} };
    purgeStale('santa-chain:', `santa-chain:${room}:`);
    board.onchange = () => { const P = pos(); if (P && P.kind === 'draw') try { localStorage.setItem(saveKey(P), board.serialize()); } catch (e) {} };
    // chỉ tải câu chuyện đang cần (không tải tranh / giọng nói của mọi người)
    function sync() {
      const P = pos(), want = P ? P.i : (game.phase === 'show' || game.phase === 'final') ? viewI() : null;
      if (want === storyI) return; storyI = want; story = undefined; if (storyOff) { storyOff(); storyOff = null; }
      if (want != null) storyOff = net.on(room, `chain/s${want}`, v => { story = v || null; render(); });
    }
    const setDraw = on => { $('pChat').classList.toggle('hidden', !on); $('bDone').classList.toggle('hidden', !on); board.enabled = !!on && !game.paused; if (!on) finishSticker(); fit(); };
    function render() {
      const p = game.phase, P = pos();
      $('pTeam').textContent = $('gTeam').textContent = (av ? av + ' ' : '') + name;
      const col = P ? chColor(game, me) : ''; $('pTeam').style.color = $('gTeam').style.color = col;
      document.body.classList.toggle('chainView', p === 'show' || p === 'final');
      if (followGame(room, 'chain', game)) return; // chủ phòng đã đổi sang trò khác
      if (p === 'show' || p === 'final') { show('hostStory'); storyView(); return; }
      if (!P && (!p || p === 'lobby')) { setDraw(false); overlay(null); waitView(room, game, players, me, name, av, CH_MIN); return; }
      if (!P) { show('player'); setDraw(false); if (comp && comp.rec) comp.stop(); overlay(chBench() ? t_(isBlk(me) ? 'blkSpect' : 'blkNext') : t_('chSpectate')); return; }
      const e = (story && story['e' + P.s]) || {};
      if (e.done || myDone === P.key) { show('player'); setDraw(false); overlay(t_('chWaitOthers', { k: Math.max(1, game.done || 0), n: chainN(game) })); return; }
      if (story === undefined) { show('player'); setDraw(false); overlay('⏳'); return; }
      if (P.kind === 'draw') drawView(P); else descView(P, e);
    }
    // ---- bước vẽ: bảng vẽ, khung bên phải là lời tả nhận được ----
    function drawView(P) {
      show('player');
      const fresh = myKey !== P.key;
      if (fresh) { myKey = P.key; resetTools(); purgeSaved(saveKey(P)); const sv = localStorage.getItem(saveKey(P)); sv ? board.load(sv) : board.clear(); listSig = ''; pc.open(); }
      setDraw(true);
      const inp = chInput(story, P.s);
      const list = !inp ? [{ k: 'none', text: t_('chDrawEmpty') }] : inp.e.img ? [{ k: 'img', img: inp.e.img }] : entMsgs(inp.e);
      const sig = P.key + '|' + list.map(m => m.k).join(',') + '|' + I18N.lang;
      if (sig !== listSig) { listSig = sig; pc.set(list, 0);
        const v1 = list.find(m => m.voice); if (v1 && played !== P.key) { played = P.key; pc.play(v1); } }
      overlay(game.paused ? t_('pausedP') : null);
    }
    // ---- bước tả: hình nhận được (hoặc lời nhắc tự nghĩ ra hình) bên trái, khung gõ chữ / ghi âm bên phải ----
    function descView(P, e) {
      show('guide'); setDraw(false);
      if (myKey !== P.key) { myKey = P.key; $('gText').value = ''; $('gMicMsg').textContent = ''; }
      const inp = P.s ? chInput(story, P.s) : null;
      setI18n($('gModelLbl'), P.s === 0 ? 'chIdeaLbl' : inp && !inp.e.img ? 'chRetellLbl' : 'chSeeLbl');
      const model = P.s === 0 ? `<div class="chPrompt">${t_('chIdeaPrompt')}</div>`
        : !inp ? `<div class="chPrompt">${t_('chNoPic')}</div>`
        : inp.e.img ? `<img src="${imgSrc(inp.e.img)}" alt="">`
        : `<div class="chatLog chRetell">${entMsgs(inp.e).map(m => chatBubble(m, 'in')).join('')}</div>`;
      const sig = P.key + '|' + (inp ? inp.k + ':' + entMsgs(inp.e).length + ':' + !!inp.e.img : '-') + '|' + I18N.lang;
      if (sig !== modelSig) { modelSig = sig; $('gModel').innerHTML = model; }
      const mine = entMsgs(e);
      const log = mine.length ? mine.map(m => chatBubble(m, 'out')).join('') : `<div class="chatEmpty">${esc(t_('chLogEmpty'))}</div>`;
      if ($('gLog').dataset.h !== log) { $('gLog').dataset.h = log; $('gLog').innerHTML = log; $('gLog').scrollTop = $('gLog').scrollHeight; }
      const st = game.paused ? t_('pausedP') : t_(P.s === 0 ? 'chIdeaHelp' : 'chSeeHelp');
      if ($('gStatus').dataset.h !== st) { $('gStatus').dataset.h = st; $('gStatus').innerHTML = st; }
      const can = !game.paused && finishing !== P.key, rec = comp && comp.rec;
      $('gChat').classList.toggle('off', !can);
      document.querySelectorAll('.gSend input, .gSend button').forEach(b => { if (!rec || !b.closest('.gRecPanel')) b.disabled = !can; });
      $('gDone').classList.remove('hidden'); $('gDone').disabled = !can;
    }
    $('gModel').onclick = e => { const b = e.target.closest('.vMsg'), P = pos(), inp = P && chInput(story, P.s); if (b && inp) stPlay(entMsgs(inp.e).filter(m => m.k === b.dataset.k)); };
    $('gLog').onclick = e => { const b = e.target.closest('.vMsg'), P = pos(); if (b && P) stPlay(entMsgs(story && story['e' + P.s]).filter(m => m.k === b.dataset.k)); };
    const send = m => { const P = pos(); if (!P || P.kind !== 'desc' || game.paused) return Promise.resolve(false);
      const at = net.now(), k = at.toString(36) + Math.random().toString(36).slice(2, 6);
      return net.update(room, `chain/s${P.i}/e${P.s}`, { by: me, ['msgs/' + k]: { ...m, at } }).then(() => true); };
    comp = voiceComposer(send, () => render());
    async function finishDesc(P) {
      if (finishing === P.key) return; finishing = P.key; render();
      try { const v = $('gText').value.trim().slice(0, 200); if (v) { $('gText').value = ''; await send({ text: v }); }
        comp.stop(); await comp.idle();
        await net.update(room, `chain/s${P.i}/e${P.s}`, { by: me, done: true }); myDone = P.key; }
      catch (e) { finishing = null; $('gMicMsg').textContent = e.message; }
      render();
    }
    async function finishDraw(P) {
      if (finishing === P.key) return; finishing = P.key; finishSticker(); board.enabled = false; overlay(t_('sending'));
      try { await net.set(room, `chain/s${P.i}/e${P.s}`, { by: me, img: board.exportImage(), done: true, at: net.now() }); myDone = P.key; }
      catch (e) { finishing = null; }
      render();
    }
    $('gDone').onclick = () => { const P = pos(); if (P && P.kind === 'desc') finishDesc(P); };
    $('bDone').onclick = () => { const P = pos(); if (P && P.kind === 'draw') finishDraw(P); };
    setInterval(() => {
      const P = pos(); if (!P) { $('pTimer').textContent = $('gTimer').textContent = ''; return; }
      const left = game.endsAt - net.now();
      $('pTimer').textContent = $('gTimer').textContent = game.paused ? '⏸ ' + fmt(game.remain) : '⏱ ' + fmt(left);
      const e = story && story['e' + P.s];
      if (!game.paused && story !== undefined && (left <= 0 || game.up) && myDone !== P.key && !(e && e.done)) P.kind === 'draw' ? finishDraw(P) : finishDesc(P);
    }, 250);
    // ---- trình diễn: xem câu chuyện giống màn hình lớn; xong ván thì tự chọn câu chuyện để xem lại ----
    const storyView = () => sp.paint();
    $('stTabs').onclick = e => { const b = e.target.closest('.stTab'); if (b && !b.disabled) sp.go(+b.dataset.i); };
    $('stLog').onclick = e => { const b = e.target.closest('.stV'); if (b) stVoice(b, () => story); };
    $('stAlbum').onclick = () => window.open(albumUrl(room, game.archive), '_blank');
    // Lắng nghe sau cùng (như startAct): Firebase có thể gọi callback ngay, khi đó setDraw... phải được khai báo rồi
    net.on(room, 'game', v => { game = v || {}; setHelpCtx(game, 'solo'); if (game.phase === 'lobby') purgeSaved(); sync(); render(); });
    net.on(room, 'players', v => { players = v || {}; if (!game.phase || game.phase === 'lobby') render(); });
    watchBlocked(room, () => { WV.sig = ''; if (game.phase) render(); });
    // máy này cũng có thể làm trọng tài khi máy chủ phòng tắt
    if (curRef) curRef.stop();
    curRef = referee(room, { onLead: L => { document.body.classList.toggle('refLead', L); WV.sig = ''; render(); } });
    $('stAgain').onclick = () => curRef && curRef.hostAway() && curRef.again();
    window.addEventListener('langchange', () => { modelSig = listSig = ''; $('stLog').dataset.h = ''; render(); });
  }

  /* ---- Activity: so đáp án (bỏ dấu, chữ hoa, mạo từ / loại từ ở đầu) ---- */
  const ACT_ART = /^(a|an|the|der|die|das|den|ein|eine|einen|le|la|les|l|un|une|des|du|con|cai|chiec|qua|cay|mot|nhung|cac)\s+/;
  const actNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ').trim().replace(/^.*$/, b => { const c = b.replace(ACT_ART, ''); return c.length >= 2 ? c : b; }).replace(/(.{3,})s$/, '$1'); // "cái ô": giữ "cai o", không còn mỗi "o"
  // Cùng một từ trong mọi ngôn ngữ (ACT_WORDS[lang][mức][i] là cùng một nghĩa), dùng khi so đáp án và gợi ý cho người vẽ
  function actTrans(p, i) {
    const W = window.ACT_WORDS || {}, x = {};
    for (const l of Object.keys(W)) { const w = W[l] && W[l][p] && W[l][p][i]; if (w) x[l] = w; }
    return x;
  }
  // mọi cách viết được tính là đúng: từ trên thẻ + bản dịch (thẻ cũ không có x thì chỉ có từ trên thẻ)
  const actForms = e => [e.w, ...Object.values(e.x || {})].join('|');
  // từ trên thẻ bằng ngôn ngữ của máy này, nếu khác từ trên thẻ (để người vẽ hiểu từ khi phòng chơi bằng ngôn ngữ khác)
  // từ của thẻ theo từng ngôn ngữ (dạng hiển thị, trước "|"): {lang: word}; lang = ngôn ngữ của ván (từ w)
  const actWx = (e, lang) => { const m = {}; for (const [l, w] of Object.entries((e && e.x) || {})) if (w) m[l] = String(w).split('|')[0]; if (e && e.w) m[lang || 'en'] = String(e.w).split('|')[0]; return m; };
  // Quan: ngôn ngữ đang chọn trên máy này in to và đậm (trên thẻ và trong đáp án); các ngôn ngữ khác in nhỏ bên dưới.
  // Không có bản dịch cho ngôn ngữ này (danh sách từ riêng thiếu) thì dùng từ của ván (fb, ngôn ngữ lang).
  function actWordParts(m, fb, lang) {
    const cur = I18N.lang, ml = m[cur] ? cur : lang, main = m[cur] || fb || m[lang] || '?';
    const others = Object.entries(m).filter(([l, w]) => l !== ml && w);
    return { main, ml, sub: others.map(([l, w]) => `<i>${esc(l.toUpperCase())}</i> ${esc(w)}`).join(' · ') };
  }
  const actLocal = e => { const t = e && e.x && e.x[I18N.lang], d = t && t.split('|')[0]; return d && actNorm(d) !== actNorm(e.w.split('|')[0]) ? d : ''; };
  // Gợi ý dần (Quan): bậc 0 = chưa có, 1 = chủ đề (sau 1/3 thời gian), 2 = thêm câu gợi ý (sau 2/3). Mỗi bậc bớt 1 điểm, ít nhất còn 1.
  // ACT_HINTS cùng thứ tự với ACT_WORDS, câu gợi ý theo ngôn ngữ của ván (game.lang), chủ đề dịch theo ngôn ngữ từng máy.
  function actHintOf(lang, cur) {
    if (cur.h) { // bộ từ riêng: lời giải thích bằng ngôn ngữ của ván, đáp án trong đó được che đi
      const d = cur.h.tip || {}, tip = d[lang] || d.en || Object.values(d)[0] || null, tips = {};
      for (const l in d) if (d[l]) tips[l] = actMask(d[l], actForms(cur));
      return { cat: cur.h.cat || null, tip: tip && actMask(tip, actForms(cur)), tips: Object.keys(tips).length ? tips : null };
    }
    const w = cur.w, p = cur.p, H = window.ACT_HINTS, bank = ((window.ACT_WORDS || {})[lang] || window.ACT_WORDS.en)[p] || [], i = bank.indexOf(w);
    if (!H || i < 0 || !H.cat[p]) return null;
    // các danh sách cùng thứ tự ở mọi ngôn ngữ: lấy câu gợi ý của mọi ngôn ngữ để mỗi máy hiện theo ngôn ngữ đang chọn
    const tips = {}; for (const l in H) if (l !== 'cat' && H[l] && H[l][p] && H[l][p][i]) tips[l] = H[l][p][i];
    return { cat: H.cat[p][i], tip: ((H[lang] || H.en)[p] || [])[i] || null, tips: Object.keys(tips).length ? tips : null };
  }
  // câu gợi ý theo ngôn ngữ đang chọn của máy này (Quan); ván cũ chỉ có t.tip (ngôn ngữ của ván)
  const actTipText = t => (t.tips && t.tips[I18N.lang]) || t.tip || '';
  const actHintPts = (p, st) => Math.max(1, (p || 1) - (st || 0));
  // Điểm người đoán (Quan): trọn điểm thẻ nếu đúng trong ACT_FULL_MS đầu, sau đó giảm dần tuyến tính tới hết giờ, ít nhất 1.
  // Gợi ý dần (game.hints) vẫn hạ trần điểm này (t.pts). Không bao giờ hơn điểm thẻ (= điểm người vẽ).
  const ACT_FULL_MS = 15000;
  // Lượt tả bằng lời (Quan): đồng hồ điểm chỉ chạy từ lúc người tả gửi đoạn đầu tiên (v0; Infinity = chưa gửi gì -> trọn điểm),
  // khoảng giảm dần là phần thời gian còn lại tính từ lúc đó.
  function actGuessPts(g, t, at, card, v0) {
    const left = t.paused ? (t.remain || 0) : (t.endsAt || 0) - at;
    const el = v0 != null ? Math.max(0, at - v0) : (g.tDraw || 90) * 1000 - left, total = v0 != null ? left + el : (g.tDraw || 90) * 1000;
    const byTime = el <= ACT_FULL_MS ? card : Math.ceil(card * Math.max(0, left) / Math.max(1, total - ACT_FULL_MS));
    return Math.max(1, Math.min(card, byTime, t.pts || card));
  }
  function actHintStage(g, t, now) {
    if (!g.hints || t.state !== 'draw') return 0;
    const tot = (g.tDraw || 90) * 1000, el = tot - (t.paused ? (t.remain || 0) : t.endsAt - now);
    return el >= tot * 2 / 3 ? 2 : el >= tot / 3 ? 1 : 0;
  }
  // chủ đề: khoá actCats (kho có sẵn), chữ tự do hoặc {en, vi, ...} theo ngôn ngữ từng máy (bộ từ riêng)
  const actCatName = c => c && typeof c === 'object' ? c[I18N.lang] || c.en || Object.values(c)[0] || '?' : ((t_('actCats') || {})[c]) || c || '?';
  // che đáp án (mọi cách viết, mọi ngôn ngữ) trong lời giải thích của bộ từ riêng
  function actMask(tip, forms) {
    const fs = [...new Set(String(forms).split('|').map(f => f.trim()).filter(f => f.length >= 2))].sort((a, b) => b.length - a.length);
    let out = tip; for (const f of fs) out = out.replace(new RegExp('(?<![\\p{L}\\p{N}])' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'giu'), '…');
    return out;
  }
  const actHintHtml = t => !t.hint ? '' : [t.cat ? `💡 ${esc(t_('actCatL'))}: <b>${esc(actCatName(t.cat))}</b>` : '', t.hint >= 2 && actTipText(t) ? `<span class="actTip">${t.cat ? ' · ' : '💡 '}${esc(t_('actTipL'))}: <b>${esc(actTipText(t))}</b></span>` : ''].join('');
  // Đoán đúng (Quan): người thắng đã gõ chữ gì, và chữ đó khớp với đáp án ở ngôn ngữ nào (đáp án đa ngôn ngữ).
  // got = {text, lang, form} — lang/form = null khi người vẽ tự chấm đúng mà không lượt đoán nào khớp (hand: true).
  function actGot(guesses, by, cur, lang0) {
    const said = (guesses || []).some(g => g.by === by && g.voice);
    const mine = (guesses || []).filter(g => g.by === by && g.text); if (!mine.length) return said ? { voice: true } : null;
    const langs = cur ? [[lang0 || 'en', cur.w], ...Object.entries(cur.x || {}).filter(([l]) => l !== lang0)] : [];
    for (let i = mine.length - 1; i >= 0; i--) {
      const hit = langs.find(([, f]) => actMatch(mine[i].text, f));
      if (hit) return { text: mine[i].text, lang: hit[0], form: String(hit[1]).split('|')[0] };
    }
    return said ? { voice: true } : { text: mine[mine.length - 1].text, lang: null, form: null, hand: true };
  }
  const LANG_FLAG = { vi: '🇻🇳', en: '🇬🇧', de: '🇩🇪', fr: '🇫🇷' };
  // dòng "Minh gõ “cat” ✅ khớp với 🇬🇧 Tiếng Anh: cat"
  function actGotHtml(g, who, got) {
    if (got && got.voice) return `<div class="actGot"><span class="actGotM">🙋🗣️ ${esc(t_('bzGot', { name: who }))}</span></div>`;
    if (!got || !got.text) return '';
    const ln = (t_('langNames') || {})[got.lang] || got.lang;
    return `<div class="actGot"><span class="actGotQ">${esc(t_('actTyped', { name: who }))} <b>“${esc(got.text)}”</b></span>` +
      (got.lang ? `<span class="actGotM">✅ ${esc(t_('actMatches'))} ${LANG_FLAG[got.lang] || '🌍'} ${esc(ln)}: <b>${esc(got.form || '')}</b></span>`
        : `<span class="actGotM">✋ ${esc(t_('actByHand'))}</span>`) + '</div>';
  }
  // Chấm đáp án (Quan): câu gõ chứa trọn đáp án là đúng ("giày trượt băng", "đôi giày trượt băng" đều đúng với "trượt băng").
  // So sau actNorm (không hoa/thường, không dấu, bỏ mạo từ), bỏ hết khoảng trắng. Đáp án ngắn (< ACT_SUB chữ) phải là cả một từ
  // trong câu gõ, để "cá" / "mắt" không khớp nhầm với "cái ca" / "mặt trời".
  const ACT_SUB = 4;
  const ACT_BZ_BAN = 10000; // 🙋 trả lời sai: chờ 10 giây mới được bấm lại
  function actMatch(guess, word) {
    const n = actNorm(guess); if (n.length < 2) return false;
    const g = ' ' + n + ' ', gs = n.replace(/ /g, '');
    return String(word).split('|').some(w => {
      const a = actNorm(w), as = a.replace(/ /g, ''); if (!as) return false;
      return as.length >= ACT_SUB ? gs.includes(as) : (n === a || g.includes(' ' + a + ' '));
    });
  }

  /* ---- Activity: hoạt ảnh rút thẻ (Quan): hai chồng bài, một bàn tay rút một thẻ, thẻ bay ra giữa rồi lật lên.
     mode 'deal' = người vẽ (thẻ lật ra 3 từ), 'wait' = máy C / người đoán (thẻ úp, chờ chọn), 'reveal' = vừa chọn xong (thẻ lật ra số điểm, rồi mờ dần).
     Hai chồng (Quan): trái "Thẻ mới" (úp, số thẻ còn lại t.left), luôn rút từ đây; phải "Đã dùng" (ngửa, mờ hơn, xếp lệch) = thẻ đã đổi / đã vẽ,
     chỉ để xem: chạm vào thì mở danh sách (#pileModal). Đổi thẻ (t.redraw): thẻ cũ trượt sang chồng phải (prev = mặt thẻ cũ, chỉ máy người vẽ có), rồi rút thẻ mới. */
  let cardLogo = '';
  function cardScene(mode, t, front, cls = '', prev = '') {
    const r = (t && t.redraw) || 0, left = t && t.left != null ? t.left : null;
    // mặt sau thẻ = logo ông già Noel của trò chơi (Quan), cả thẻ đang rút lẫn thẻ trên cùng của chồng "Thẻ mới"
    const logo = cardLogo || (cardLogo = Santa.logo());
    const lbl = (k, n) => `<span class="cdLbl">${esc(t_(k))}${n != null ? ` <b>${n}</b>` : ''}</span>`;
    const deck = `<div class="cdDeck" data-side="L"${mode === 'deal' ? ` role="button" title="${esc(t_('actRedrawTip'))}"` : ''}><i class="cdPat"></i><i class="cdPat"></i><i class="cdPat"><b class="cdLogo">${logo}</b></i>${lbl('pileNew', left)}</div>`;
    // chồng "Đã dùng": nội dung do paintPiles() vẽ (đổi theo act/pile mà không dựng lại cảnh, để hoạt ảnh không chạy lại)
    const used = `<div class="cdUsed" role="button" title="${esc(t_('pileTip'))}"><div class="cdUsedIn"></div>${lbl('pileUsed', '')}</div>`;
    const out = r ? `<div class="cdOut${prev ? ' big' : ''}">${prev || pileFace({}, 0)}</div>` : '';
    return `<div class="cd cd-${mode} fromL ${r ? 'redo' : ''} ${cls}" data-r="${r}"><div class="cdDecks">${deck}${used}</div>${out}` +
      `<div class="cdMove"><div class="cdCard"><div class="cdIn"><div class="cdFace cdBack cdPat"><span class="cdLogo">${logo}</span></div><div class="cdFace cdFront">${front}</div></div></div>` +
      `<div class="cdHand" aria-hidden="true">🤚</div></div></div>`;
  }
  // mặt thẻ của người vẽ: 3 từ (cấp 1–3), kèm từ đó ở các ngôn ngữ khác; btn = chọn được (thẻ đang rút), không thì chỉ để xem (thẻ cũ trượt đi)
  function actCardFront(c, lang, btn) {
    const tag = btn ? 'button' : 'div';
    return `<div class="cdHead">🎄 ACTIVITY 🎄</div><div class="actCard">${c.map((x, i) => {
      const w = actWordParts(actWx(x, lang), String(x.w).split('|')[0], lang);
      return `<${tag} class="actPick lv${x.p}" data-i="${i}" style="--k:${i}"><em>${'⭐'.repeat(x.p)}${ageTag(x.a, x.b)}</em><b lang="${w.ml}">${esc(w.main)}</b>${w.sub ? `<small>${w.sub}</small>` : ''}<span>+${x.p}</span></${tag}>`; }).join('')}</div><div class="cdFoot">❄️ ⛄ 🍬 🎁 ❄️</div>`;
  }
  // chồng "Đã dùng" của phòng đang xem (act/pile), cũ trước; getGame = ván đang hiện (tên người chơi trong danh sách)
  let actPile = [], actPileRoom = null, actPileOff = null, actPileG = {}, actPileGet = () => ({});
  function watchPile(net, room, getGame) {
    if (getGame) actPileGet = getGame; if (actPileRoom === room) return;
    if (actPileOff) actPileOff(); actPileRoom = room;
    actPileOff = net.on(room, 'act/pile', v => { actPile = Object.values(v || {}).filter(e => e && Array.isArray(e.c)).sort((a, b) => (a.at || 0) - (b.at || 0)); paintPiles(); if (!$('pileModal').classList.contains('hidden')) renderPile(); });
  }
  // mặt ngửa nhỏ của một thẻ đã dùng: 3 vạch màu theo cấp (chữ quá nhỏ để đọc; xem chi tiết trong danh sách)
  const pileFace = (e, i) => `<i class="cdPf${e.st === 'play' ? ' play' : ''}" style="--i:${i}"><em>🎄</em>${[1, 2, 3].map(p => `<u class="lv${p}${e.c && e.pick != null && e.c[e.pick] && e.c[e.pick].p === p ? ' on' : ''}"></u>`).join('')}</i>`;
  const pileFaces = () => { const l = actPile.slice(-3); return l.length ? l.map((e, i) => pileFace(e, i - l.length + 3)).join('') : '<i class="cdPf none"></i>'; };
  // vẽ chồng "Đã dùng" vào mọi cảnh rút thẻ đang hiện; gọi sau khi chèn cảnh và khi act/pile đổi
  function paintPiles() {
    const sig = actPile.length + ':' + actPile.slice(-3).map(e => e.n + '.' + e.k + e.st).join(',');
    document.querySelectorAll('.cdUsed').forEach(u => { if (u.dataset.sig === sig) return; u.dataset.sig = sig;
      u.querySelector('.cdUsedIn').innerHTML = pileFaces(); u.querySelector('.cdLbl b').textContent = actPile.length; u.classList.toggle('empty', !actPile.length); });
  }
  // danh sách thẻ đã dùng: mới nhất trước; từ đã vẽ được tô đậm (lượt đang vẽ chưa có trong chồng nên không lộ đáp án)
  function renderPile() {
    const g = actPileG, l = actPile.slice().reverse();
    $('pileList').innerHTML = l.length ? l.map(e => `<div class="pileRow ${e.st}"><div class="pileH"><b>${esc(t_('pileTurn', { n: e.n }))}</b>${e.by && g.names ? ` · ${esc(chAvName(g, e.by))}` : ''}<span>${esc(t_(e.st === 'play' ? (e.mode === 'voice' ? (e.miss ? 'pileVoiceMiss' : 'pileVoice') : e.miss ? 'pileMiss' : 'pilePlay') : 'pileSkip'))}</span></div>` +
      `<div class="pileW">${e.c.map((x, i) => `<span class="lv${x.p}${e.st === 'play' && i === e.pick ? ' on' : ''}"><em>${'⭐'.repeat(x.p)}</em>${esc(String(x.w).split('|')[0])}${ageTag(x.a, x.b)}</span>`).join('')}</div></div>`).join('')
      : `<p class="pileEmpty">${esc(t_('pileEmpty'))}</p>`;
  }
  function openPile(g) { actPileG = g || {}; renderPile(); $('pileModal').classList.remove('hidden'); $('pileList').scrollTop = 0; }
  document.addEventListener('click', e => { if (e.target.closest('.cdUsed')) { e.stopPropagation(); openPile(actPileGet()); } }, true);
  $('pileClose').onclick = () => $('pileModal').classList.add('hidden');
  $('pileModal').onclick = e => { if (e.target === $('pileModal')) $('pileModal').classList.add('hidden'); };
  window.addEventListener('langchange', () => { if (!$('pileModal').classList.contains('hidden')) renderPile(); });
  // vừa chọn thẻ (3 giây đầu của lượt vẽ): hiện thẻ lật ra số điểm
  const actFresh = t => t.state === 'draw' && !!t.pickAt && net.now() - t.pickAt < 3000;
  // thu nhỏ cảnh rút thẻ cho vừa khung (điện thoại, màn hình thấp); h, w = chỗ còn trống
  function cdFit(box, h, w) {
    const cd = box.querySelector('.cd'); if (!cd) return; cd.style.zoom = '';
    const z = Math.min(1, h / cd.offsetHeight, w / cd.offsetWidth); if (z < 1) cd.style.zoom = Math.max(.3, z).toFixed(3);
  }
  const cardPtsFace = p => `<div class="cdPtsFace lv${p}"><div class="cdStars">${'⭐'.repeat(p)}</div><b>+${p}</b><small>${esc(t_('actPtsL', { n: p }))}</small></div>`;

  /* ---- Máy người chơi (Activity): người vẽ lật thẻ và vẽ trên bảng vẽ; người khác xem tranh trực tiếp và gõ đáp án ---- */
  // embed = {back()}: chạy kèm trong trang máy C khi chủ phòng cũng chơi (Quan). Máy C tự ghi players/<id> + presence, tự hiện bàn cờ;
  // phần này chỉ hiện bảng vẽ khi đến lượt chủ phòng vẽ (chọn thẻ + vẽ), xong lượt thì gọi embed.back()
  /* ---- Màn chờ trước khi chủ phòng bấm Bắt đầu (Activity / Tam sao thất bản) ----
     Quan: trước đây người chơi chỉ thấy bảng vẽ trống và không hiểu chuyện gì. Màn này vui cho trẻ con: tuyết rơi, ông già Noel nhảy,
     mỗi vài giây một trò hề (tuần lộc trượt ngã, người tuyết tan chảy, Noel "pủm" 💨…), avatar mọi người nhảy nhót, chạm vào là làm trò */
  const WAIT_GAGS = ['dance', 'slip', 'melt', 'toot', 'gift', 'sneeze'];
  const WV = { built: false, gag: -1, timer: null, sig: '', say: null };
  function waitGag(k) {
    const st = $('wStage'); if (!st) return;
    st.classList.remove(...WAIT_GAGS.map(g => 'g-' + g)); void st.offsetWidth; // chạy lại hoạt ảnh từ đầu
    if (k === undefined) { const bag = WAIT_GAGS.filter((g, i) => i !== WV.gag); k = bag[Math.floor(Math.random() * bag.length)]; }
    WV.gag = WAIT_GAGS.indexOf(k); st.classList.add('g-' + k);
    const say = $('wSay'), txt = (t_('waitGags') || {})[k] || '';
    say.textContent = txt; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
  }
  // một avatar ngẫu nhiên (hoặc avatar được chạm) làm trò: xoay, nhảy, bẹp, lắc, kèm câu nói ngớ ngẩn
  function waitPoke(el) {
    const all = [...document.querySelectorAll('#wPlayers .wP')]; el = el || all[Math.floor(Math.random() * all.length)]; if (!el) return;
    const moves = ['spin', 'jump', 'squash', 'shake', 'flip'], words = t_('waitSilly') || [];
    el.classList.remove(...moves.map(m => 'm-' + m)); void el.offsetWidth; el.classList.add('m-' + moves[Math.floor(Math.random() * moves.length)]);
    const b = el.querySelector('.wPSay'); if (b && words.length) { b.textContent = words[Math.floor(Math.random() * words.length)]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }
  function waitBuild() {
    if (WV.built) return; WV.built = true;
    // bông tuyết: vị trí, cỡ, tốc độ ngẫu nhiên, chỉ dựng một lần
    $('wait').querySelector('.wSnow').innerHTML = Array.from({ length: 34 }, () =>
      `<i style="left:${(Math.random() * 100).toFixed(1)}%;font-size:${(10 + Math.random() * 18).toFixed(0)}px;animation-duration:${(6 + Math.random() * 8).toFixed(1)}s,${(2 + Math.random() * 3).toFixed(1)}s;animation-delay:-${(Math.random() * 12).toFixed(1)}s,-${(Math.random() * 3).toFixed(1)}s">❄</i>`).join('');
    $('wSanta').innerHTML = Santa.logo();
    // chạm ông già Noel: "Hô hô hô!" rồi một trò hề mới
    $('wSanta').onclick = () => { const s = $('wSanta'); s.classList.remove('boing'); void s.offsetWidth; s.classList.add('boing');
      const say = $('wSay'); say.textContent = t_('waitHoHo'); say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
      clearTimeout(WV.say); WV.say = setTimeout(() => waitGag(), 1400); };
    $('wPlayers').addEventListener('click', e => { const p = e.target.closest('.wP'); if (p) waitPoke(p); });
    $('wBack').onclick = () => $('gBack').onclick && $('gBack').onclick();
    $('wHelp').onclick = roomHelp;
    window.addEventListener('langchange', () => { WV.sig = ''; if (curScreen() !== 'wait' || !WV.last) return; waitView(...WV.last); waitGag(WAIT_GAGS[WV.gag] || 'dance'); });
  }
  function waitView(room, game, players, me, name, av, min) {
    waitBuild(); WV.last = [room, game, players, me, name, av, min];
    if (curScreen() !== 'wait') { show('wait'); setTimeout(() => waitGag('dance'), 300); }
    // người đã vào phòng, theo thứ tự vào; chủ phòng cũng chơi thì có "(chủ phòng)"
    const list = Object.entries(players || {}).filter(([id, x]) => x && x.name && (x.online || id === me)).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
    const n = list.filter(([id]) => !isBlk(id)).length; // 🚫 người bị chặn không tính
    const html = list.map(([id, x], i) => `<button class="wP${id === me ? ' me' : ''}${isBlk(id) ? ' blk' : ''}" style="--c:${CH_COLORS[i % CH_COLORS.length]};--d:${(i * 0.23 % 1.4).toFixed(2)}s"><span class="wPSay"></span><span class="wPAv">${esc(x.av || [...x.name][0] || '?')}</span><b>${esc(x.name)}${isBlk(id) ? ' 🚫' : ''}</b>${x.host || id === me ? `<i class="wTag">${esc([x.host && t_('hostTag'), id === me && t_('waitMe')].filter(Boolean).join(' · '))}</i>` : ''}</button>`).join('');
    const sig = html + '|' + I18N.lang + '|' + room + name + av + n + (curRef && curRef.hostAway() ? '|lead' : '') + (isBlk(me) ? '|blk' : '');
    if (sig === WV.sig) return; WV.sig = sig;
    setRoomChip(room); $('wRoom').innerHTML = t_('waitRoom', { room: esc(room) }) + ' <i class="rcSw">🔁</i>';
    $('wHi').innerHTML = t_('waitHi', { name: `${av ? esc(av) + ' ' : ''}${esc(name)}` });
    $('wBlk').textContent = t_('blkWait'); $('wBlk').classList.toggle('hidden', !isBlk(me));
    // Máy chủ phòng không có mặt và máy này đang làm trọng tài: người chơi tự bấm Bắt đầu (Quan: máy host chỉ để tạo phòng)
    const lead = !!(curRef && curRef.hostAway()), on = list.filter(([id, x]) => x.online && !isBlk(id)).length;
    $('wWaitT').textContent = t_(lead ? 'waitNoHost' : 'waitHost');
    $('wStart').classList.toggle('hidden', !lead); $('wStart').disabled = on < min || (isAct(game) && !actCardsOk(game.cfg));
    $('wStart').onclick = () => { if (!curRef || !curRef.hostAway()) return; $('wStart').disabled = true;
      (isChain(game) ? curRef.startChain() : curRef.startAct()).catch(e => console.warn('start', e)).finally(() => { $('wStart').disabled = false; }); };
    $('wCount').innerHTML = t_('waitCount', { n }) + ' · ' + (n < min ? t_('waitNeed', { k: min - n }) : t_('waitEnough'));
    $('wCount').classList.toggle('ok', n >= min);
    const box = $('wPlayers'), old = new Map([...box.querySelectorAll('.wP')].map(el => [el.querySelector('b').textContent, el]));
    box.innerHTML = html;
    // người mới vào: nhảy vào sân khấu
    if (old.size) box.querySelectorAll('.wP').forEach(el => { if (!old.has(el.querySelector('b').textContent)) el.classList.add('new'); });
    if (!WV.timer) WV.timer = setInterval(() => { if (curScreen() !== 'wait' || document.hidden) return;
      WV.tick = (WV.tick || 0) + 1; if (WV.tick % 2) waitGag(); else waitPoke(); }, 2600);
  }

  async function startAct(room, name, av, embed) {
    if (!embed) {
      const game0 = await net.get(room, 'game');
      if (!game0) throw new Error(t_('roomNotFound', { room }));
      await assertOpen(room);
      await uniqueTabId();
      await guardSlot(room, DEVICE_ID);
      const old = (await net.get(room, `players/${DEVICE_ID}`)) || {};
      name = String(name || old.name || '').trim().slice(0, 20) || '?';
      await checkName(room, DEVICE_ID, name, old);
      av = AVATARS.includes(av) ? av : AVATARS.includes(old.av) ? old.av : null;
      await net.update(room, `players/${DEVICE_ID}`, { name, at: old.at || net.now(), av });
      try { localStorage.setItem('santa-name', name); if (av) localStorage.setItem('santa-av', av); } catch (e) {}
      (history.state && history.state.scr === 'chain' ? navSet : navPush)('chain', `?join=${room}`);
      const stopP = net.presence(room, `players/${DEVICE_ID}/online`); watchSlot(room, DEVICE_ID, () => stopP); answerPing(room, DEVICE_ID); savePid(room, DEVICE_ID, myGen(room));
      document.body.classList.add('chainP', 'actP'); $('roomCode').textContent = room;
      show('player'); setRoomChip(room);
    } else document.body.classList.add('actHost');
    const me = DEVICE_ID;
    $('guide').classList.add('act');
    wakeLock();
    const { board, finishSticker, fit, resetTools } = setupBoardUI();
    const pc = pChatUI(fit);
    let game = {}, players = {}, turnN = null, turnK = null, offs = [], card = null, guesses = [], myKey = null, streamDirty = false, sentImg = null, listSig = '', ask = null, streamV = null, ansAct = null, ansOff = null, comp = null;
    if (!embed) {
      leaveGuard = () => { const ok = game.phase !== 'act' || !(game.ring || []).includes(me) || confirm(t_('leaveChain'));
        if (ok) try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {}
        return ok; };
      holdBack();
      $('gBack').onclick = $('btnHome').onclick = () => { if (!leaveGuard || leaveGuard()) { leaveGuard = null; navBack(); } };
      $('actAlbum').onclick = () => window.open(albumUrl(room, game.archive), '_blank');
    }
    // chỉ vẽ lại khi nội dung đổi, để hoạt ảnh rút thẻ không bị chạy lại ở mỗi lần cập nhật
    const overlay = html => { $('pOverlay').classList.toggle('hidden', !html); if (html && $('pMsg').dataset.h !== html) { $('pMsg').dataset.h = html; $('pMsg').innerHTML = html; } };
    const setI18n = (el, key, p) => { el.dataset.i18n = key; el.textContent = t_(key, p); };
    setI18n($('pChat').querySelector('.chatTitle'), 'actGuesses'); setI18n($('gChat').querySelector('.chatTitle'), 'actGuesses'); setI18n($('gRole'), 'actRoleGuess');
    $('gText').dataset.i18nPh = 'actGuessPh'; $('gText').placeholder = t_('actGuessPh');
    const T = () => game.turn || {};
    const iDraw = () => game.phase === 'act' && T().drawer === me;
    // 🚫 bị chặn, hoặc vừa được bỏ chặn trong lượt này (chơi lại từ lượt sau)
    const actBench = () => !embed && game.phase === 'act' && (game.ring || []).includes(me) && (isBlk(me) || (T().out || []).includes(me));
    function sync() {
      const n = game.phase === 'act' && T().n ? T().n : null;
      // khoá theo ván + lượt + vai (Quan, playtest 20.12): cùng số lượt ở ván khác, hoặc người vẽ của lượt đổi sau khi máy này đã theo dõi
      // (hai trọng tài cùng mở lượt, máy ngủ rồi thức dậy), thì vẫn phải nghe lại thẻ; trước đây người vẽ kẹt ở '⏳' cho tới khi tải lại trang
      const k = n ? `${game.gameId || ''}:${n}:${iDraw() ? 'd' : 'g'}` : null;
      if (k === turnK) return; turnK = k; turnN = n; offs.forEach(f => f()); offs = []; card = null; guesses = []; listSig = ''; streamV = null; $('gModel').dataset.img = '';
      if (!n) return;
      offs.push(net.on(room, `act/t${n}/g`, v => { guesses = actGsLive(Object.entries(v || {}).map(([k, m]) => ({ k, ...m })).sort((a, b) => (a.at || 0) - (b.at || 0))); autoOk(); render(); avHear(); }));
      if (iDraw()) offs.push(net.on(room, `act/t${n}/w`, v => { card = v; autoOk(); render(); }));
      else offs.push(net.on(room, 'stream/act', v => { if (v && v.n === turnN) { streamV = v; $('gModel').dataset.img = imgSrc(v.img); render(); } }));
    }
    // Người đoán gõ đúng đáp án: máy người vẽ cũng tự báo "đoán đúng" để vòng kết thúc ngay (máy C vẫn tự chấm như cũ)
    let okSent = null;
    function autoOk() {
      const t = T(), w = card && card.c && t.pick != null && card.c[t.pick]; if (!iDraw() || t.state !== 'draw' || !w || okSent === game.gameId + ':' + t.n) return;
      const hit = guesses.find(g => g.by !== me && (game.ring || []).includes(g.by) && actMatch(g.text, actForms(w))); if (!hit) return;
      // máy C thường đã chấm xong trước; chỉ gửi nếu sau 1,5 giây vòng vẫn chưa kết thúc
      okSent = game.gameId + ':' + t.n; setTimeout(() => { const u = T(); if (u.n === t.n && u.state === 'draw' && iDraw())
        net.set(room, `act/t${t.n}/cmd`, { k: 'ok', by: hit.by, at: net.now(), auto: true }).catch(() => {}); }, 1500);
    }
    const setDraw = on => { $('pChat').classList.toggle('hidden', !on); $('actWordBar').classList.toggle('hidden', !on); $('pEmo').classList.toggle('hidden', !on);
      $('bActOk').classList.toggle('hidden', !on); $('bActSkip').classList.toggle('hidden', !on); if (!on) ask = null; board.enabled = !!on && !T().paused; if (!on) finishSticker(); fit(); };
    const guessBubbles = () => guesses.map(g => g.voice ? { k: g.k, voice: g.voice, dur: g.dur, who: chAvName(game, g.by), at: g.at }
      : { k: g.k, text: g.emo ? `${t_('actEmoMe')} ${g.emo}` : g.rec ? `${chAvName(game, g.by)}: 🎙️ ${t_('actGuessRec')}` : `${chAvName(game, g.by)}: ${g.text || ''}`, at: g.at });
    // câu trả lời bằng giọng nói mới tới: chỉ máy người vẽ / người tả (người chấm) tự phát, các máy khác chạm để nghe
    const heard = new Set(); let heardN = null;
    function avHear() {
      const t = T(); if (heardN !== t.n) { heardN = t.n; heard.clear(); guesses.forEach(g => { if (g.voice && net.now() - (g.at || 0) > 8000) heard.add(g.k); }); }
      const fresh = guesses.filter(g => g.voice && !heard.has(g.k)); fresh.forEach(g => heard.add(g.k));
      if (!fresh.length || !iDraw() || t.state !== 'draw') return;
      if (t.mode === 'voice') { if (!(comp && comp.rec)) avQueue(fresh.map(g => 'g:' + g.k)); } else pc.play(guessBubbles().find(m => m.k === fresh[fresh.length - 1].k));
    }
    // Thanh emoji của người vẽ (Quan): chạm là gửi vào khung đoán, nghỉ 1 giây giữa hai lần để khỏi spam
    $('pEmo').innerHTML = ACT_EMOS.map(e => `<button type="button" data-e="${e}">${e}</button>`).join('');
    const emoTips = () => $('pEmo').querySelectorAll('button').forEach(b => { b.title = (t_('actEmos') || {})[b.dataset.e] || ''; });
    emoTips(); $('pEmo').title = t_('actEmoHint');
    let emoAt = 0;
    $('pEmo').onclick = e => { const b = e.target.closest('button[data-e]'), t = T(); if (!b || !iDraw() || t.state !== 'draw') return;
      const at = net.now(); if (at - emoAt < 1000) return; emoAt = at;
      b.classList.remove('sent'); void b.offsetWidth; b.classList.add('sent');
      net.set(room, `act/t${t.n}/g/${at.toString(36) + Math.random().toString(36).slice(2, 6)}`, { by: me, emo: b.dataset.e, at }).catch(() => {}); };
    // Bàn cờ (giống màn hình máy C, không có nút điều khiển): lúc chờ chọn thẻ, xong lượt, kết thúc, và cho người vào sau khi đã bắt đầu
    function boardView() {
      setDraw(false); overlay(null); show('hostAct');
      actView(() => {}).render(game, guesses, streamV, { ans: ansAct, me, own: true });
      $('actAlbum').classList.toggle('hidden', !(game.phase === 'final' && game.archive));
      $('actAgain').classList.toggle('hidden', !(game.phase === 'final' && curRef && curRef.hostAway())); // máy chủ phòng tắt: người chơi trọng tài bấm Chơi lại
    }
    // xong lượt: gửi bức vẽ cuối cùng (để lưu album)
    function sendFinal(t) { const key = game.gameId + ':' + t.n;
      if (myKey === key && sentImg !== key) { sentImg = key; if (!board.isEmpty()) net.set(room, `act/t${t.n}/img`, board.exportImage()).catch(() => {}); } }
    function render() {
      const p = game.phase, t = T(), inRing = (game.ring || []).includes(me), bench = actBench();
      const desc = !bench && iDraw() && t.mode === 'voice' && t.state === 'draw';
      const gRec = p === 'act' && !iDraw() && t.state === 'draw' && inRing && !bench; // người đoán đang ghi câu trả lời
      $('guide').classList.toggle('actDesc', desc); if (!desc && !gRec && comp && comp.rec) comp.stop();
      $('pTeam').textContent = $('gTeam').textContent = (av ? av + ' ' : '') + name;
      $('pTeam').style.color = $('gTeam').style.color = inRing ? chColor(game, me) : '';
      if (embed) { // máy C: chỉ lo lượt vẽ của chủ phòng
        if (iDraw() && (t.state === 'card' || t.state === 'draw')) return drawerView(t);
        if (iDraw() && t.state === 'done') sendFinal(t);
        if (['player', 'guide'].includes(document.body.dataset.screen)) { setDraw(false); overlay(null); embed.back(); }
        return;
      }
      if (followGame(room, 'act', game)) return; // chủ phòng đã đổi sang trò khác
      if (!p || p === 'lobby') { setDraw(false); overlay(null); waitView(room, game, players, me, name, av, ACT_MIN); return; }
      if (p === 'final' && !ansOff) ansOff = net.on(room, 'act', v => { ansAct = v || {}; if (game.phase === 'final') render(); });
      else if (p !== 'final' && ansOff) { ansOff(); ansOff = null; ansAct = null; }
      if (p === 'final' || !inRing || bench) return boardView(); // 🚫 bị chặn: xem bàn cờ như khán giả
      if (iDraw()) return drawerView(t);
      guessView(t);
    }
    // ---- người vẽ ----
    function drawerView(t) {
      show('player');
      const key = game.gameId + ':' + t.n;
      if (myKey !== key) { myKey = key; resetTools(); board.clear(); sentImg = null; pc.open(); pickMode = actDescOnly(game) ? 'voice' : 'draw'; }
      if (t.state === 'card') { setDraw(false);
        const voiceOk = actMixed(game), only = actDescOnly(game), mOk = micOk();
        // Vẽ hay tả bằng lời (Quan): chọn trước, rồi chạm một từ. Nút đang chọn được tô bằng markMode() để thẻ không phải vẽ lại
        const modes = voiceOk ? `<div class="actModes"><span>${esc(t_('actModeQ'))}</span><button type="button" data-m="draw">${esc(t_('actModeDraw'))}</button>` +
          `<button type="button" data-m="voice"${mOk ? '' : ` disabled title="${esc(t_('actModeNoMic'))}"`}>${esc(t_('actModeVoice'))}</button></div>` + (mOk ? '' : `<div class="actModeNo">${esc(t_('actModeNoMic'))}</div>`) : '';
        overlay(!card ? '⏳' : `<div class="actCardT">${esc(t_(only ? 'actYourTurnD' : voiceOk ? 'actYourTurnV' : 'actYourTurn'))}</div>` + modes + (only && !mOk ? `<div class="actModeNo">${esc(t_('actDescNoMic'))}</div>` : '') + cardScene('deal', { n: t.n, redraw: card.k, side: card.side, left: card.left != null ? card.left : t.left },
          actCardFront(card.c, game.lang, true), '', card.k && card.prev ? actCardFront(card.prev, game.lang, false) : '') +
          `<div class="actCardH"><b>${esc(t_('actRedrawHint'))}</b><br>${esc(t_('actCardHint'))}<br>${esc(t_('actLangHint'))}</div>`);
        paintPiles(); markMode();
        return; }
      const w = card && t.pick != null && card.c[t.pick];
      if (t.state === 'draw' && t.mode === 'voice') return descView(t, w);
      if (t.state === 'draw') {
        setDraw(true); $('actWordBar').textContent = w ? `🃏 ${actLocal(w) ? `${actLocal(w)} (${w.w.split('|')[0]})` : w.w.split('|')[0]} · ${'⭐'.repeat(t.pts || w.p)}${t.hint && t.cat ? ' · 💡 ' + actCatName(t.cat) : ''}` : '';
        const list = guessBubbles(), sig = list.map(m => m.k).join(',');
        if (sig !== listSig) { listSig = sig; pc.set(list.length ? list : [{ k: 'none', text: t_('actNoGuess') }], list.length ? 1 : 0); }
        overlay(t.buzz ? bzAskHtml(t) : ask ? askHtml(t) : t.paused ? t_('pausedP') : null); return; }
      // xong lượt: gửi bức vẽ cuối cùng, rồi xem quân đi trên bàn cờ
      sendFinal(t); boardView();
    }
    // Người vẽ tự chấm: "✔ Vẽ xong" -> chọn người đoán đúng; "⏭️ Bỏ qua" -> hỏi lại rồi lộ đáp án, không ai được điểm
    function askHtml(t) {
      if (ask === 'skip') return `<div class="actAskT">${esc(t_('actSkipQ'))}</div><div class="actAsk"><button class="actAskSkip" data-k="skip">${esc(t_('actSkipBtn'))}</button><button class="actAskNo">${esc(t_(t.mode === 'voice' ? 'actCancelV' : 'actCancel'))}</button></div>`;
      // người đã đoán (mới nhất trước) lên đầu, kèm lượt đoán gần nhất
      const last = {}; guesses.forEach(g => { if (!g.rec && !g.emo) last[g.by] = g; });
      const ids = (game.ring || []).filter(id => id !== me && !isBlk(id) && !(t.out || []).includes(id)).sort((a, b) => ((last[b] || {}).at || 0) - ((last[a] || {}).at || 0));
      return `<div class="actAskT">${esc(t_('actWhoOk'))}</div><div class="actAsk">${ids.map(id => `<button class="actAskWho" data-k="ok" data-by="${esc(id)}" style="--c:${chColor(game, id)}"><b>✔ ${esc(chAvName(game, id))}</b>${last[id] ? `<span>${last[id].voice ? '🗣️ ' + esc(t_('actSaidIt')) : `“${esc(last[id].text || '')}”`}</span>` : ''}</button>`).join('')}<button class="actAskNo">${esc(t_(t.mode === 'voice' ? 'actCancelV' : 'actCancel'))}</button></div>`;
    }
    // 🙋 có bé giành quyền trả lời: người vẽ nghe bé nói rồi chấm (chủ phòng cũng chấm được trên máy C)
    const bzAskHtml = t => `<div class="actAskT">🙋 ${esc(t_('bzAnswering', { name: chAvName(game, t.buzz.by) }))}</div><div class="bzQ">${esc(t_('bzJudgeQ'))}</div>`
      + `<div class="actAsk bzBtns"><button class="big green" data-bzk="bzOk">${esc(t_('bzOk'))}</button><button class="big bzNo" data-bzk="bzNo">${esc(t_('bzNo'))}</button></div>`;
    $('pMsg').addEventListener('click', e => { const b = e.target.closest('[data-bzk]'), t = T(); if (!b || !iDraw() || t.state !== 'draw' || !t.buzz) return;
      document.querySelectorAll('[data-bzk]').forEach(x => { x.disabled = true; });
      net.set(room, `act/t${t.n}/cmd`, { k: b.dataset.bzk, at: net.now() }).catch(() => {}); });
    const openAsk = k => { const t = T(); if (!iDraw() || t.state !== 'draw') return; finishSticker(); ask = k; render(); };
    $('bActOk').onclick = () => openAsk('ok');
    $('bActSkip').onclick = () => openAsk('skip');
    const askClick = e => { if (!ask) return; const b = e.target.closest('button'); if (!b) return;
      const t = T(), k = b.dataset.k; ask = null;
      if (k && iDraw() && t.state === 'draw') { document.querySelectorAll('.actAsk button').forEach(x => x.disabled = true);
        net.set(room, `act/t${t.n}/cmd`, k === 'ok' ? { k, by: b.dataset.by, at: net.now() } : { k, at: net.now() }).catch(() => {}); return; }
      render(); };
    $('pMsg').addEventListener('click', askClick);
    // người tả (màn #guide): ✔ có người đoán đúng / ⏭️ bỏ qua, rồi cùng hộp hỏi như người vẽ
    $('gModel').addEventListener('click', e => { if (!iDraw() || T().mode !== 'voice') return;
      if (ask) return askClick(e);
      if (e.target.closest('.avOk')) openAsk('ok'); else if (e.target.closest('.avSkip')) openAsk('skip'); });
    // chọn ✏️ Vẽ / 🎤 Tả bằng lời trên thẻ
    let pickMode = 'draw';
    const markMode = () => document.querySelectorAll('.actModes button').forEach(b => { b.classList.toggle('on', b.dataset.m === pickMode); b.setAttribute('aria-pressed', b.dataset.m === pickMode); });
    $('pMsg').addEventListener('click', e => { const b = e.target.closest('.actModes button'); if (!b || b.disabled) return; pickMode = b.dataset.m; markMode(); });
    // chạm vào chồng bài: rút thẻ khác (máy C chia thẻ mới); trong lúc chờ thẻ mới thì không chọn được từ trên thẻ cũ
    $('pMsg').addEventListener('click', e => { const d = e.target.closest('.cd-deal:not(.chosen):not(.more) .cdDeck'); const t = T(); if (!d || !iDraw() || t.state !== 'card' || !card) return;
      const cd = d.closest('.cd'); cd.classList.add('more'); d.classList.add('tapped'); document.querySelectorAll('.actPick').forEach(x => { x.disabled = true; });
      net.set(room, `act/t${t.n}/more`, { k: (card.k || 0) + 1, side: d.dataset.side, at: net.now() }).catch(() => {});
      // máy C không trả lời (mất mạng): cho chạm lại sau 6 giây
      setTimeout(() => { if (cd.isConnected) { cd.classList.remove('more'); d.classList.remove('tapped'); document.querySelectorAll('.actPick').forEach(x => { x.disabled = false; }); } }, 6000); });
    $('pMsg').addEventListener('click', e => { const b = e.target.closest('button.actPick'); const t = T(); if (!b || b.disabled || !iDraw() || t.state !== 'card') return;
      document.querySelectorAll('button.actPick').forEach(x => { x.disabled = true; x.classList.toggle('picked', x === b); x.classList.toggle('faded', x !== b); });
      b.closest('.cd').classList.add('chosen');
      const v = actDescOnly(game) || (pickMode === 'voice' && game.voice !== false && micOk()) ? { i: +b.dataset.i, m: 'voice' } : +b.dataset.i;
      setTimeout(() => net.set(room, `act/t${t.n}/pick`, v), 700); });
    board.onchange = () => { streamDirty = true; };
    $('board').addEventListener('pointermove', () => { if (board.enabled) streamDirty = true; });
    setInterval(() => {
      const t = T();
      if (streamDirty && iDraw() && t.state === 'draw' && !document.hidden) { streamDirty = false; net.set(room, 'stream/act', { img: board.snapshot(), n: t.n, at: net.now() }).catch(() => {}); }
      const txt = game.phase === 'act' && t.state === 'draw' ? (t.paused ? '⏸ ' + fmt(t.remain) : '⏱ ' + fmt(t.endsAt - net.now())) : '';
      $('pTimer').textContent = $('gTimer').textContent = txt;
    }, 700);
    // ---- người tả bằng lời (Quan): màn #guide, bên trái là từ trên thẻ + ✔ / ⏭️, bên phải các đoạn đã gửi + lượt đoán, dưới cùng nút 🎤 ----
    function descView(t, w) {
      show('guide'); board.enabled = false;
      setI18n($('gRole'), 'actRoleDesc'); setI18n($('gModelLbl'), 'actYourWord');
      const word = w ? (actLocal(w) ? `${actLocal(w)} (${w.w.split('|')[0]})` : w.w.split('|')[0]) : '…';
      const model = ask ? `<div class="avAskBox">${askHtml(t)}</div>` : t.paused ? `<div class="chPrompt">${t_('pausedP')}</div>`
        : `<div class="avWord"><div class="avLive" aria-hidden="true"><span>🎙️</span><div class="avEq">${'<u></u>'.repeat(7)}</div></div><div class="avWordW lv${w ? w.p : 2}">${esc(word)}</div><div class="avWordS">${'⭐'.repeat(t.pts || (w && w.p) || 1)}${t.hint && t.cat ? ' · 💡 ' + esc(actCatName(t.cat)) : ''}</div>` +
          `<div class="avTip">${esc(t_(micOk() ? 'actDescTip' : 'actDescNoMic'))}</div>${actDoDont()}<div class="actAsk avBtns"><button type="button" class="avOk">${esc(t_('actOkV'))}</button><button type="button" class="avSkip">${esc(t_('actSkipBtn'))}</button></div></div>`;
      if ($('gModel').dataset.h !== model) { $('gModel').dataset.h = model; $('gModel').innerHTML = model; }
      const items = [...guesses.map(g => ({ at: g.at, h: actGuessBub(game, g) })), ...AVP.list.map((m, i) => ({ at: m.at, h: `<div class="bub out">${avClipHtml(m, i)}</div>` }))]
        .sort((a, b) => (a.at || 0) - (b.at || 0)).map(x => x.h).join('');
      const log = items || `<div class="chatEmpty">${esc(t_('actNoGuess'))}</div>`;
      if ($('gLog').dataset.h !== log) { $('gLog').dataset.h = log; $('gLog').innerHTML = log; $('gLog').scrollTop = $('gLog').scrollHeight; }
      avMark();
      const st = '';
      if ($('gStatus').dataset.h !== st) { $('gStatus').dataset.h = st; $('gStatus').innerHTML = st; }
      $('gChat').classList.remove('off');
      document.querySelectorAll('.gSend input, .gSend button').forEach(b => { b.disabled = false; });
    }
    // ---- người đoán ----
    function guessView(t) {
      if (t.state !== 'draw') return boardView();
      show('guide'); setDraw(false); setI18n($('gRole'), 'actRoleGuess');
      const dn = chName(game, t.drawer) + hostTagT(game, t.drawer), voice = t.mode === 'voice';
      setI18n($('gModelLbl'), voice ? 'actDescribing' : 'actDrawing', { name: dn });
      const img = $('gModel').dataset.img, fresh = actFresh(t);
      const model = fresh ? cardScene('reveal', t, cardPtsFace(t.pts || 1)) : voice ? actVoiceStage(game, t)
        : img ? '<img class="actLiveImg" alt="">' : `<div class="chPrompt">${esc(t_('liveEmpty'))}</div>`;
      if ($('gModel').dataset.h !== model) { const m = $('gModel'); m.dataset.h = model; m.innerHTML = model; if (fresh) setTimeout(render, 3300); paintPiles();
        cdFit(m, m.clientHeight - 16, m.clientWidth - 16); avMark(); }
      // tranh trực tiếp (~1,5 ảnh mỗi giây): chỉ đổi src của cùng một thẻ <img>, không dựng lại khung mỗi lần
      const li = img && $('gModel').querySelector('img.actLiveImg'); if (li && li.getAttribute('src') !== img) li.src = img;
      const mine = guesses.filter(g => !(g.by === me && g.rec)); // đang ghi của chính mình: panel ghi âm đã hiện
      const log = mine.length ? mine.map(g => g.by === me ? (g.voice ? `<div class="bub out">${avGuessClip(g)}</div>` : chatBubble(g, 'out')) : actGuessBub(game, g)).join('')
        : `<div class="chatEmpty">${esc(t_('actNoGuess'))}</div>`;
      if ($('gLog').dataset.h !== log) { $('gLog').dataset.h = log; $('gLog').innerHTML = log; $('gLog').scrollTop = $('gLog').scrollHeight; }
      actEmoPop($('gModel').parentNode, guesses);
      const bzMe = t.buzz && t.buzz.by === me;
      const st = (t.buzz ? `<b class="bzSt${bzMe ? ' me' : ''}">🙋 ${esc(bzMe ? t_('bzYou') : t_('bzAnswering', { name: chAvName(game, t.buzz.by) }))}</b>`
        : t.paused ? t_('pausedP') : t_(voice ? 'actDescHelp' : 'actGuessHelp', { name: esc(dn), n: t.pts || 0 })) + (t.hint ? `<div class="actHint">${actHintHtml(t)}</div>` : '');
      if ($('gStatus').dataset.h !== st) { $('gStatus').dataset.h = st; $('gStatus').innerHTML = st; }
      const can = !t.paused;
      $('gChat').classList.toggle('off', !can);
      bzPaint();
      $('gTypeGo').classList.toggle('hidden', !voice); $('gTypeGo').disabled = !can || !!t.buzz;
      document.querySelectorAll('.gSend input, .gSend button').forEach(b => { b.disabled = !can; });
    }
    // 🙋 nút giành quyền nói đáp án (Quan: bé chưa biết gõ). Bấm sai bị cấm ACT_BZ_BAN; đang có người trả lời / tạm dừng thì không bấm được
    let bzSent = 0;
    function bzPaint() {
      const t = T(), b = $('gBuzz'), on = game.say === true && game.phase === 'act' && t.state === 'draw' && !iDraw() && (game.ring || []).includes(me);
      b.classList.toggle('hidden', !on); if (!on) return;
      const wait = Math.max(((t.bzBan || {})[me] || 0) - net.now(), 0), pend = !t.buzz && bzSent > (t.bzLast || t.pickAt || 0) && net.now() - bzSent < 4000;
      const recOn = !!(comp && comp.rec);
      const txt = recOn ? t_('bzRecOn') : wait > 0 ? '⏳ ' + t_('bzWait', { n: Math.ceil(wait / 1000) }) : t_('bzBtn');
      if (b.textContent !== txt) b.textContent = txt;
      b.classList.toggle('recOn', recOn);
      b.disabled = !!t.paused || wait > 0 || pend || recOn;
    }
    // lượt tả bằng lời: người đoán chọn ⌨️ gõ đáp án hoặc 🙋 nói đáp án (Quan); ⌨️ đưa con trỏ vào ô gõ
    $('gTypeGo').onclick = () => { const i = $('gText'); if (i.disabled) return; i.scrollIntoView({ block: 'nearest' }); i.focus(); };
    $('gBuzz').onclick = () => { const t = T(); if ($('gBuzz').disabled || iDraw() || t.state !== 'draw' || t.paused) return;
      avStop();
      // có micro (Quan): mở panel ghi âm ngay, nói đáp án rồi bấm gửi; trò chơi chạy tiếp, máy khác chỉ thấy "… đang nói"
      if (micOk()) { if (!(comp && comp.rec)) { $('gMic').click(); setTimeout(() => { $('gRecPanel').scrollIntoView({ block: 'nearest' }); bzPaint(); }, 400); } return; }
      // không ghi âm được (LAN http…): như cũ, dừng lượt và nói to cho cả phòng nghe
      const at = net.now(); bzSent = at; $('gBuzz').disabled = true;
      net.set(room, `act/t${t.n}/bz/${at.toString(36) + Math.random().toString(36).slice(2, 6)}`, { by: me, at }).catch(() => {});
      setTimeout(bzPaint, 4000); }; // trọng tài không trả lời: cho bấm lại
    setInterval(() => { if (curScreen() === 'guide' && isAct(game)) bzPaint(); }, 500);
    const send = m => { const t = T(), at = net.now(), k = at.toString(36) + Math.random().toString(36).slice(2, 6);
      if (actBench()) return Promise.resolve(false);
      // người tả: chỉ gửi giọng nói (gõ chữ thì lộ đáp án)
      if (iDraw()) return t.mode === 'voice' && t.state === 'draw' && m.voice ? net.set(room, `act/t${t.n}/v/${k}`, { voice: m.voice, dur: m.dur || null, at, sid: m.sid || null }).then(() => true) : Promise.resolve(false);
      if (t.state !== 'draw' || t.paused) return Promise.resolve(false);
      if (m.voice) return net.set(room, `act/t${t.n}/g/${k}`, { by: me, voice: m.voice, dur: m.dur || null, at }).then(() => true);
      if (!m.text) return Promise.resolve(false);
      return net.set(room, `act/t${t.n}/g/${k}`, { by: me, text: m.text, at }).then(() => true); };
    // máy C chạy kèm cũng cần nút 🎤 khi chủ phòng tả bằng lời; act/t<n>/rec báo cho mọi người "đang nói…"
    let recN = null, gRecN = null;
    comp = voiceComposer(send, () => render(), on => { const t = T();
      $('gModel').classList.toggle('avRecOn', !!on);
      if (on && iDraw() && t.mode === 'voice' && t.n) { recN = t.n; net.set(room, `act/t${t.n}/rec`, { at: net.now() }).catch(() => {}); }
      else if (!on && recN) { net.set(room, `act/t${recN}/rec`, null).catch(() => {}); recN = null; }
      // người đoán đang ghi câu trả lời: mọi máy thấy "🎙️ … đang nói" trong khung đoán
      if (on && !iDraw() && t.state === 'draw' && t.n) { gRecN = t.n; net.set(room, `act/t${t.n}/g/r_${me}`, { by: me, rec: true, at: net.now() }).catch(() => {}); }
      else if (!on && gRecN) { net.set(room, `act/t${gRecN}/g/r_${me}`, null).catch(() => {}); gRecN = null; }
      bzPaint(); }, {
      // tiếng nói đi thẳng tới người đoán trong lúc ghi (Quan): act/t<n>/sc/<sid>
      begin() { const t = T(); if (!iDraw() || t.mode !== 'voice' || t.state !== 'draw' || !t.n) return null;
        const sid = net.now().toString(36) + Math.random().toString(36).slice(2, 6), path = `act/t${t.n}/sc/${sid}`;
        net.set(room, path + '/at', net.now()).catch(() => {}); return { sid, path }; },
      push: (L, i, b) => net.set(room, `${L.path}/p${i}`, b).catch(() => {}),
      end: (L, i) => net.set(room, `${L.path}/end`, i).catch(() => {}) });
    // Lắng nghe sau cùng: Firebase có thể gọi callback ngay lập tức (dữ liệu đã có trong bộ nhớ đệm từ net.get ở trên),
    // khi đó render() dùng setDraw / okSent... phải được khai báo rồi, nếu không sẽ lỗi và màn chờ không hiện (Quan)
    net.on(room, 'game', v => { game = v || {}; if (!embed) setHelpCtx(game, 'solo'); sync(); autoOk(); actVoiceSync(room, game, embed ? 'embed' : 'player', () => !iDraw(), render); render(); });
    if (!embed) watchPile(net, room, () => game);
    net.on(room, 'players', v => { players = v || {}; const pm = players[me]; if (pm && pm.name) { name = pm.name; av = pm.av || null; } if (game.phase !== 'act') render(); });
    if (!embed) watchBlocked(room, () => { WV.sig = ''; if (game.phase) render(); });
    // máy này cũng có thể làm trọng tài khi máy chủ phòng tắt (máy C chơi kèm thì đã có trọng tài của máy C)
    if (!embed) { if (curRef) curRef.stop(); curRef = referee(room, { onLead: L => { document.body.classList.toggle('refLead', L); WV.sig = ''; render(); } });
      $('actAgain').onclick = () => curRef && curRef.hostAway() && curRef.again(); }
    window.addEventListener('langchange', () => { listSig = ''; $('gModel').dataset.h = ''; $('gLog').dataset.h = ''; emoTips(); $('pEmo').title = t_('actEmoHint'); render(); });
  }

  /* ---- Hồ sơ người chơi (Quan): tên + avatar, lưu trên máy này để lần sau vào phòng không phải hỏi lại ---- */
  // Lựa chọn "Chủ phòng cũng chơi" lần trước của máy này (Quan): '0' = không chơi, dùng cho phòng mới.
  const hostPlayOff = () => { try { return localStorage.getItem('santa-host-play') === '0'; } catch (e) { return false; } };
  const loadProfile = () => { try { const name = (localStorage.getItem('santa-name') || '').trim(), av = localStorage.getItem('santa-av');
    return name ? { name, av: AVATARS.includes(av) ? av : null } : null; } catch (e) { return null; } };
  const saveProfile = (name, av) => { try { localStorage.setItem('santa-name', name); if (av) localStorage.setItem('santa-av', av); } catch (e) {} };
  // Ô nhập tên + lưới avatar. o = {head, btn, name, av, players() (để báo tên / avatar đã có người lấy), known, note, cancel, submit(name, av)}
  function profileUI(box, o) {
    let av = o.av || null, note = '';
    const P = () => (o.players && o.players()) || null;
    const taken = v => !!v && !!o.players && nameTaken(P(), v, DEVICE_ID) && nameKey(o.known) !== nameKey(v);
    box.innerHTML = `<div class="chHead">${o.head}</div><label class="chNameRow"><span>${esc(t_('chNameLbl'))}</span><input id="chName" maxlength="20" autocomplete="off" value="${esc(o.name || '')}" placeholder="${esc(t_('chNamePh'))}"></label>` +
      `<div class="chAvRow"><span>${esc(t_('chAvLbl'))}</span><div id="chAvs" class="chAvs"></div></div><div id="chNoteBox"></div><p class="err pfErr"></p><button id="chJoinBtn" class="big green">${esc(o.btn)}</button>` +
      (o.cancel ? `<button type="button" class="linkBtn pfCancel">${esc(t_('back'))}</button>` : '');
    const inp = box.querySelector('#chName'), errEl = box.querySelector('.pfErr'), err = m => { errEl.textContent = m; };
    // Tên trùng với một người chơi (không phải chủ phòng): có thể chính là mình trên máy / tab mới -> nút "↩️ Đó là mình"
    const meBtn = document.createElement('button'); meBtn.type = 'button'; meBtn.className = 'rjMe hidden';
    box.querySelector('.chNameRow').after(errEl, meBtn); // ngay dưới ô tên, không bị khung avatar đẩy xuống khuất
    let busy = false, fail = ''; // fail: máy cũ vẫn trả lời -> giữ lời báo cho đến khi người dùng sửa tên
    const holderOf = v => o.reclaim && v ? nameHolder(P(), v, DEVICE_ID) : null;
    const mark = (v, focus) => { const bad = taken(v), h = bad && holderOf(v);
      inp.classList.toggle('bad', bad); err(bad ? fail || nameTakenMsg(P(), v, DEVICE_ID, !!h) : '');
      meBtn.classList.toggle('hidden', !h); if (h && !busy) { meBtn.dataset.pid = h[0]; meBtn.textContent = t_('rjMe', { who: (h[1].av ? h[1].av + ' ' : '') + h[1].name }); }
      if (bad && focus) inp.focus(); return bad; };
    meBtn.onclick = async () => { const pid = meBtn.dataset.pid; if (busy || !pid) return;
      busy = true; meBtn.disabled = true; meBtn.textContent = t_('rjChecking'); err('');
      try { await o.reclaim(pid); } catch (e) { fail = e.message; } busy = false; meBtn.disabled = false; if (box.contains(inp)) mark(inp.value.trim()); };
    const go = () => { const v = inp.value.trim(); if (!v) { err(t_('chNeedName')); inp.focus(); return; }
      if (mark(v, true)) return;
      err(''); o.submit(v, av); };
    // Báo ngay khi gõ trùng tên người đã vào phòng
    inp.oninput = () => { fail = ''; mark(inp.value.trim()); };
    box.querySelector('#chJoinBtn').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
    if (o.cancel) box.querySelector('.pfCancel').onclick = o.cancel;
    const refresh = n => { if (n !== undefined) note = n; const pl = P();
      // Avatar: giữ cái đã chọn; mặc định là avatar lần trước (nếu còn trống), không thì một cái ngẫu nhiên chưa ai lấy
      if (!av || avTaken(pl, av, DEVICE_ID)) { let last = null; try { last = localStorage.getItem('santa-av'); } catch (e) {}
        const free = AVATARS.filter(a => !avTaken(pl, a, DEVICE_ID));
        av = AVATARS.includes(last) && free.includes(last) ? last : free.length ? free[Math.floor(Math.random() * free.length)] : AVATARS[0]; }
      // avatar người khác đã lấy thì mờ đi, không chọn được
      const avs = AVATARS.map(a => { const tk = avTaken(pl, a, DEVICE_ID);
        return `<button type="button" class="chAvB${a === av ? ' on' : ''}${tk ? ' taken' : ''}" data-av="${a}"${tk ? ' disabled' : ''} aria-pressed="${a === av}">${a}</button>`; }).join('');
      const g = box.querySelector('#chAvs'); if (g.dataset.h !== avs) { g.dataset.h = avs; g.innerHTML = avs; }
      box.querySelector('#chNoteBox').innerHTML = note; };
    box.querySelector('#chAvs').onclick = e => { const b = e.target.closest('.chAvB'); if (!b || b.disabled) return; av = b.dataset.av; refresh(); };
    refresh(o.note || ''); if (!o.name) setTimeout(() => inp.focus(), 50); else if (o.players) mark(inp.value.trim());
    return { refresh: n => { refresh(n); if (!busy && inp.value.trim()) mark(inp.value.trim()); } };
  }

  /* ---- Link phòng đã đóng / không còn (Quan: người chơi lưu link vào bookmark, lần sau mở ra thì phòng đã đóng) ----
     Thay cho dòng báo lỗi cụt: báo phòng đã đóng (hoặc không tìm thấy), ô nhập mã phòng mới, các phòng đã vào gần đây,
     📸 album nếu phòng có ván đã lưu, và nút về trang chủ. Dùng cho ?join=, link đội ?room=&team=, ?host= và ?watch=. */
  const roomGone = room => Promise.all([net.get(room, 'game'), isClosed(room)]).then(([g, c]) => !g || c, () => false);
  function deadRoom(box, room, why, arch) {
    const key = why + ':' + I18N.lang + ':' + (arch || '');
    forgetRoom(room); forgetHost(room); $('welcome').classList.add('hidden'); $('autoJoin').classList.add('hidden');
    if (box._dead === key && box.querySelector('.deadRoom')) return;
    const typed = $('drCode') ? $('drCode').value : ''; box._dead = key;
    box.innerHTML = `<div class="deadRoom ${why}"><div class="drIco" aria-hidden="true">${why === 'closed' ? '🚪' : '🔍'}</div>` +
      `<h3>${esc(noEmoji(t_(why === 'closed' ? 'closedHead' : 'deadGoneHead')))}</h3>` +
      `<p class="drMsg">${t_(why === 'closed' ? 'deadClosedMsg' : 'deadGoneMsg', { room: `<b>${esc(room)}</b>` })}</p>` +
      (why === 'closed' ? `<section class="drRes"></section>` : '') +
      (arch ? `<button type="button" class="drAlbum secondary">${esc(t_('closedAlbum'))}</button>` : '') +
      `<div class="drJoin"><label for="drCode">${esc(t_('deadOther'))}</label>` +
      `<div class="codeRow"><input id="drCode" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="${esc(t_('roomPh'))}"><button type="button" id="drGo" class="green">${esc(t_('homeJoinBtn'))}</button></div>` +
      `<p id="drErr" class="err"></p></div><div id="drRecent" class="recentBox hidden"></div>` +
      `<p class="drTip">${esc(t_('deadTip'))}</p><button type="button" class="linkBtn drHome">${esc(t_('closedHome'))}</button></div>`;
    const inp = $('drCode'), err = $('drErr'); inp.value = typed;
    const go = async code => {
      code = cleanCode(code); err.textContent = '';
      if (!/^[A-Z0-9]{4,6}$/.test(code)) { err.textContent = t_(code ? 'codeBad' : 'enterRoom'); inp.focus(); return; }
      $('drGo').disabled = true; let g = null, c = false;
      try { [g, c] = await Promise.all([net.get(code, 'game'), isClosed(code)]); } catch (e) {}
      if ($('drGo')) $('drGo').disabled = false;
      if (!g || c) { if (c) forgetRoom(code); err.textContent = t_(g ? 'roomClosed' : 'roomNotFound', { room: code }); inp.select(); return; }
      try { sessionStorage.removeItem('santa-noauto'); } catch (e) {}
      location.assign(location.pathname + '?join=' + code); // tải lại trang: vào phòng mới như mở link mới
    };
    inp.oninput = () => { const v = cleanCode(inp.value); if (inp.value !== v) inp.value = v; err.textContent = ''; };
    inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(inp.value); };
    $('drGo').onclick = () => go(inp.value);
    const al = box.querySelector('.drAlbum'); if (al) al.onclick = () => location.assign(location.pathname + `?album=${room}&s=${encodeURIComponent(arch)}`);
    box.querySelector('.drHome').onclick = () => { try { sessionStorage.setItem('santa-noauto', '1'); } catch (e) {} location.assign(location.pathname); };
    paintRecent($('drRecent'), room, code => { inp.value = code; go(code); });
    if (why === 'closed') paintClosedResults(box.querySelector('.drRes'), room); // 📊 kết quả chỉ xem (Quan)
    if (!isMobile()) setTimeout(() => inp.focus(), 60);
  }
  // Mở link của phòng đã đóng / không còn từ một màn hình khác (?room=&team=, ?host=, ?watch=): chuyển sang ?join= và hiện màn trên
  function deadLink(room) { history.replaceState(null, '', location.pathname + '?join=' + room); show('home'); openChooser(room); }

  /* ---- 🚪 Phòng đã đóng: khán giả vẫn xem được kết quả (Quan: "Closed Room – Spectator Access") ----
     Chỉ đọc: bảng xếp hạng, điểm từng người / đội, người thắng và kết quả từng vòng (lượt). Lấy từ ván đang có trong phòng
     (kể cả khi đóng giữa chừng: "kết quả lúc phòng đóng"); phòng đã "Chơi lại" về sảnh thì lấy ván đã lưu cuối (game.archive).
     Ảnh và giọng nói không hiện ở đây (nút 📸 album có đủ). Hiện trong deadRoom(..., 'closed'), dưới thông báo. */
  const crCache = {};
  async function closedData(room) {
    if (crCache[room]) return crCache[room];
    const g = await net.get(room, 'game'); let d = null;
    if (g && g.phase && g.phase !== 'lobby') {
      if (isAct(g)) { // chỉ đọc res của từng lượt (không tải tranh / giọng nói)
        const N = (g.turn && g.turn.n) || 0, rs = await Promise.all([...Array(N)].map((_, i) => net.get(room, `act/t${i + 1}/res`).catch(() => null)));
        d = { kind: 'act', h: g, done: g.phase === 'final', turns: rs.map((r, i) => r && { n: i + 1, ...r }).filter(Boolean) };
      } else if (isChain(g)) d = { kind: 'chain', h: g, done: g.phase === 'final' || g.phase === 'show' };
      else {
        const teams = (await net.get(room, 'teams')) || {}, res = g.results || {}, T = teamsOf(g), ord = g.order || [];
        const rounds = Object.keys(res).map(Number).filter(r => r > 0 && res[r] && T.some(t => res[r][t])).sort((a, b) => a - b)
          .map(r => ({ r, pose: ord.length ? ord[(r - 1) % ord.length] : null, res: res[r] }));
        d = { kind: 'team', T, teams, scores: g.scores || {}, rounds, done: g.phase === 'final', online: isOnline(g) };
      }
    } else if (g && g.archive) { // về sảnh sau "Chơi lại": ván đã lưu cuối cùng
      const h = await net.get(room, `history/${g.archive}`);
      if (h && h.play === 'activity') d = { kind: 'act', h, done: true, turns: actTurns(h) };
      else if (h && h.play === 'chain') d = { kind: 'chain', h, done: true };
      else if (h) { const T = ALL_TEAMS.slice(0, h.teamCount || 2);
        d = { kind: 'team', T, teams: h.teams || {}, scores: h.scores || {}, done: true,
          rounds: [...Array(h.rounds || 0)].map((_, i) => { const it = (h.r || {})['r' + (i + 1)] || {}; return { r: i + 1, pose: it.pose, res: it.res || {} }; }).filter(x => T.some(t => x.res[t])) }; }
    }
    return (crCache[room] = d || { kind: 'none' });
  }
  // xếp hạng: cùng điểm thì cùng hạng; 🥇🥈🥉 rồi số
  const crMedal = k => ['🥇', '🥈', '🥉'][k] || `${k + 1}.`;
  function crRankHtml(rows) { // rows: [{name, cls, main, sub}] đã sắp xếp, key = giá trị để so hạng
    let rank = 0;
    return `<ol class="crRank">` + rows.map((x, i) => { if (i && x.key !== rows[i - 1].key) rank = i;
      return `<li class="${rank === 0 ? 'top' : ''}"><span class="crMd">${crMedal(rank)}</span><span class="crNm ${x.cls || ''}">${esc(x.name)}</span><span class="crSc">${esc(x.main)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></li>`; }).join('') + '</ol>';
  }
  function closedResultsHtml(d) {
    if (!d || d.kind === 'none') return `<p class="crNone">${esc(t_('crNone'))}</p>`;
    const head = `<h4>${esc(t_(d.done ? 'crHead' : 'crHeadMid'))}</h4>` + (d.done ? '' : `<p class="crMid">${esc(t_('crMid'))}</p>`);
    const win = (names, key) => names.length ? `<div class="crWin">${esc(t_(d.done ? key : 'crLead', { who: names.join(' & ') }))}</div>` : `<div class="crWin none">${esc(t_('crNoWin'))}</div>`;
    let body = '';
    if (d.kind === 'team') {
      const { T, teams, scores, rounds } = d, sc = t => scores[t] || 0, tot = t => rounds.reduce((s, x) => s + ((x.res[t] && x.res[t].claps) || 0), 0);
      const top = topTeams(T, sc), R = [...T].sort((a, b) => sc(b) - sc(a) || tot(b) - tot(a));
      body = `<div class="crGame">${esc(t_(d.online ? 'playOnline' : 'playHall'))}</div>` + win(top.map(t => teamName(teams, t)), 'crWinTeam') +
        `<h5>${esc(t_('crRank'))}</h5>` + crRankHtml(R.map(t => ({ key: sc(t), name: teamName(teams, t), cls: 'c' + t, main: t_('crWonN', { n: sc(t) }), sub: `${tot(t)} 👏` }))) +
        (rounds.length ? `<h5>${esc(t_('crRounds'))}</h5><div class="crTblW"><table class="crTbl"><thead><tr><th>${esc(t_('crRoundCol'))}</th>${T.map(t => `<th class="c${t}">${esc(teamName(teams, t))}</th>`).join('')}</tr></thead><tbody>` +
          rounds.map(x => { const w = x.res.winner && x.res.winner !== 'draw' ? String(x.res.winner).split('') : [];
            return `<tr><td>${x.r}${x.res.winner === 'draw' ? ` · 🤝 ${esc(t_('crDraw'))}` : ''}${x.pose != null && window.Santa && Santa.name ? `<small>${esc(Santa.name(x.pose))}</small>` : ''}</td>` +
              T.map(t => `<td class="${w.includes(t) ? 'win' : ''}">${(x.res[t] && x.res[t].claps) || 0} 👏${w.includes(t) ? ' 🏆' : ''}</td>`).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : '');
    } else if (d.kind === 'act') {
      const h = d.h, pos = h.pos || {}, p = id => pos[id] || 0, ch = d.done ? (h.champ || []) : topTeams(h.ring || [], p);
      body = `<div class="crGame">${esc(t_('playAct'))}${h.ended ? ` · ${esc(t_('actEnded'))}` : ''}</div>` + win(ch.map(id => chAvName(h, id)), 'crWin') +
        `<h5>${esc(t_('crRank'))}</h5>` + crRankHtml([...(h.ring || [])].sort((a, b) => p(b) - p(a)).map(id => ({ key: p(id), name: chAvName(h, id), main: t_('crPos', { n: p(id), goal: h.goal || '?' }) }))) +
        (d.turns.length ? `<h5>${esc(t_('crTurns'))}</h5><div class="crTurns">${actAnsHtml(h, d.turns.map(x => ({ ...x, voice: null })), false, null)}</div>` : '');
    } else if (d.kind === 'chain') {
      const h = d.h, N = chainN(h);
      body = `<div class="crGame">${esc(t_('playChain'))}</div><h5>${esc(t_('crPlayers'))}</h5><ul class="crPl">${(h.ring || []).map(id => `<li>${esc(chAvName(h, id))}</li>`).join('')}</ul>` +
        `<p class="crMid">${esc(t_('crStories', { n: N }))}</p>`;
    }
    return head + body + `<p class="crRO">${esc(t_('crRO'))}</p>`;
  }
  function paintClosedResults(el, room) {
    if (!el) return;
    const draw = d => { if (el.isConnected) el.innerHTML = closedResultsHtml(d); };
    if (crCache[room]) return draw(crCache[room]);
    el.innerHTML = `<p class="crLoad">${esc(t_('crLoad'))}</p>`;
    closedData(room).then(draw, () => { if (el.isConnected) el.innerHTML = ''; });
  }

  /* ---- Vào phòng (?join=MÃ, hoặc gõ mã ở trang chủ) ----
     Chưa biết tên thì hỏi tên + avatar (lưu lại); đã biết thì: Tam sao / Activity vào thẳng, các trò chia đội thì chọn đội và vai (✏️ vẽ / 🗣️ gợi ý) */
  function openChooser(room) {
    closeChooser(); showJoin(); $('joinCard').classList.add('fromLink', 'choosing');
    const box = $('chooser'); box.classList.remove('hidden');
    let game, teams = {}, busyBtn = false, players, autoTried = false, av = null, form = null, closed = false, shut = false;
    let prof = loadProfile(), editing = !prof, chBlk = {}; // trò chia đội: hỏi tên trước khi chọn đội
    // Tam sao thất bản / Activity: không chọn đội, chỉ cần tên. Máy đã có trong phòng (tải lại trang) thì vào lại luôn
    const chainJoin = nm => { busyBtn = true; $('joinErr').textContent = '';
      (isAct(game) ? startAct : startChain)(room, nm, av).catch(err => { $('joinErr').textContent = err.message; busyBtn = false;
        const v = $('chName') ? $('chName').value : nm; form = null; box.innerHTML = ''; paint(); if ($('chName')) { $('chName').value = v; $('chName').classList.toggle('bad', nameTaken(players, v, DEVICE_ID)); } }); };
    const freeAv = want => { const free = AVATARS.filter(a => !avTaken(players, a, DEVICE_ID));
      return want && free.includes(want) ? want : free.length ? free[Math.floor(Math.random() * free.length)] : AVATARS[0]; };
    const paintChain = () => {
      if (players === undefined) { box.innerHTML = '⏳'; return; }
      // Tab mới trên cùng trình duyệt (tab cũ đã đóng): lấy lại mã người chơi đã lưu cho phòng này
      const sv = !(players && players[DEVICE_ID]) && savedPid(room);
      if (sv && sv.id !== DEVICE_ID && players[sv.id] && players[sv.id].name && !players[sv.id].host) adoptPid(room, sv);
      const me = players && players[DEVICE_ID], known = me && me.name;
      if (known && !noAuto && !autoTried) { autoTried = true; av = me.av || null; return chainJoin(known); }
      // Đã lưu tên trên máy này và tên còn trống: vào thẳng, không hỏi lại (Quan)
      if (!known && prof && !noAuto && !autoTried && !nameTaken(players, prof.name, DEVICE_ID)) { autoTried = true; av = freeAv(prof.av); return chainJoin(prof.name); }
      const note = game.phase && game.phase !== 'lobby' && !(game.ring || []).includes(DEVICE_ID) ? `<p class="chNote">${esc(t_('chRunning'))}</p>` : '';
      if (!form || !$('chName')) {
        form = profileUI(box, { head: t_(isAct(game) ? 'actJoinHead' : 'chJoinHead', { room: esc(room) }), btn: t_('chJoin'), name: known || (prof && prof.name) || '', av: (me && me.av) || av || (prof && prof.av),
          players: () => players, known, note, submit: (v, a) => { av = a; chainJoin(v); },
          reclaim: async pid => { const p = await reclaimSlot(room, pid); av = p.av || null; autoTried = true; chainJoin(p.name); } });
      } else form.refresh(note);
    };
    const paint = () => {
      if (closed || busyBtn || curScreen() !== 'home') return;
      if (game === undefined) { box.innerHTML = '⏳'; return; }
      if (!game || shut) { form = null; return deadRoom(box, room, shut ? 'closed' : 'gone', game && game.archive); } // 🚪 phòng đã đóng / không còn: báo + ô nhập mã phòng khác
      if (box.querySelector('.deadRoom')) box.innerHTML = '';
      if (isSolo(game)) return paintChain();
      if (editing) { // hỏi tên + avatar một lần, lần sau vào thẳng bước chọn đội
        if (!form || !$('chName')) form = profileUI(box, { head: t_('profHead', { room: esc(room) }), btn: t_('profNext'), name: (prof && prof.name) || '', av: prof && prof.av,
          submit: (v, a) => { saveProfile(v, a); prof = loadProfile(); editing = false; form = null; box.innerHTML = ''; paint(); } });
        return;
      }
      form = null;
      const online = isOnline(game);
      box.innerHTML = `<div class="meHello">${esc(t_('chHello', { who: (prof.av ? prof.av + ' ' : '') + prof.name }))} <button type="button" class="linkBtn chMe">${esc(t_('meEdit'))}</button></div>` +
        `<div class="chHead">${t_(online ? 'chooseHead' : 'chooseHeadHall', { room: esc(room) })}</div>` + teamsOf(game).map(t => {
        const tm = teams[t] || {}, taken = tm.online && tm.device && tm.device !== DEVICE_ID && !chBlk[tm.device], gn = guideCount(tm);
        return `<div class="chRow"><span class="chName t${t}">${esc(teamName(teams, t))}</span><span class="chBtns">` +
          `<button class="chBtn" data-t="${t}" data-r="draw"${taken ? ' disabled' : ''}>${esc(taken ? t_('chTaken') : t_('roleDraw'))}</button>` +
          (online ? `<button class="chBtn guide" data-t="${t}" data-r="guide">${esc(t_('roleGuide'))}${gn ? ` <small>(${gn})</small>` : ''}</button>` : '') + '</span></div>';
      }).join('');
    };
    paint();
    const offs = [net.on(room, 'game', v => { game = v; paint(); }), net.on(room, 'teams', v => { teams = v || {}; paint(); }), net.on(room, 'players', v => { players = v || {}; paint(); }), net.on(room, 'closed', v => { shut = !!v; if (shut) forgetRoom(room); paint(); }), net.on(room, 'blocked', v => { chBlk = v || {}; paint(); })];
    box.onclick = async e => {
      if (e.target.closest('.chMe')) { editing = true; box.innerHTML = ''; return paint(); }
      const b = e.target.closest('.chBtn'); if (!b || b.disabled) return;
      busyBtn = true; b.disabled = true; $('joinErr').textContent = '';
      try { await (b.dataset.r === 'guide' ? startGuide(room, b.dataset.t) : startPlayer(room, b.dataset.t)); offs.forEach(f => f()); }
      catch (err) { $('joinErr').textContent = err.message; busyBtn = false; paint(); } };
    const onLang = () => { if (closed) return; if ($('chName') && !busyBtn) { const v = $('chName').value; form = null; box.innerHTML = ''; paint(); if ($('chName')) $('chName').value = v; } else paint(); };
    window.addEventListener('langchange', onLang);
    closeChooser = () => { closed = true; offs.forEach(f => f()); window.removeEventListener('langchange', onLang); box.innerHTML = ''; box.onclick = null; box.classList.add('hidden');
      $('joinCard').classList.remove('fromLink', 'choosing'); closeChooser = () => {}; };
  }

  /* ================= Cài đặt: chọn hình ================= */
  // Lưu trên máy này (máy C) danh sách hình KHÔNG dùng (số = hình có sẵn, "c:..."/"u:..." = ảnh tự thêm),
  // để hình mới thêm sau này mặc định được chọn
  const getOff = () => { try { return JSON.parse(localStorage.getItem('santa-poses-off')) || []; } catch (e) { return []; } };
  const setOff = a => localStorage.setItem('santa-poses-off', JSON.stringify(a));
  function enabledPoses() { const off = getOff(), all = Santa.ids(), on = all.filter(i => !off.includes(i)); return on.length ? on : all; }
  // Tên + đường dẫn của ảnh tự thêm có trong lượt chơi, gửi kèm để khán giả cũng hiện được
  function customMap(order) { const a = order.filter(i => typeof i === 'string').map(id => ({ id, ...Santa.info(id) })).filter(c => c.src); return a.length ? a : null; }
  let needOneMsg = false, curGrp = 'easy';
  const grpOf = id => Santa.groups.find(g => g.id === id);
  const GRP_LBL = { easy: 'grpEasy', medium: 'grpMedium', custom: 'grpCustom' };
  function renderSettings() {
    const off = getOff(), all = Santa.ids(), n = all.length, on = all.filter(i => !off.includes(i)).length;
    $('setSub').textContent = needOneMsg ? t_('picNeedOne') : t_('picSub', { n: on, t: n });
    $('setSub').classList.toggle('warn', needOneMsg);
    $('grpTabs').innerHTML = Santa.groups.map(g => { const k = g.ids.filter(i => !off.includes(i)).length;
      return `<div class="grpTab${g.id === curGrp ? ' on' : ''}" data-g="${g.id}"><input type="checkbox" data-grp="${g.id}"${k ? ' checked' : ''}${g.ids.length ? '' : ' disabled'}>` +
        `<span class="gName">${t_(GRP_LBL[g.id])}</span><span class="cnt">${t_('grpCount', { n: k, t: g.ids.length })}</span></div>`; }).join('');
    Santa.groups.forEach(g => { const k = g.ids.filter(i => !off.includes(i)).length, cb = $('grpTabs').querySelector(`[data-grp="${g.id}"]`); cb.indeterminate = k > 0 && k < g.ids.length; });
    const cu = curGrp === 'custom';
    $('cuBar').classList.toggle('hidden', !cu);
    $('poseGrid').className = 'poseGrid grp-' + curGrp;
    $('poseGrid').innerHTML = grpOf(curGrp).ids.map(i => { const sel = !off.includes(i), link = typeof i === 'string' && i.startsWith('u:');
      return `<label class="poseCard${sel ? '' : ' off'}${cu ? ' custom' : ''}">` +
        (cu ? `<button class="cuDel" data-del="${esc(i)}" title="${esc(t_('delete'))}">🗑️</button>` + (link ? `<span class="cuTag" title="${esc(t_('cuLinkTag'))}">🔗</span>` : '') : '') +
        `<div class="pic">${Santa.render(i)}</div><div class="cap"><input type="checkbox" data-i="${esc(i)}"${sel ? ' checked' : ''}> <span>${esc(Santa.name(i))}</span></div></label>`; }).join('') +
      (cu && !grpOf('custom').ids.length ? `<div class="cuEmpty">${esc(t_('cuEmpty'))}</div>` : '');
    if (cu) renderCuFolder();
  }
  const saveOff = off => { needOneMsg = Santa.ids().every(i => off.includes(i)); return needOneMsg; };
  const idOf = v => /^\d+$/.test(v) ? +v : v; // số = hình có sẵn, chuỗi = ảnh tự thêm
  $('poseGrid').onchange = e => { const c = e.target.closest('input[data-i]'); if (!c) return;
    const i = idOf(c.dataset.i); let off = getOff().filter(x => x !== i); if (!c.checked) off.push(i);
    if (saveOff(off)) off = off.filter(x => x !== i); // luôn giữ ít nhất 1 hình
    setOff(off); renderSettings(); };
  $('grpTabs').onclick = e => { const cb = e.target.closest('input[data-grp]'), tab = e.target.closest('.grpTab'); if (!tab) return;
    const g = grpOf(tab.dataset.g);
    if (cb) { const ids = g.ids; let off = getOff().filter(x => !ids.includes(x)); if (!cb.checked) off = off.concat(ids);
      if (saveOff(off)) off = off.filter(x => !ids.includes(x)); setOff(off); }
    curGrp = g.id; cuMsg(''); renderSettings(); };
  $('picAll').onclick = () => { needOneMsg = false; setOff([]); renderSettings(); };
  $('picNone').onclick = () => { needOneMsg = true; setOff(Santa.ids().slice(1)); renderSettings(); };
  $('btnSettings').onclick = async () => { if ((document.body.dataset.screen || 'home') !== 'home') return; needOneMsg = false; curGrp = 'easy'; cuMsg('');
    renderSettings(); navPush('settings'); show('settings');
    // tải lại danh sách ảnh tự thêm (có thể vừa chép thêm ảnh vào thư mục)
    await Santa.loadCustom();
    try { const d = await CustomPics.folder(); if (d) await CustomPics.sync(d); } catch (e) {}
    if (document.body.dataset.screen === 'settings') renderSettings(); };
  $('setBack').onclick = navBack;
  window.addEventListener('langchange', () => { if (document.body.dataset.screen === 'settings') renderSettings(); });

  /* ---- Ảnh của bạn: thêm ảnh từ máy tính hoặc từ URL, lưu vào thư mục assets/custom ---- */
  const cuMsg = (key, p, cls) => { $('cuMsg').textContent = key ? t_(key, p) : ''; $('cuMsg').className = 'cuMsg ' + (cls || ''); };
  async function renderCuFolder() {
    if (!CustomPics.supported) { $('cuFolder').textContent = t_('cuNoFs'); $('cuFolderBtn').classList.add('hidden'); $('cuPick').disabled = $('cuUrlAdd').disabled = true; return; }
    if (CustomPics.cloud) { $('cuFolder').textContent = t_('cuCloud'); $('cuFolderBtn').classList.add('hidden'); return; }
    const d = await CustomPics.folder().catch(() => null);
    $('cuFolder').textContent = d ? t_('cuFolderOn', { name: d.name }) : t_('cuFolderOff');
    $('cuFolderBtn').textContent = t_(d ? 'cuFolderChange' : 'cuFolderPick');
  }
  let cuBusy = false;
  async function cuRun(fn) { // chạy một thao tác và báo lỗi dễ hiểu
    if (cuBusy) return; cuBusy = true; $('cuPick').disabled = $('cuUrlAdd').disabled = true; cuMsg('cuSaving');
    try { await fn(); }
    catch (e) { if (e.name === 'AbortError') cuMsg(''); else cuMsg({ noFolder: 'cuErrFolder', notImage: 'cuErrImage', urlBad: 'cuErrUrl', tooBig: 'cuErrBig', notCloud: 'cuErrDeployed' }[e.message] || 'cuErr', { err: e.message }, 'bad'); }
    cuBusy = false; $('cuPick').disabled = $('cuUrlAdd').disabled = false; renderSettings();
  }
  async function afterAdd(id, n, linked) {
    const ok = await CustomPics.servedOk(id); // máy chủ trang có thấy ảnh không (chọn nhầm thư mục thì không)
    cuMsg(!ok ? 'cuNotServed' : linked ? 'cuLinked' : 'cuSaved', { n, name: CustomPics.folderName() }, ok ? 'ok' : 'bad');
  }
  // Cần quyền ghi thư mục trước. Lần đầu: bấm nút sẽ hỏi chọn thư mục (hộp chọn ảnh mở ở lần bấm sau).
  async function needFolder() {
    if (await CustomPics.folder()) return true;
    const d = await CustomPics.folder({ ask: true }).catch(e => { if (e.name !== 'AbortError') cuMsg('cuErr', { err: e.message }, 'bad'); return null; });
    if (d) { await CustomPics.sync(d).catch(() => {}); renderSettings(); cuMsg('cuFolderReady', { name: d.name }, 'ok'); }
    return false;
  }
  const IMG_FILE = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i.test(f.name);
  function addFiles(list) {
    const files = [...list].filter(IMG_FILE); if (!files.length) return cuMsg('cuErrImage', null, 'bad');
    return cuRun(async () => { const name = files.length === 1 ? $('cuName').value : ''; let id;
      for (const f of files) id = await CustomPics.addFile(f, name);
      $('cuName').value = ''; await afterAdd(id, files.length, false); });
  }
  function addUrl(url) {
    return cuRun(async () => { const r = await CustomPics.addUrl(url, $('cuName').value);
      $('cuUrl').value = ''; $('cuName').value = ''; await afterAdd(r.id, 1, r.linked); });
  }
  $('cuPick').onclick = async () => { cuMsg(''); if (await needFolder()) $('cuFile').click(); };
  $('cuFile').onchange = () => { const f = $('cuFile').files; if (f.length) addFiles(f); $('cuFile').value = ''; };
  $('cuUrlAdd').onclick = async () => { cuMsg(''); const u = $('cuUrl').value.trim(); if (!u) { $('cuUrl').focus(); return cuMsg('cuErrUrl', null, 'bad'); }
    if (await CustomPics.folder({ ask: true }).catch(() => null)) addUrl(u); };
  $('cuUrl').onkeydown = e => { if (e.key === 'Enter') $('cuUrlAdd').click(); };
  $('cuFolderBtn').onclick = async () => { try { const d = await CustomPics.folder({ ask: true, pick: true }); await CustomPics.sync(d); renderSettings(); cuMsg('cuFolderReady', { name: d.name }, 'ok'); }
    catch (e) { if (e.name !== 'AbortError') cuMsg('cuErr', { err: e.message }, 'bad'); } };
  $('poseGrid').addEventListener('click', async e => { const b = e.target.closest('[data-del]'); if (!b) return; e.preventDefault();
    const id = b.dataset.del; if (!(await confirmBox(t_('cuDelTitle'), Santa.name(id)))) return;
    cuRun(async () => { await CustomPics.remove(id); setOff(getOff().filter(x => x !== id)); cuMsg(''); }); });
  // Kéo thả ảnh (hoặc ảnh từ trang web khác) vào khung
  $('poseGrid').addEventListener('dragover', e => { if (curGrp !== 'custom') return; e.preventDefault(); $('poseGrid').classList.add('drop'); });
  $('poseGrid').addEventListener('dragleave', () => $('poseGrid').classList.remove('drop'));
  $('poseGrid').addEventListener('drop', async e => { if (curGrp !== 'custom') return; e.preventDefault(); $('poseGrid').classList.remove('drop');
    if (!(await CustomPics.folder())) return cuMsg('cuErrFolder', null, 'bad');
    const files = e.dataTransfer.files, url = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').split('\n')[0].trim();
    if (files && files.length) addFiles(files); else if (url) addUrl(url); });

  /* ================= Hướng dẫn ================= */
  const HELP_IMG = ['home', 'lobby', 'join', 'draw', 'board', 'reveal', 'result', 'watch', 'online', 'party'];
  const HELP_SHARED = ['party']; // one picture for every language
  let helpI = 0;
  const helpSrc = i => HELP_SHARED.includes(HELP_IMG[i]) ? `img/help/${HELP_IMG[i]}.jpg?v=1` : `img/help/${HELP_IMG[i]}-${I18N.lang}.jpg?v=1`;
  function renderHelp() {
    const steps = t_('helpSteps'), st = steps[helpI];
    $('helpImg').src = helpSrc(helpI);
    $('helpNum').textContent = t_('helpStep', { n: helpI + 1, t: steps.length });
    $('helpH').textContent = st.t; $('helpUl').classList.toggle('long', st.b.length > 4); $('helpUl').innerHTML = st.b.map(x => `<li>${x}</li>`).join('');
    $('helpDots').innerHTML = steps.map((_, i) => `<button class="dot${i === helpI ? ' on' : ''}" data-i="${i}" aria-label="${i + 1}"></button>`).join('');
    $('helpPrev').disabled = helpI === 0; $('helpNext').disabled = helpI === steps.length - 1;
    [helpI - 1, helpI + 1].forEach(i => { if (i >= 0 && i < HELP_IMG.length) new Image().src = helpSrc(i); }); // tải trước ảnh kế bên
  }
  const helpGo = d => { helpI = Math.max(0, Math.min(HELP_IMG.length - 1, helpI + d)); renderHelp(); };
  $('btnHelp').onclick = () => { if (roomHelp()) return; if (!['home', 'settings'].includes(document.body.dataset.screen || 'home')) return; helpI = 0; renderHelp(); navPush('help'); show('help'); };
  $('gHelp').onclick = roomHelp; $('pHelp').onclick = roomHelp; // bảng vẽ: ❓ ở góc trên bên phải (Quan)
  $('helpBack').onclick = navBack; // mở từ Cài đặt thì quay lại Cài đặt
  $('helpPrev').onclick = () => helpGo(-1); $('helpNext').onclick = () => helpGo(1);
  $('helpDots').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { helpI = +b.dataset.i; renderHelp(); } };
  window.addEventListener('keydown', e => { if (document.body.dataset.screen !== 'help') return; if (e.key === 'ArrowRight') helpGo(1); if (e.key === 'ArrowLeft') helpGo(-1); });
  { let sx = null; const card = document.querySelector('.helpCard'); // vuốt trái/phải trên iPad
    card.addEventListener('pointerdown', e => { sx = e.clientX; });
    card.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 60) helpGo(e.clientX < sx ? 1 : -1); sx = null; }); }
  window.addEventListener('langchange', () => { if (document.body.dataset.screen === 'help') renderHelp(); });

  /* ================= Trang quản trị ================= */
  // Mật khẩu chỉ là khoá nhẹ (kiểm tra trong trình duyệt). Đổi mật khẩu: thay bằng SHA-256 của mật khẩu mới
  // (ví dụ: echo -n 'matkhaumoi' | shasum -a 256). Mặc định: dvf2026
  const ADMIN_HASH = window.ADMIN_HASH || '509fedfcaa30417b48e34025ae1d6f007e4cfd063ce805cbee1d80596f20408a'; // js/config.js
  const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const curScreen = () => document.body.dataset.screen || 'home';
  const confirmBox = (title, text) => new Promise(ok => {
    $('cfTitle').textContent = title; $('cfText').textContent = text; $('confirmModal').classList.remove('hidden');
    const done = v => { $('confirmModal').classList.add('hidden'); ok(v); };
    $('cfYes').onclick = () => done(true); $('cfNo').onclick = () => done(false);
  });
  let admRooms = [], admTimer = null; const admSel = new Set();
  // Phòng rác: trống (không ai online), vẫn ở phòng chờ, không 📌 và chưa có ván nào lưu trong album
  const isJunk = r => !isActive(r) && (r.phase === 'lobby' || r.closed) && !r.keep && !Object.keys(r.hist || {}).length;
  const isActive = r => !!((r.host && r.host.online) || (r.teams && ALL_TEAMS.some(t => r.teams[t] && r.teams[t].online)) || Object.values(r.players || {}).some(p => p && p.online));
  // Lưu phòng theo đăng ký: admin bấm 📌 để giữ phòng (và các ván đã lưu của nó) mãi mãi.
  // Phòng không 📌 tự bị xoá KEEP_HOURS giờ sau lần dùng cuối (tạo phòng, máy C mở lại, ván lưu cuối), trừ khi đang có người online.
  // Không có máy chủ chạy định kỳ, nên việc dọn chạy khi mở trang quản trị và khi máy C tạo phòng mới.
  // Phòng tạo trước khi có tính năng này (LEGACY_BEFORE) được tự đánh dấu 📌 để không mất ảnh của các bữa tiệc cũ.
  const KEEP_HOURS = 24, LEGACY_BEFORE = Date.UTC(2026, 11, 15, 2);
  const lastUse = r => Math.max(r.created || 0, r.seen || 0, ...Object.values(r.hist || {}).map(v => v.at || 0));
  const expiresAt = r => lastUse(r) + KEEP_HOURS * 3600e3;
  async function cleanupRooms(rooms) {
    rooms = rooms || await net.listRooms(); const gone = [];
    for (const r of rooms) {
      if (r.keep || isActive(r)) continue;
      if (lastUse(r) < LEGACY_BEFORE) { await net.set(r.code, 'keep', true); r.keep = true; continue; }
      if (net.now() < expiresAt(r)) continue;
      // đọc lại ngay trước khi xoá (admin vừa 📌 ở máy khác, hoặc lần đọc danh sách bị lỗi)
      const [keep, seen] = await Promise.all([net.get(r.code, 'keep'), net.get(r.code, 'seen')]);
      if (keep || net.now() < expiresAt({ ...r, seen })) continue;
      await net.removeRoom(r.code); gone.push(r.code);
    }
    return gone;
  }
  function askAdmin() {
    if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) return openAdmin();
    $('pwIn').value = ''; $('pwErr').textContent = ''; $('pwModal').classList.remove('hidden'); setTimeout(() => $('pwIn').focus(), 50);
  }
  $('btnAdmin').onclick = () => {
    if (curScreen() === 'admin') return;
    // đang chơi thì mở trang quản trị ở tab mới để không làm gián đoạn ván chơi
    if (curScreen() !== 'home') { window.open(location.href.split('?')[0] + '?admin=1', '_blank'); return; }
    askAdmin();
  };
  $('pwOk').onclick = async () => {
    if (await sha($('pwIn').value) === ADMIN_HASH) { sessionStorage.setItem('santa-admin', ADMIN_HASH); $('pwModal').classList.add('hidden'); openAdmin(); }
    else { $('pwErr').textContent = t_('wrongPw'); $('pwIn').select(); }
  };
  $('pwIn').onkeydown = e => { if (e.key === 'Enter') $('pwOk').click(); };
  $('pwCancel').onclick = () => { $('pwModal').classList.add('hidden'); if (params.get('admin')) history.replaceState(null, '', location.pathname); };
  /* ================= Góp ý (beta) ================= */
  // Hộp thoại #fbModal: số sao, có muốn chơi lại không, vài dòng nhận xét -> feedback/<key> (xem trên trang quản trị)
  const fbState = { stars: 0, again: '' };
  function openFb() {
    fbState.stars = 0; fbState.again = ''; $('fbText').value = ''; $('fbMsg').textContent = ''; $('fbMsg').className = 'fbMsg'; $('fbSend').disabled = false;
    document.querySelectorAll('#fbStars button, #fbAgain button').forEach(b => b.classList.remove('on'));
    $('fbModal').classList.remove('hidden');
  }
  $('btnFeedback').onclick = openFb;
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.fbOpen')) openFb(); });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.roomOther')) openRoomSw(); });
  document.querySelectorAll('#fbStars button').forEach(b => b.onclick = () => { fbState.stars = +b.dataset.v;
    document.querySelectorAll('#fbStars button').forEach(x => x.classList.toggle('on', +x.dataset.v <= fbState.stars)); });
  document.querySelectorAll('#fbAgain button').forEach(b => b.onclick = () => { fbState.again = b.dataset.v;
    document.querySelectorAll('#fbAgain button').forEach(x => x.classList.toggle('on', x === b)); });
  $('fbClose').onclick = () => $('fbModal').classList.add('hidden');
  $('fbSend').onclick = async () => {
    const text = $('fbText').value.trim().slice(0, 1500), msg = $('fbMsg');
    if (!fbState.stars && !fbState.again && !text) { msg.className = 'fbMsg bad'; msg.textContent = t_('fbEmpty'); return; }
    const q = new URLSearchParams(location.search), room = (q.get('host') || q.get('room') || q.get('join') || q.get('watch') || q.get('album') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const v = { t: Date.now(), lang: I18N.lang, scr: curScreen(), ...(fbState.stars ? { stars: fbState.stars } : {}), ...(fbState.again ? { again: fbState.again } : {}),
      ...(text ? { text } : {}), ...(room ? { room } : {}), ...(REF ? { ref: REF } : {}), mob: isMobile() };
    $('fbSend').disabled = true;
    try { await net.addFeedback(v); msg.className = 'fbMsg ok'; msg.textContent = t_('fbThanks'); setTimeout(() => $('fbModal').classList.add('hidden'), 1600); }
    catch (e) { $('fbSend').disabled = false; msg.className = 'fbMsg bad'; msg.textContent = t_('fbErr') + ' (' + e.message + ')'; }
  };
  async function admFbLoad() {
    let list; try { list = await net.listFeedback(); } catch (e) { $('admFeedback').textContent = t_('fbErr') + ' (' + e.message + ')'; return; }
    list.sort((a, b) => (b.t || 0) - (a.t || 0));
    const loc = { vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' }[I18N.lang] || undefined, again = { yes: '👍', maybe: '🤔', no: '👎' };
    const rated = list.filter(f => f.stars), avg = rated.length ? (rated.reduce((n, f) => n + f.stars, 0) / rated.length).toFixed(1) : '–';
    const yes = list.filter(f => f.again).length ? Math.round(100 * list.filter(f => f.again === 'yes').length / list.filter(f => f.again).length) + '%' : '–';
    $('admFeedback').innerHTML = `<p class="admFbSum">${esc(t_('fbSummary', { n: list.length, avg, yes }))}</p>` + (list.length ? list.map(f => `<div class="admFbItem"><div class="admFbHead">${f.stars ? '★'.repeat(f.stars) + '☆'.repeat(5 - f.stars) : ''} ${again[f.again] || ''} <span class="admFbMeta">${esc(new Date(f.t || 0).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }))} · ${esc(f.lang || '')} · ${esc(f.scr || '')}${f.room ? ' · 🔑 ' + esc(f.room) : ''}${f.ref ? ' · ref=' + esc(f.ref) : ''}${f.mob ? ' · 📱' : ''}</span><button class="jumpBtn admFbDel" data-k="${esc(f.k)}" title="${esc(t_('fbDel'))}">🗑</button></div>${f.text ? `<div class="admFbText">${esc(f.text)}</div>` : ''}</div>`).join('') : '');
    document.querySelectorAll('.admFbDel').forEach(b => b.onclick = async () => { if (!confirm(t_('fbDel') + '?')) return; await net.removeFeedback(b.dataset.k).catch(() => {}); admFbLoad(); });
  }

  async function openAdmin() {
    const st = history.state && history.state.scr;
    (st === 'admin' || (!st && new URLSearchParams(location.search).get('admin')) ? navSet : navPush)('admin', '?admin=1'); show('admin');
    await admLoad(); clearInterval(admTimer);
    // không tải lại khi đang gõ ghi chú (để không mất chữ đang gõ)
    admTimer = setInterval(() => { if (curScreen() === 'admin' && !(document.activeElement && document.activeElement.classList.contains('admNote'))) admLoad(); }, 10000);
  }
  async function admLoad() {
    try { admRooms = await net.listRooms(); $('admErr').textContent = ''; }
    catch (e) { $('admErr').textContent = t_('admLoadErr') + ' (' + e.message + ')'; return; }
    try { const gone = await cleanupRooms(admRooms);
      if (gone.length) { admRooms = admRooms.filter(r => !gone.includes(r.code)); $('admCleaned').textContent = t_('admCleaned', { n: gone.length, rooms: gone.join(', ') }); } }
    catch (e) { $('admErr').textContent = t_('admDelErr') + ' (' + e.message + ')'; }
    admRooms.sort((a, b) => (isActive(b) - isActive(a)) || ((b.created || 0) - (a.created || 0)));
    admRender(); admFbLoad();
    // Nguồn người tổ chức (?ref= khi tạo phòng)
    const refs = {}; admRooms.forEach(r => { if (r.ref) refs[r.ref] = (refs[r.ref] || 0) + 1; });
    $('admRefs').textContent = Object.keys(refs).length ? t_('admRefs') + ' ' + Object.entries(refs).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ') : '';
  }
  function admRender() {
    const loc = { vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' }[I18N.lang] || undefined;
    const fmtD = ms => ms ? new Date(ms).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' }) : '–';
    for (const c of [...admSel]) if (!admRooms.some(r => r.code === c)) admSel.delete(c);
    $('admSummary').textContent = t_('admSummary', { n: admRooms.length, a: admRooms.filter(isActive).length }) + ' · ' + t_('admKeepInfo', { h: KEEP_HOURS });
    const dot = (x, lbl) => `<span class="dot${x ? ' on' : ''}">${lbl}</span>`;
    $('admTable').tBodies[0].innerHTML = admRooms.length ? admRooms.map(r => {
      const on = isActive(r), tm = r.teams || {}, code = esc(r.code), RT = teamsOf(r);
      const hv = Object.values(r.hist || {}), nH = hv.length, lastH = Math.max(0, ...hv.map(v => v.at || 0));
      const ph = r.closed ? t_('ph_closed') : r.phase ? t_('ph_' + r.phase) + (r.round && r.totalRounds && r.phase !== 'lobby' ? ` (${r.round}/${r.totalRounds})` : '') : '–';
      return `<tr class="${on ? 'active' : ''}"><td><input type="checkbox" class="admChk" data-code="${code}"${admSel.has(r.code) ? ' checked' : ''}></td>
        <td class="code">${code}</td><td><span class="badge ${on ? 'on' : 'off'}">${t_(on ? 'admActive' : 'admIdle')}</span></td>
        <td class="who">${dot(r.host && r.host.online, '🖥️')}${RT.map(t => dot(tm[t] && tm[t].online, t)).join('')}</td>
        <td>${esc(ph)}</td><td>${fmtD(r.created)}</td>
        <td class="jump"><a class="jumpBtn" target="_blank" href="?host=${code}" title="${esc(t_('admOpenHost'))}">🖥️ C</a>${RT.map(t => `<a class="jumpBtn t${t}" target="_blank" href="?room=${code}&team=${t}&auto=1">✏️ ${t}</a>`).join('')}<a class="jumpBtn" target="_blank" href="?watch=${code}">👀</a></td>
        <td class="albCol">${nH ? `<button class="jumpBtn albToggle${admOpen.has(r.code) ? ' open' : ''}" data-code="${code}" title="${esc(t_('admAlbumTip', { n: nH, date: fmtD(lastH) }))}">📸 ${nH} ${admOpen.has(r.code) ? '▴' : '▾'}</button>` : '–'}</td>
        <td class="keepCol">${keepCell(r, on)}</td>
        <td><button class="danger small admDel" data-code="${code}">🗑️ ${t_('delete')}</button></td></tr>` + (nH && admOpen.has(r.code) ? histRows(r) : '');
    }).join('') : `<tr><td colspan="10" class="empty">${t_('admEmpty')}</td></tr>`;
    $('admAll').checked = admRooms.length > 0 && admSel.size === admRooms.length;
    const nJ = admRooms.filter(isJunk).length;
    $('admJunk').disabled = !nJ; $('admJunk').textContent = t_('selectJunk', { n: nJ }); $('admJunk').title = t_('selectJunkTip');
    $('admDelSel').disabled = !admSel.size; $('admDelSel').textContent = t_('deleteSelected', { n: admSel.size });
  }
  // Ô 📌: phòng đã lưu, hoặc còn bao lâu nữa thì tự xoá
  function keepCell(r, on) {
    const code = esc(r.code);
    if (r.keep) return `<button class="keepBtn on" data-code="${code}" title="${esc(t_('keepOffTip', { h: KEEP_HOURS }))}">📌 ${esc(t_('kept'))}</button>`;
    const h = Math.max(0, Math.ceil((expiresAt(r) - net.now()) / 3600e3));
    return `<button class="keepBtn" data-code="${code}" title="${esc(t_('keepTip', { h: KEEP_HOURS }))}">📌 ${esc(t_('keepBtn'))}</button>`
      + `<div class="keepLeft">${esc(on ? t_('keepActive') : t_('keepLeft', { h }))}</div>`;
  }
  async function toggleKeep(btn) {
    const code = btn.dataset.code, r = admRooms.find(x => x.code === code); if (!r) return;
    const v = !r.keep; btn.disabled = true;
    try { await net.set(code, 'keep', v || null); r.keep = v || null;
      if (!v) { r.seen = net.now(); await net.set(code, 'seen', r.seen); } } // bỏ lưu: còn nguyên KEEP_HOURS giờ trước khi bị xoá
    catch (e) { $('admErr').textContent = t_('noteErr') + ' (' + e.message + ')'; }
    admRender();
  }
  async function admDelete(codes) {
    if (!codes.length) return;
    const act = codes.filter(c => isActive(admRooms.find(r => r.code === c) || {})).length;
    const ok = await confirmBox(t_('admDelTitle', { n: codes.length }), t_('admDelText', { rooms: codes.join(', ') }) + (act ? ' ' + t_('admDelActive', { n: act }) : ''));
    if (!ok) return;
    try { await Promise.all(codes.map(c => net.removeRoom(c))); codes.forEach(c => admSel.delete(c)); }
    catch (e) { $('admErr').textContent = t_('admDelErr') + ' (' + e.message + ')'; }
    admLoad();
  }
  // Các ván đã lưu của một phòng (mở bằng nút 📸): ngày, kết quả, ghi chú của người quản trị, link album
  function histRows(r) {
    const code = esc(r.code), fmtD = ms => fmtWhen(ms);
    const list = Object.entries(r.hist || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.at || 0) - (a.at || 0));
    return `<tr class="histRow"><td></td><td colspan="9"><div class="histList">${list.map(v => {
      const T = ALL_TEAMS.slice(0, v.teamCount || 2), sc = v.scores || {}, ch = !!v.play;
      return `<div class="histItem"><span class="hDate">${esc(fmtD(v.at))}</span>
        <span class="hInfo">${ch ? esc(t_(v.play === 'activity' ? 'albumOptAct' : 'albumOptChain', { date: '', n: v.players || 0 }).replace(/^\s*·\s*/, '')) : `${esc(t_('albumOpt', { date: '', n: v.rounds || 0 }).replace(/^\s*·\s*/, ''))} · ${esc(T.map(t => `${teamName(v.teams, t)} ${sc[t] || 0}⭐`).join(' · '))}`}</span>
        <input class="admNote" maxlength="300" data-code="${code}" data-id="${esc(v.id)}" value="${esc(v.note || '')}" placeholder="${esc(t_('notePh'))}">
        <span class="hBtns"><a class="jumpBtn" target="_blank" href="?album=${code}&s=${esc(v.id)}">📸 ${esc(t_('admView'))}</a>${ch ? '' : `<button class="jumpBtn admDl" data-kind="pdf" data-code="${code}" data-id="${esc(v.id)}">📄 PDF</button>`}<button class="jumpBtn admDl" data-kind="zip" data-code="${code}" data-id="${esc(v.id)}">📦 ${esc(t_('images'))}</button></span></div>`; }).join('')}</div></td></tr>`;
  }
  const admOpen = new Set();
  async function saveNote(inp) {
    const { code, id } = inp.dataset, v = inp.value.trim().slice(0, 300), r = admRooms.find(x => x.code === code);
    inp.classList.remove('saved', 'fail');
    try { await net.set(code, `historyIdx/${id}/note`, v || null);
      if (r && r.hist && r.hist[id]) r.hist[id].note = v || undefined;
      for (const k of [...built.keys()]) if (k.startsWith(`${code}/${id}/`)) built.delete(k);
      inp.classList.add('saved'); setTimeout(() => inp.classList.remove('saved'), 1500); }
    catch (e) { inp.classList.add('fail'); $('admErr').textContent = t_('noteErr') + ' (' + e.message + ')'; }
  }
  $('admTable').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('admNote')) e.target.blur(); });
  $('admTable').onchange = e => { const n = e.target.closest('.admNote'); if (n) return saveNote(n); const c = e.target.closest('.admChk'); if (!c) return; c.checked ? admSel.add(c.dataset.code) : admSel.delete(c.dataset.code); admRender(); };
  $('admAll').onchange = e => { admSel.clear(); if (e.target.checked) admRooms.forEach(r => admSel.add(r.code)); admRender(); };
  $('admTable').onclick = e => {
    const hl = e.target.closest('a.jumpBtn[href^="?host="]'); // 🖥️ C: quản trị viên không cần PIN (FEAT-06): ghi PIN của phòng vào máy này rồi mới mở tab mới
    if (hl) { e.preventDefault(); const href = hl.getAttribute('href'), code = href.slice(6), w = window.open('', '_blank');
      net.get(code, 'pin').then(h => { if (typeof h === 'string' && h) savePin(code, h); }, () => {}).then(() => { if (w) w.location.href = href; else location.href = href; }); return; }
    const b = e.target.closest('.admDel'); if (b) return admDelete([b.dataset.code]);
    const k = e.target.closest('.keepBtn'); if (k) return toggleKeep(k);
    const d = e.target.closest('.admDl');
    if (d) { const { code, id, kind } = d.dataset, r = admRooms.find(x => x.code === code), note = r && r.hist && r.hist[id] && r.hist[id].note;
      buildAndSave(d, `${code}/${id}/${kind}/${I18N.lang}`, async () => { const h = await net.get(code, `history/${id}`); if (!h) throw new Error('404');
        Santa.learn(h.custom); return (kind === 'pdf' ? buildPdf : buildZip)(code, h, note); })
        .catch(err => { $('admErr').textContent = t_('albumErr') + ' (' + err.message + ')'; });
      return; }
    const g = e.target.closest('.albToggle'); if (g) { const c = g.dataset.code; admOpen.has(c) ? admOpen.delete(c) : admOpen.add(c); admRender(); } };
  $('admJunk').onclick = () => { admSel.clear(); admRooms.filter(isJunk).forEach(r => admSel.add(r.code)); admRender(); };
  $('admDelSel').onclick = () => admDelete([...admSel]);
  $('admRefresh').onclick = admLoad;
  $('admBack').onclick = navBack;
  window.addEventListener('langchange', () => { if (curScreen() === 'admin') admRender(); });

  /* ================= Album: xem lại ván đã chơi và tải tranh ================= */
  // Khi ván sang màn chung cuộc, máy C chép tranh + kết quả vào rooms/<mã>/history/<id> (dữ liệu đầy đủ)
  // và rooms/<mã>/historyIdx/<id> (tóm tắt nhỏ để liệt kê). Mỗi phòng giữ vài ván gần nhất.
  // "Chơi lại" xoá drawings của ván đang chơi nhưng không đụng tới history.
  // Firebase / Emulator: giữ mọi ván (mỗi ván ~0,5–1 MB, gói miễn phí có 1 GB). Chế độ thử: localStorage chỉ có ~5 MB nên giữ 2 ván
  const HIST_KEEP = () => net.mode === 'local' ? 2 : Infinity;
  const albumUrl = (room, id) => Net.shareUrl(`album=${room}` + (id ? `&s=${id}` : ''));
  const asList = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.entries(v).reduce((a, [k, x]) => (a[k] = x, a), []) : [];
  async function archiveGame(room, game, teams) {
    const T = teamsOf(game), rounds = game.round || 0;
    const drawings = asList(await net.get(room, 'drawings'));
    const results = asList(game.results), id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const tm = Object.fromEntries(T.map(t => { const x = teams[t] || {}; return [t, { name: x.name || null, nameIdx: x.nameIdx ?? null }]; }));
    const rs = {};
    for (let r = 1; r <= rounds; r++) rs['r' + r] = { pose: game.order[(r - 1) % game.order.length], res: results[r] || null, img: drawings[r] || null };
    const at = net.now();
    await net.set(room, `history/${id}`, { at, teamCount: T.length, rounds, teams: tm, scores: game.scores || {}, custom: game.custom || null, r: rs });
    await net.set(room, `historyIdx/${id}`, { at, teamCount: T.length, rounds, scores: game.scores || {}, teams: tm });
    await pruneHist(room);
    return id;
  }
  async function pruneHist(room) {
    if (HIST_KEEP() !== Infinity) try { // bỏ bớt ván cũ (chỉ chế độ thử)
      const idx = (await net.get(room, 'historyIdx')) || {};
      const old = Object.keys(idx).sort((a, b) => (idx[b].at || 0) - (idx[a].at || 0)).slice(HIST_KEEP());
      for (const k of old) { await net.set(room, `history/${k}`, null); await net.set(room, `historyIdx/${k}`, null); }
    } catch (e) {}
  }
  // Tam sao thất bản: lưu mọi câu chuyện (tranh + chữ + giọng nói) vào album
  async function archiveChain(room, game) {
    const chain = (await net.get(room, 'chain')) || {}, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at = net.now(), N = chainN(game);
    await net.set(room, `history/${id}`, { at, play: 'chain', ring: game.ring, names: game.names, avs: game.avs || null, steps: game.steps || N, chain });
    await net.set(room, `historyIdx/${id}`, { at, play: 'chain', players: N, rounds: 0 });
    await pruneHist(room);
    return id;
  }
  // Màn kết thúc Activity trên máy C: người thắng (hoặc chưa ai ghi điểm), có kết thúc sớm không, bảng xếp hạng
  /* ---- Activity: bàn cờ 3D + tranh / đáp án / các lượt đoán (#hostAct). Dùng chung cho máy C, khán giả và máy người chơi
     (Quan: bàn cờ hiện trên mọi máy). beep: tiếng tách khi quân đi (máy người chơi: im lặng) ---- */
  let actViewOne = null;
  // FEAT-10: lượt xong -> tự sang lượt sau ACT_NEXT_MS; số giây còn lại tính từ turn.doneAt theo giờ máy chủ (net.now()), mọi máy thấy như nhau
  const ACT_NEXT_MS = 15000;
  const actNextLeft = t => Math.max(0, Math.ceil(((t.doneAt || net.now()) + ACT_NEXT_MS - net.now()) / 1000));
  function actView(beep) {
    if (actViewOne) return actViewOne;
    let vg = {}; // ván đang hiện: bước đi của quân tự vẽ lại bàn cờ theo ván này
  // Bản đồ: mỗi người một quân (avatar to, màu riêng)
  // Quân đi từng ô một (Quan): máy C và khán giả giữ vị trí đang hiện (actDisp), mỗi 0,45 s tiến 1 ô tới g.pos
  let actDisp = null, actDispId = null, actStepTm = null, actHopIds = new Set();
  function actDispPos(g) {
    const pos = g.pos || {}, gid = g.gameId || '';
    // lần đầu mở trang hoặc ván mới: hiện ngay vị trí thật, không chạy
    // sau bước cuối: bỏ dấu "nhảy" để quân đã tới ô nhảy mừng (.moved)
    if (!actDisp || actDispId !== gid) { actDisp = { ...pos }; actDispId = gid; actHopIds = new Set(); clearTimeout(actStepTm); actStepTm = null; }
    // bỏ qua bị phạt (Quan): quân cũng lùi từng ô
    for (const id of g.ring || []) if (actDisp[id] == null) actDisp[id] = pos[id] || 0;
    if (!actStepTm && (actHopIds.size || (g.ring || []).some(id => actDisp[id] !== (pos[id] || 0)))) actStepTm = setTimeout(() => {
      actStepTm = null; const p = vg.pos || {}; actHopIds = new Set();
      for (const id of vg.ring || []) { const d = Math.sign((p[id] || 0) - actDisp[id]); if (d) { actDisp[id] += d; actHopIds.add(id); } }
      if (actHopIds.size) beep(600 + 40 * Math.max(...[...actHopIds].map(id => actDisp[id])), 0.06);
      actMap(vg);
    }, actHopIds.size ? 450 : 700);
    return actDisp;
  }
  // Bản đồ đường tới lâu đài (Quan, góp ý 20.12: bàn cờ 3D khó nhìn ai dẫn đầu, avatar nhỏ, màu khó phân biệt):
  // cánh đồng tuyết nhìn từ trên xuống, con đường uốn lượn từ 🚩 (dưới trái) lên lâu đài (trên giữa), mỗi điểm một viên đá.
  // Quân = avatar to trong vòng màu + tên; người dẫn đầu có 👑 và phát sáng; bên dưới là bảng xếp hạng có huy chương.
  // Bản đồ chỉ dựng lại khi đổi ván / số ô / người chơi; mỗi lần render chỉ dời quân (giữ được animation).
  const RM = { W: 600, H: 660, key: '', pts: [], home: [300, 186], reduce: matchMedia('(prefers-reduced-motion: reduce)'), at: {} };
  // đường đi: các đoạn Bézier bậc 3 (toạ độ trong viewBox 600 x 660)
  const RM_ROAD = [[[70, 612], [220, 582], [370, 642], [520, 612]], [[520, 612], [604, 612], [604, 487], [520, 487]], [[520, 487], [370, 457], [220, 517], [80, 487]],
    [[80, 487], [-4, 487], [-4, 362], [80, 362]], [[80, 362], [220, 332], [370, 392], [520, 362]], [[520, 362], [604, 362], [604, 237], [520, 237]], [[520, 237], [420, 227], [300, 262], [300, 182]]];
  const RM_D = 'M70 612' + RM_ROAD.map(s => ' C' + s.slice(1).map(p => p.join(' ')).join(' ')).join('');
  // n+1 điểm cách đều nhau theo chiều dài đường
  function rmPoints(n) {
    const smp = []; let len = 0, last = null;
    for (const [a, b, c, d] of RM_ROAD) for (let i = last ? 1 : 0; i <= 60; i++) {
      const t = i / 60, u = 1 - t, f = (k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k], p = [f(0), f(1)];
      if (last) len += Math.hypot(p[0] - last[0], p[1] - last[1]); smp.push([p[0], p[1], len]); last = p;
    }
    const out = []; let j = 0;
    for (let i = 0; i <= n; i++) {
      const s = len * i / n; while (j < smp.length - 2 && smp[j + 1][2] < s) j++;
      const p = smp[j], q = smp[j + 1], k = q[2] > p[2] ? (s - p[2]) / (q[2] - p[2]) : 0;
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
    return { out, step: len / n };
  }
  const rmTree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="6" width="8" height="12" fill="#8a5a2b"/><path d="M0-42 L20-10 L-20-10Z M0-26 L26 10 L-26 10Z" fill="#2f8f5b"/><path d="M0-42 L8-29 L3-31 L0-27 L-3-31 L-8-29Z M-12-8 L-6-14 L0-9 L6-14 L12-8 L6-6 L0-8 L-6-6Z" fill="#fff"/></g>`;
  function rmCastle() {
    const st = '#ece8f7', ln = '#8f86b3', roof = '#e5484d';
    const tower = (x, w, top) => `<rect x="${x}" y="${top}" width="${w}" height="${182 - top}" fill="${st}" stroke="${ln}" stroke-width="3"/><path d="M${x - 6} ${top} L${x + w / 2} ${top - 46} L${x + w + 6} ${top}Z" fill="${roof}" stroke="#a82f33" stroke-width="3"/>`
      + `<path d="M${x + w / 2} ${top - 46} L${x + w / 2 - 9} ${top - 32} L${x + w / 2 + 9} ${top - 32}Z" fill="#fff"/><line x1="${x + w / 2}" y1="${top - 46}" x2="${x + w / 2}" y2="${top - 66}" stroke="#555" stroke-width="2.5"/><path d="M${x + w / 2} ${top - 66} l18 5 l-18 5Z" fill="#ffc83d"/>`
      + `<rect x="${x + w / 2 - 6}" y="${top + 16}" width="12" height="18" rx="6" fill="#4b3f72"/>`;
    const cren = (x1, x2, y) => { let h = ''; for (let x = x1; x < x2 - 8; x += 18) h += `<rect x="${x}" y="${y - 10}" width="11" height="11" fill="${st}" stroke="${ln}" stroke-width="2.5"/>`; return h; };
    return `<g class="rmCastle"><ellipse cx="300" cy="184" rx="170" ry="16" fill="rgba(60,60,120,.18)"/>`
      + `<rect x="205" y="104" width="190" height="78" fill="${st}" stroke="${ln}" stroke-width="3"/>${cren(205, 395, 104)}`
      + tower(258, 84, 62) + tower(168, 50, 92) + tower(382, 50, 92)
      + `<path d="M272 182 L272 146 Q300 118 328 146 L328 182Z" fill="#6b4a2b" stroke="#4a3018" stroke-width="3"/><path d="M300 126 L300 182 M272 160 L328 160" stroke="#4a3018" stroke-width="2"/>`
      + `<text x="300" y="104" text-anchor="middle" font-size="26">⭐</text></g>`;
  }
  function rmBuild(g) {
    const goal = g.goal || 15, ring = g.ring || [], { out, step } = rmPoints(goal);
    RM.pts = out; RM.at = {};
    const r = Math.max(9, Math.min(22, step * .36)), num = step >= 34;
    let h = `<svg class="rmSvg" viewBox="0 0 ${RM.W} ${RM.H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">`
      + `<defs><linearGradient id="rmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf4ff"/><stop offset="1" stop-color="#d4ecf7"/></linearGradient></defs>`
      + `<rect width="${RM.W}" height="${RM.H}" rx="22" fill="url(#rmSky)"/>`
      + `<ellipse cx="90" cy="210" rx="120" ry="60" fill="#cfe8d8"/><ellipse cx="540" cy="190" rx="110" ry="55" fill="#cfe8d8"/><ellipse cx="300" cy="660" rx="300" ry="40" fill="#cfe8d8"/>`
      + `<ellipse cx="300" cy="425" rx="70" ry="22" fill="#bfe1fb" stroke="#9bcbef" stroke-width="3"/>`
      + [[150, 552, .8], [440, 550, .9], [520, 556, .6], [180, 428, .7], [430, 425, .8], [130, 300, .8], [250, 298, .6], [460, 296, .9], [60, 250, .8], [120, 214, .6], [470, 210, .7], [560, 250, .7], [40, 150, .9], [120, 120, .7], [480, 120, .7], [560, 140, .9], [70, 60, .7], [530, 50, .8]].map(([x, y, s]) => rmTree(x, y, s)).join('')
      + `<text x="350" y="300" font-size="30" text-anchor="middle">⛄</text><text x="320" y="560" font-size="24" text-anchor="middle">🎁</text>`
      + rmCastle()
      + `<path d="${RM_D}" fill="none" stroke="#9a6634" stroke-width="52" stroke-linecap="round"/><path d="${RM_D}" fill="none" stroke="#e7b77f" stroke-width="42" stroke-linecap="round"/>`
      + `<path d="${RM_D}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-dasharray="10 12"/>`;
    out.forEach(([x, y], i) => {
      const cls = i === 0 ? 'start' : i === goal ? 'goal' : i % 5 === 0 ? 'five' : '';
      h += `<circle id="rmh${i}" class="rmHalo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 1.9).toFixed(1)}"/>`;
      if (i === goal) return;
      h += `<circle class="rmStone ${cls}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(i ? r : r * 1.25).toFixed(1)}"/>`;
      const lbl = i === 0 ? '🚩' : num || i % 5 === 0 ? String(i) : '';
      if (lbl) h += `<text class="rmNum" x="${x.toFixed(1)}" y="${(y + r * .38).toFixed(1)}" font-size="${(r * (i ? 1.05 : 1.3)).toFixed(1)}" text-anchor="middle">${lbl}</text>`;
    });
    h += '</svg>';
    const pw = Math.max(7.5, Math.min(11.5, step / RM.W * 100 * .85));
    h += ring.map((id, k) => `<div class="rmPawn" id="rmP${k}" style="--pc:${chColor(g, id)}"><div class="rmBody"><div class="rmCrown">👑</div><div class="rmAv">${esc(chAv(g, id))}</div><div class="rmName">${esc(chName(g, id))}</div><div class="rmTip"></div></div></div>`).join('');
    $('actTrack').innerHTML = h;
    $('actTrack').style.setProperty('--pw', pw.toFixed(2) + 'cqw'); RM.pu = pw * RM.W / 100;
  }
  function rmConfetti() {
    if (RM.reduce.matches) return;
    const box = $('actTrack');
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('div'); c.className = 'rmConf'; c.style.background = ['#ffc83d', '#ff4d6d', '#22c55e', '#2f80ff', '#8b5cf6', '#fff'][i % 6]; box.appendChild(c);
      const a = Math.random() * Math.PI * 2, r = 80 + Math.random() * 160;
      c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 140}px) rotate(${720 * Math.random()}deg)`, opacity: 0 }],
        { duration: 1500 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
    }
  }
  function actMap(g) {
    const ring = g.ring || [], goal = g.goal || 15, key = [g.gameId || '', goal, ring.join(','), ring.map(id => chAv(g, id) + chName(g, id)).join('')].join('|');
    if (RM.key !== key) { RM.key = key; rmBuild(g); }
    const pos = actDispPos(g), real = g.pos || {}, final = g.phase === 'final', champ = g.champ || [];
    const best = Math.max(0, ...ring.map(id => pos[id] || 0));
    // nhiều quân chung một viên đá: xếp hàng ngang lệch nhau; quán quân lúc kết thúc vào trong lâu đài
    const cellOf = id => final && champ.includes(id) && (pos[id] || 0) >= goal ? 'home' : Math.min(goal, pos[id] || 0);
    const groups = {}; ring.forEach(id => (groups[cellOf(id)] = groups[cellOf(id)] || []).push(id));
    ring.forEach((id, k) => {
      const el = $('rmP' + k); if (!el) return;
      const cell = cellOf(id), grp = groups[cell], j = grp.indexOf(id), m = grp.length;
      let [x, y] = cell === 'home' ? RM.home : RM.pts[cell];
      if (m > 1) { const sp = Math.min(RM.pu * (cell === 'home' ? 1.05 : .72), 300 / m); x += (j - (m - 1) / 2) * sp; y += (j % 2 ? -RM.pu * .22 : 0); }
      x = Math.max(RM.pu * .6, Math.min(RM.W - RM.pu * .6, x));
      const prev = RM.at[id], walk = (pos[id] || 0) < (real[id] || 0) || actHopIds.has(id), lead = best > 0 && (pos[id] || 0) === best;
      const hop = prev && prev.cell !== cell && !RM.reduce.matches && (actHopIds.has(id) || cell === 'home');
      el.style.transition = prev ? '' : 'none';
      el.style.left = (x / RM.W * 100).toFixed(2) + '%'; el.style.top = (y / RM.H * 100).toFixed(2) + '%';
      el.style.zIndex = Math.round(y) + (lead ? 700 : 0) + (walk ? 1400 : 0);
      if (hop) {
        el.querySelector('.rmBody').animate([{ transform: 'translateY(0) scale(1.05,.9)' }, { transform: `translateY(${cell === 'home' ? -90 : -40}%) scale(.95,1.08)`, offset: .5 }, { transform: 'translateY(0) scale(1.1,.88)', offset: .9 }, { transform: 'translateY(0)' }], { duration: cell === 'home' ? 700 : 430, easing: 'ease-in-out' });
        const c = $('rmh' + (cell === 'home' ? goal : cell)); if (c) c.animate([{ opacity: .95 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' });
        if (cell === goal || cell === 'home') setTimeout(rmConfetti, cell === 'home' ? 600 : 350);
        if (cell === goal) setTimeout(() => { beep(900, 0.2); setTimeout(() => beep(1200, 0.25), 150); }, 380);
      }
      RM.at[id] = { cell };
      el.classList.toggle('walk', walk); el.classList.toggle('lead', lead); el.classList.toggle('blk', isBlk(id));
      el.title = chName(g, id) + hostTagT(g, id) + ' · ' + (pos[id] || 0) + '/' + goal;
    });
    // bảng xếp hạng: cao nhất trước, bằng điểm thì cùng hạng; huy chương chỉ khi đã có điểm
    const order = [...ring].sort((a, b) => (pos[b] || 0) - (pos[a] || 0) || ring.indexOf(a) - ring.indexOf(b));
    const lg = order.map(id => {
      const p = pos[id] || 0, rk = 1 + ring.filter(o => (pos[o] || 0) > p).length, won = p >= goal;
      const md = p > 0 && rk <= 3 ? ['🥇', '🥈', '🥉'][rk - 1] : rk;
      return `<span class="rmRow${p > 0 && rk === 1 ? ' top' : ''}${walk(id) ? ' on' : ''}${isBlk(id) ? ' blk' : ''}" style="--pc:${chColor(g, id)};--p:${Math.min(100, p / goal * 100).toFixed(0)}%"><b class="rmRk">${md}</b>`
        + `<i>${esc(chAv(g, id))}</i><span class="rmRN"><b>${esc(chName(g, id))}${hostTagH(g, id)}${isBlk(id) ? ` <span class="blkTag" title="${esc(t_('plStBlocked'))}">🚫</span>` : ''}</b><em>${won ? '🏰 ' : ''}${p}/${goal}</em></span><u></u></span>`;
    }).join('');
    function walk(id) { return (pos[id] || 0) < (real[id] || 0) || actHopIds.has(id); }
    if ($('actLegend').dataset.h !== lg) { $('actLegend').dataset.h = lg; $('actLegend').innerHTML = lg; }
  }
    let vArgs = [];
    // FEAT-10: "Lượt tiếp theo sau 10 giây" cho mọi máy (người chơi, khán giả, máy C), tính từ turn.doneAt (giờ máy chủ)
    function nextTick() {
      const el = $('actMsg').querySelector('.actNextIn'); if (!el) return;
      const t = vg.turn || {}, s = vg.phase === 'act' && t.state === 'done' && !t.go ? actNextLeft(t) : null;
      const txt = s == null ? '' : t_(vg.champ ? 'actChampIn' : 'actNextIn', { n: s });
      if (el.textContent !== txt) el.textContent = txt; el.classList.toggle('hidden', !txt); el.classList.toggle('soon', s != null && s <= 3);
    }
    setInterval(nextTick, 250);
    function render(g, guesses, stream, o = {}) {
      vg = g; vArgs = [guesses, stream, o];
      const t = g.turn || {}, final = g.phase === 'final', dn = chName(g, t.drawer) + hostTagT(g, t.drawer), voice = t.mode === 'voice' && t.state === 'draw';
      actMap(g);
      $('actWho').innerHTML = final ? esc(t_('actFinalTitle')) : `<span class="stAv" style="background:${chColor(g, t.drawer)}">${esc(chAv(g, t.drawer))}</span> ${esc(t_(t.mode === 'voice' ? 'actDescribing' : 'actDrawing', { name: dn }))}`;
      $('actPts').textContent = !final && t.pts ? t_('actPtsL', { n: t.pts }) : '';
      if (t.state !== 'draw' || final) $('actTimer').textContent = '';
      const hh = !final && t.state === 'draw' ? actHintHtml(t) : '';
      if ($('actHint').dataset.h !== hh) { $('actHint').dataset.h = hh; $('actHint').innerHTML = hh; $('actHint').classList.toggle('hidden', !hh); }
      // 🙋 có người giành quyền trả lời: tên to ở giữa, chủ phòng chấm ✅ / ❌ (người chơi, khán giả chỉ xem)
      const bz = !final && t.state === 'draw' && t.buzz ? `<div class="bzWho"><span class="stAv" style="background:${chColor(g, t.buzz.by)}">${esc(chAv(g, t.buzz.by))}</span> ${esc(t_('bzAnswering', { name: chName(g, t.buzz.by) + hostTagT(g, t.buzz.by) }))}</div>`
        + `<div class="bzBtns hostOnly"><button type="button" class="big green" data-bz="ok">${esc(t_('bzOk'))}</button><button type="button" class="big bzNo" data-bz="no">${esc(t_('bzNo'))}</button></div>` : '';
      if ($('actBuzz').dataset.h !== bz) { $('actBuzz').dataset.h = bz; $('actBuzz').innerHTML = bz; $('actBuzz').classList.toggle('hidden', !bz); }
      const img = final || voice ? null : t.state === 'done' ? null : stream && stream.n === t.n ? stream.img : null;
      const sImg = imgSrc(img); $('actImg').classList.toggle('hidden', !sImg); if (sImg && $('actImg').getAttribute('src') !== sImg) $('actImg').src = sImg;
      const win = t.winner ? chName(g, t.winner) + hostTagT(g, t.winner) : '', fresh = !final && actFresh(t);
      const msg = final ? actFinalHtml(g)
        : t.state === 'card' ? cardScene('wait', t, '') + `<div class="cdCap">${esc(t_('actPicking', { name: dn }))}</div>`
        : fresh ? cardScene('reveal', t, cardPtsFace(t.pts || 1))
        : t.state === 'done' && t.blk && !t.word ? `<div class="actBig">🚫</div><div>${esc(t_('actBlkTurn', { name: dn }))}</div>`
        : t.state === 'done' ? `<div>${esc(t_('actAnswer'))}</div>${actAnsWord(t, g.lang, 'actBig')}<div>${esc(win ? t_('actWon', { name: win, n: t.gpts || t.pts || 0 }) : t_(t.cheat ? 'actCheated' : t.blk ? 'actBlkTurn' : t.skip ? 'actSkipped' : 'actNobody', { name: dn }))}</div>` + actBonusHtml(t, dn) + (win ? actGotHtml(g, win, t.got) : '') + '<div class="actNextIn"></div>'
        : voice ? actVoiceStage(g, t)
        : sImg ? '' : `<div>${esc(t_('liveEmpty'))}</div>`;
      const mh = msg + (final && o.own ? hostOwnLink() : '');
      // chỉ vẽ lại khi nội dung đổi, để hoạt ảnh rút thẻ không chạy lại; thẻ vừa chọn: vẽ lại sau 3,3 s (hết hoạt ảnh)
      if ($('actMsg').dataset.h !== mh) { const m = $('actMsg'), cv = m.parentNode; m.dataset.h = mh; m.innerHTML = mh; if (fresh) setTimeout(() => render(vg, vArgs[0], vArgs[1], vArgs[2]), 3300); paintPiles();
        const cap = m.querySelector('.cdCap'); cdFit(m, cv.clientHeight - 40 - (cap ? cap.offsetHeight : 0), cv.clientWidth - 24); avMark(); }
      nextTick();
      $('actMsg').classList.toggle('over', t.state === 'done' || final); $('actMsg').classList.toggle('voice', voice && !fresh); $('actMsg').classList.toggle('fx', !!fresh);
      // kết thúc: cột bên phải thành danh sách đáp án (tranh + từ + ai đoán đúng) thay cho các lượt đoán
      const ttl = $('hostAct').querySelector('.actSide .chatTitle'), tk = final ? 'actAnswers' : 'actGuesses';
      if (ttl.dataset.i18n !== tk) { ttl.dataset.i18n = tk; ttl.textContent = t_(tk); }
      $('hostAct').querySelector('.actSide .chatIco').textContent = final ? '📋' : '💬';
      $('actLog').classList.toggle('ans', final);
      const log = final ? (o.ans ? actAnsHtml(g, actAnsList(o.ans), true, o.me) : '') : actGsLive(guesses).length ? actGsLive(guesses).map(x => actGuessBub(g, x)).join('') : `<div class="chatEmpty">${esc(t_('actNoGuess'))}</div>`;
      if (!final && t.state === 'draw') actEmoPop($('hostAct').querySelector('.actCanvas'), guesses);
      if ($('actLog').dataset.h !== log) { $('actLog').dataset.h = log; $('actLog').innerHTML = log; $('actLog').scrollTop = final ? 0 : $('actLog').scrollHeight; }
    }
    return (actViewOne = { render });
  }
  // ⚡ đoán nhanh / ⏭️ bỏ qua bị lùi: một dòng nhỏ dưới kết quả lượt (x = turn hoặc res)
  function actBonusHtml(x, dn) {
    return x.winner && x.dp ? `<div class="actBonus">${esc(t_(x.mode === 'voice' ? 'actDescPts' : 'actDrawerPts', { name: dn, n: x.dp }))}</div>` : '';
  }
  const actBonusTag = x => x.winner && x.dp ? ` · ${x.mode === 'voice' ? '🎤' : '✏️'} +${x.dp}` : '';
  function actFinalHtml(g) {
    const ch = g.champ || [], pos = g.pos || {};
    const rank = [...(g.ring || [])].sort((a, b) => (pos[b] || 0) - (pos[a] || 0)).map(id => `<span>${ch.includes(id) ? '🏆 ' : ''}${esc(chAvName(g, id))}: ${pos[id] || 0}/${g.goal}</span>`).join(' · ');
    return (g.ended ? `<div class="actEnded">${esc(t_('actEnded'))}</div>` : '') +
      (ch.length ? `<div class="actBig">🏆 ${esc(ch.map(id => chAvName(g, id)).join(' & '))}</div><div>${esc(t_('actChamp'))}</div>` : `<div class="actBig">🤝</div><div>${esc(t_('actNoChamp'))}</div>`) +
      `<div class="actPosL">${rank}</div>`;
  }
  // Activity kết thúc: đáp án từng lượt (Quan: phải nêu đáp án ra cho thuyết phục). act = nút `act` của phòng, chỉ các lượt đã xong (có res)
  const actAnsList = act => Object.entries(act || {}).filter(([, v]) => v && v.res).map(([k, v]) => ({ n: +k.slice(1), ...v.res, img: imgSrc(v.img) || null, voice: v.v ? avList(v.v) : null })).sort((a, b) => a.n - b.n);
  // đáp án: từ bằng ngôn ngữ của máy này to và đậm, các ngôn ngữ khác nhỏ bên dưới (lượt cũ không có wx: chỉ từ của ván)
  function actAnsWord(x, lang, cls) {
    const w = actWordParts(x.wx || {}, x.wx && x.wx[I18N.lang] ? '' : x.word, lang);
    return `<b class="actAnsW ${cls}">${esc(w.main)}</b>${w.sub ? `<small class="actAnsO">${w.sub}</small>` : ''}`;
  }
  function actAnsHtml(g, list, thumbs, me) {
    if (!list.length) return `<div class="chatEmpty">${esc(t_('actNoTurns'))}</div>`;
    return list.map(x => `<div class="actAns${x.winner ? ' win' : ''}">` + (thumbs ? (x.img ? `<img src="${x.img}" alt="">` : `<div class="actAnsNo">${x.mode === 'voice' ? '🎤' : '🖼️'}</div>`) : '') +
      `<div class="actAnsT"><span class="actAnsBy">${esc(t_(x.mode === 'voice' ? 'actDescribed' : 'actDrew', { name: chAvName(g, x.drawer) }))}</span>${actAnsWord(x, g.lang, '')}` +
      (x.voice && x.voice.length ? `<span class="avClips sm">${avClipsOf('a' + x.n, x.voice)}</span>` : '') +
      `<span class="actAnsR">${x.winner ? `✅ <span class="${x.winner === me ? 'me' : ''}">${esc(chAvName(g, x.winner))}</span> +${x.pts || 0}${x.got && x.got.text ? ` · “${esc(x.got.text)}”${x.got.lang ? ' ' + (LANG_FLAG[x.got.lang] || '') : ''}` : ''}${esc(actBonusTag(x))}` : esc(x.cheat ? t_('actCheatTag') : x.skip ? t_('actSkipBtn') : t_('actNobody'))}</span></div></div>`).join('');
  }
  // Activity: mỗi lượt một bức vẽ + từ + ai đoán đúng, và vị trí cuối trên bàn cờ
  async function archiveAct(room, game) {
    await new Promise(r => setTimeout(r, 1500)); // chờ bức vẽ cuối của người vẽ
    const act = (await net.get(room, 'act')) || {}, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at = net.now();
    const turns = {}; for (const [k, v] of Object.entries(act)) if (v && v.res) turns[k] = { ...v.res, img: imgSrc(v.img) || null, voice: v.v ? avList(v.v) : null };
    await net.set(room, `history/${id}`, { at, play: 'activity', ring: game.ring, names: game.names, avs: game.avs || null, host: game.host || null, goal: game.goal, pos: game.pos || {}, champ: game.champ || null, ended: game.ended || null, turns });
    await net.set(room, `historyIdx/${id}`, { at, play: 'activity', players: chainN(game), rounds: Object.keys(turns).length });
    await pruneHist(room);
    return id;
  }
  const actTurns = h => Object.entries(h.turns || {}).map(([k, v]) => ({ n: +k.slice(1), ...v })).sort((a, b) => a.n - b.n);
  const dateLoc = () => ({ vi: 'vi-VN', en: 'en-GB', de: 'de-DE', fr: 'fr-FR' }[I18N.lang] || undefined);
  const fmtWhen = ms => ms ? new Date(ms).toLocaleString(dateLoc(), { dateStyle: 'medium', timeStyle: 'short' }) : '–';
  const safeName = s => String(s).replace(/\p{Extended_Pictographic}|️|‍/gu, '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'team';
  function dataUrlToBlob(u) {
    const [head, b64] = u.split(','), mime = (head.match(/data:([^;]+)/) || [])[1] || 'image/png';
    const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: mime });
  }
  const extOf = type => ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }[type] || 'png');
  const isMobile = () => /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  // iPad/điện thoại: mở bảng Chia sẻ (có "Lưu hình ảnh"); máy tính: tải file về như bình thường
  async function saveBlob(blob, name) {
    const file = new File([blob], name, { type: blob.type });
    if (isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  // ZIP tối giản (không nén, chỉ lưu): ảnh đã là WebP/JPEG nên nén thêm cũng không nhỏ hơn
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = d => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function makeZip(files) {
    const parts = [], central = []; let off = 0;
    const now = new Date(), dt = ((now.getFullYear() - 1980) << 25) | ((now.getMonth() + 1) << 21) | (now.getDate() << 16) | (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    for (const f of files) {
      const name = new TextEncoder().encode(f.name), crc = crc32(f.data), n = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dt & 0xFFFF, 2], [12, dt >>> 16, 2], [14, crc, 4], [18, n, 4], [22, n, 4], [26, name.length, 2], [28, 0, 2]]
        .forEach(([o, v, s]) => s === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true));
      const ch = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dt & 0xFFFF, 2], [14, dt >>> 16, 2], [16, crc, 4], [20, n, 4], [24, n, 4], [28, name.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]]
        .forEach(([o, v, s]) => s === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true));
      parts.push(lh, name, f.data); central.push(ch, name); off += 30 + name.length + n;
    }
    const size = central.reduce((a, x) => a + x.byteLength, 0), end = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4], [20, 0, 2]]
      .forEach(([o, v, s]) => s === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true));
    return new Blob([...parts, ...central, end], { type: 'application/zip' });
  }
  const loadImg = src => new Promise((ok, fail) => { const im = new Image(); if (/^https?:/.test(src) && !src.startsWith(location.origin)) im.crossOrigin = 'anonymous';
    im.onload = () => ok(im); im.onerror = () => fail(new Error('img')); im.src = src; });
  // Ảnh hình mẫu để vẽ lên poster: hình có sẵn là SVG (thêm width/height để trình duyệt biết kích thước)
  async function modelImg(pose) {
    if (typeof pose === 'number') {
      let svg = Santa.render(pose); const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 800 600', [, , w, h] = vb.split(/\s+/).map(Number);
      svg = svg.replace('<svg ', `<svg width="${w}" height="${h}" `);
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      try { return await loadImg(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    }
    const inf = Santa.info(pose); let src = inf && inf.src;
    if (src && src.startsWith('fb:') && Santa.picLoader) { const v = await Santa.picLoader(src.slice(3)); src = v && (v.data || v.url); }
    return src ? loadImg(src) : null;
  }
  function fitDraw(x, im, bx, by, bw, bh) {
    const k = Math.min(bw / im.width, bh / im.height), w = im.width * k, h = im.height * k;
    x.drawImage(im, bx + (bw - w) / 2, by + (bh - h) / 2, w, h);
  }
  function roundRect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  // Poster của một đội: mỗi lượt một hàng (hình mẫu | tranh của đội), kèm số tiếng vỗ tay
  async function buildPoster(room, h, t) {
    const R = h.rounds, W = 1600, head = 170, rowH = 560, foot = 150, H = head + R * rowH + 30 + foot, F = '"Baloo 2", system-ui, sans-serif';
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a7bfd'); g.addColorStop(1, '#8b5cf6'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 64px ${F}`; x.fillText(teamName(h.teams, t), W / 2, 80);
    x.font = `600 32px ${F}`; x.fillText(`Santa Picasso · ${room} · ${fmtWhen(h.at)} · ${t_('roundsWon', { n: (h.scores || {})[t] || 0 })}`, W / 2, 132);
    for (let r = 1; r <= R; r++) {
      const it = (h.r || {})['r' + r] || {}, y = head + (r - 1) * rowH, res = it.res || {}, win = res.winner && res.winner !== 'draw' && res.winner.includes(t);
      x.fillStyle = '#fff'; roundRect(x, 40, y, W - 80, rowH - 30, 28); x.fill();
      x.fillStyle = '#2a2350'; x.textAlign = 'left'; x.font = `800 34px ${F}`;
      x.fillText(`${t_('round')} ${r}${typeof it.pose === 'number' || it.pose ? ' · ' + Santa.name(it.pose) : ''}`.slice(0, 80), 70, y + 50);
      x.textAlign = 'right'; x.fillText(`${res[t] ? res[t].claps : 0} 👏${win ? '  🏆' : ''}`, W - 70, y + 50);
      const bw = 700, bh = 440, by = y + 70;
      try { const m = await modelImg(it.pose); if (m) fitDraw(x, m, 70, by, bw, bh); } catch (e) {}
      x.strokeStyle = '#ffc83d'; x.lineWidth = 6; x.strokeRect(W - 70 - bw, by, bw, bh);
      const img = it.img && it.img[t];
      if (img) { try { fitDraw(x, await loadImg(img), W - 70 - bw, by, bw, bh); } catch (e) {} }
      else { x.textAlign = 'center'; x.font = `600 30px ${F}`; x.fillText(t_('noImg'), W - 70 - bw / 2, by + bh / 2); }
    }
    // Chân poster: link + QR của trang game (ai xem poster cũng biết chơi ở đâu)
    const fy = H - foot; drawQr(x, SITE_URL + '?ref=poster', W - 70 - 110, fy + 10, 110);
    x.fillStyle = '#fff'; x.textAlign = 'right'; x.font = `800 40px ${F}`; x.fillText('🎨 ' + SITE, W - 70 - 130, fy + 60);
    x.font = `600 28px ${F}`; x.fillText(t_('wmLine'), W - 70 - 130, fy + 102);
    return new Promise((ok, fail) => c.toBlob(b => b ? ok(b) : fail(new Error('toBlob')), 'image/jpeg', 0.9));
  }
  // File hình mẫu cho .zip: hình có sẵn (SVG) đổi sang PNG để máy nào cũng mở được; ảnh riêng giữ nguyên file gốc
  async function modelFile(pose) {
    if (pose == null || pose === '') return null;
    if (typeof pose !== 'number') {
      const inf = Santa.info(pose); let src = inf && inf.src;
      if (src && src.startsWith('fb:') && Santa.picLoader) { const v = await Santa.picLoader(src.slice(3)); src = v && (v.data || v.url); }
      if (!src) return null;
      if (src.startsWith('data:')) return dataUrlToBlob(src);
      try { const r = await fetch(src); if (r.ok) { const b = await r.blob(); if (/^image\//.test(b.type)) return b; } } catch (e) {}
    }
    const im = await modelImg(pose); if (!im) return null;
    const k = typeof pose === 'number' ? 2 : 1, c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/png'));
  }
  const extOfAny = type => ({ 'image/gif': 'gif', 'image/svg+xml': 'svg' }[type] || extOf(type));
  // Tất cả tranh của một ván + hình mẫu từng lượt + kết quả trong một file .zip
  const fileDate = h => new Date(h.at || Date.now()).toISOString().slice(0, 10);
  // Tam sao thất bản: mọi tranh, mọi tin thoại và stories.txt (ai tả gì, ai vẽ gì)
  async function buildChainZip(room, h, note) {
    const files = [], N = chainN(h), steps = h.steps || N, lines = [`Santa Picasso · ${room} · ${fmtWhen(h.at)} · ${t_('playChain')}`, ''];
    if (note) lines.splice(1, 0, '📝 ' + note);
    for (let i = 0; i < N; i++) {
      const story = (h.chain || {})['s' + i] || {};
      lines.push(t_('stTitle', { i: i + 1, n: N, name: chName(h, h.ring[i]) }));
      for (let s = 0; s < steps; s++) {
        const e = story['e' + s] || {}, nm = chName(h, e.by || chWho(h, i, s)), act = t_(s === 0 ? 'stIdea' : s % 2 ? 'stDrew' : 'stDescribed'), base = `story${i + 1}-${s + 1}-${safeName(nm)}`;
        const img = imgSrc(e.img);
        if (img) { const b = dataUrlToBlob(img); files.push({ name: `${base}.${extOf(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) }); lines.push(`  ${s + 1}. ${nm} ${act}: 🖼️ ${base}.${extOf(b.type)}`); continue; }
        const msgs = entMsgs(e); if (!msgs.length) { lines.push(`  ${s + 1}. ${nm} ${act}: ${t_('stNothing')}`); continue; }
        let v = 0;
        for (const m of msgs) {
          if (m.voice && /^data:audio\//.test(m.voice)) { const b = dataUrlToBlob(m.voice), f = `${base}-voice${++v}.${aExt(b.type)}`; files.push({ name: f, data: new Uint8Array(await b.arrayBuffer()) }); lines.push(`  ${s + 1}. ${nm} ${act}: 🔊 ${f}`); }
          else lines.push(`  ${s + 1}. ${nm} ${act}: ${m.text || ''}`);
        }
      }
      lines.push('');
    }
    files.push({ name: 'stories.txt', data: new TextEncoder().encode(lines.join('\r\n')) });
    return { blob: makeZip(files), name: `santa-picasso-${room}-${fileDate(h)}.zip` };
  }
  const aExt = t => /mp4|m4a|aac/.test(t) ? 'm4a' : /ogg/.test(t) ? 'ogg' : /wav/.test(t) ? 'wav' : 'webm';
  async function buildActZip(room, h, note) {
    const files = [], lines = [`Santa Picasso · ${room} · ${fmtWhen(h.at)} · ${t_('playAct')}`, ''];
    if (note) lines.splice(1, 0, '📝 ' + note);
    for (const x of actTurns(h)) {
      const base = `${String(x.n).padStart(2, '0')}-${safeName(x.word)}-${safeName(chName(h, x.drawer))}`, img = imgSrc(x.img);
      if (img) { const b = dataUrlToBlob(img); files.push({ name: `${base}.${extOf(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) }); }
      let vi = 0; for (const m of x.voice || []) if (m && /^data:audio\//.test(m.voice || '')) { const b = dataUrlToBlob(m.voice); files.push({ name: `${base}-voice${++vi}.${aExt(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) }); }
      lines.push(`${x.n}. ${t_(x.mode === 'voice' ? 'actAlbCapV' : 'actAlbCap', { name: chName(h, x.drawer), word: x.word, n: x.card || x.pts || 0 })} · ${x.winner ? '✅ ' + chName(h, x.winner) + (x.got && x.got.text ? ` “${x.got.text}”${x.got.lang ? ' (' + ((t_('langNames') || {})[x.got.lang] || x.got.lang) + ')' : ''}` : '') : (x.cheat ? t_('actCheatTag') : '❌ ' + t_(x.skip ? 'actSkipBtn' : 'actNobody'))}${actBonusTag(x)}`);
    }
    lines.push('', [...(h.ring || [])].map(id => `${chName(h, id)}: ${(h.pos || {})[id] || 0}/${h.goal}`).join(' · '));
    if (h.ended) lines.push(t_('actEnded'));
    files.push({ name: 'results.txt', data: new TextEncoder().encode(lines.join('\r\n')) });
    return { blob: makeZip(files), name: `santa-picasso-${room}-${fileDate(h)}.zip` };
  }
  async function buildZip(room, h, note) {
    if (h.play === 'chain') return buildChainZip(room, h, note);
    if (h.play === 'activity') return buildActZip(room, h, note);
    const files = [], T = ALL_TEAMS.slice(0, h.teamCount || 2), lines = [`Santa Picasso · ${room} · ${fmtWhen(h.at)}`, ''];
    if (note) lines.splice(1, 0, '📝 ' + note);
    for (let r = 1; r <= (h.rounds || 0); r++) {
      const it = (h.r || {})['r' + r] || {}, res = it.res || {};
      lines.push(`${t_('round')} ${r}: ${Santa.name(it.pose)}`);
      try { const m = await modelFile(it.pose);
        if (m) files.push({ name: `r${r}-0-model-${safeName(Santa.name(it.pose)) || 'picture'}.${extOfAny(m.type)}`, data: new Uint8Array(await m.arrayBuffer()) }); } catch (e) {}
      for (const t of T) { const img = it.img && it.img[t], nm = teamName(h.teams, t);
        lines.push(`  ${nm}: ${res[t] ? res[t].claps : 0} 👏${res.winner && res.winner !== 'draw' && res.winner.includes(t) ? ' 🏆' : ''}`);
        if (img) { const b = dataUrlToBlob(img); files.push({ name: `r${r}-${t}-${safeName(nm)}.${extOf(b.type)}`, data: new Uint8Array(await b.arrayBuffer()) }); } }
      lines.push('');
    }
    lines.push(T.map(t => `${teamName(h.teams, t)}: ${(h.scores || {})[t] || 0} ⭐`).join(' · '));
    files.push({ name: 'results.txt', data: new TextEncoder().encode(lines.join('\r\n')) });
    return { blob: makeZip(files), name: `santa-picasso-${room}-${fileDate(h)}.zip` };
  }
  // PDF tối giản: mỗi trang là một ảnh JPEG khổ A4 ngang (chữ tiếng Việt, emoji đều vẽ sẵn trên canvas)
  function makePdf(jpegs) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (n, body) => { offs[n] = len; add(`${n} 0 obj\n`); body(); add('\nendobj\n'); };
    const W = 842, H = 595, N = jpegs.length;
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => add(`<< /Type /Pages /Count ${N} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
    jpegs.forEach((j, i) => { const p = 3 + i * 3, c = p + 1, im = p + 2, cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
      obj(p, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${c} 0 R >>`));
      obj(c, () => add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
      obj(im, () => { add(`<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.data.length} >>\nstream\n`); add(j.data); add('\nendstream'); }); });
    const xref = len, n = 3 + N * 3;
    add(`xref\n0 ${n}\n0000000000 65535 f \n` + offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
    add(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  const TEAM_COL = { A: '#2f80ff', B: '#ff7a1a', C: '#22c55e', D: '#8b5cf6' };
  async function buildPdf(room, h, note) {
    const PW = 1684, PH = 1191, F = '"Baloo 2", system-ui, sans-serif', T = ALL_TEAMS.slice(0, h.teamCount || 2), sc = h.scores || {}, pages = [];
    const page = () => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, '#3a7bfd'); g.addColorStop(1, '#8b5cf6'); x.fillStyle = g; x.fillRect(0, 0, PW, PH); return [c, x]; };
    const fitText = (x, s, max) => { while (s.length > 3 && x.measureText(s).width > max) s = s.slice(0, -2); return s; };
    // chữ to nhất (từ px xuống min) mà vừa chỗ; nếu vẫn dài thì cắt bớt
    const fitFont = (x, s, max, px, min, w = 800) => { for (; px > min; px -= 2) { x.font = `${w} ${px}px ${F}`; if (x.measureText(s).width <= max) return s; } return fitText(x, s, max); };
    const finish = async c => { const x = c.getContext('2d'); x.textBaseline = 'alphabetic'; x.fillStyle = 'rgba(255,255,255,.85)'; x.textAlign = 'right'; x.font = `600 24px ${F}`; x.fillText('🎨 ' + SITE, PW - 70, PH - 16);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)); pages.push({ w: PW, h: PH, data: new Uint8Array(await b.arrayBuffer()) }); };
    const val = t => sc[t] || 0, wins = topTeams(T, val), MEDAL = ['', '🥇', '🥈', '🥉', '4️⃣'], rankOf = t => 1 + T.filter(y => val(y) > val(t)).length;
    // Trang bìa: tên phòng, ngày, ghi chú, xếp hạng chung cuộc, bảng số tiếng vỗ tay mỗi lượt
    { const [c, x] = page(); x.fillStyle = '#fff'; x.textAlign = 'center';
      x.font = `800 96px ${F}`; x.fillText('🎅 Santa Picasso 🎨', PW / 2, 140);
      x.font = `600 40px ${F}`; x.fillText(fitText(x, (h.rounds === 1 ? `🔑 ${room} · ${fmtWhen(h.at)} · 1 ${I18N.lang === 'de' ? t_('round') : t_('round').toLowerCase()}` : t_('albumOpt', { date: `🔑 ${room} · ${fmtWhen(h.at)}`, n: h.rounds || 0 })), PW - 160), PW / 2, 205);
      let y = 250; if (note) { x.font = `700 38px ${F}`; x.fillText(fitText(x, '📝 ' + note, PW - 160), PW / 2, y + 20); y += 60; }
      x.fillText(fitFont(x, wins.length === 1 ? t_('champion', { team: teamName(h.teams, wins[0]) }) : wins.length ? t_('champions', { team: wins.map(t => teamName(h.teams, t)).join(' & ') }) : t_('drawAll'), PW - 160, 44, 28, 600), PW / 2, y + 60);
      // Bảng: hàng tiêu đề (tên đội), mỗi lượt một hàng, rồi 2 hàng tổng (lượt thắng ⭐, tổng 👏). Khung vừa nội dung, căn giữa
      y += 120; const avail = PH - y - 50, rows = h.rounds || 0, headH = 100, sumH = 70, pad = 30;
      const rowH = Math.max(34, Math.min(80, (avail - headH - 2 * sumH - 3 * pad) / Math.max(1, rows)));
      const boxH = Math.min(avail, headH + rows * rowH + 2 * sumH + 3 * pad), by0 = y + (avail - boxH) / 2;
      x.fillStyle = '#fff'; roundRect(x, 80, by0, PW - 160, boxH, 30); x.fill();
      const sorted = [...T].sort((a, b) => val(b) - val(a) || T.indexOf(a) - T.indexOf(b)), labW = 340, colW = (PW - 160 - 40 - labW) / T.length;
      const colX = i => 80 + 20 + labW + i * colW + colW / 2, rule = yy => { x.fillStyle = '#e4e0f5'; x.fillRect(110, yy, PW - 220, 3); };
      x.textBaseline = 'middle';
      sorted.forEach((t, i) => { x.fillStyle = TEAM_COL[t]; x.textAlign = 'center';
        x.fillText(fitFont(x, `${MEDAL[rankOf(t)]} ${teamName(h.teams, t)}`, colW - 16, 36, 16), colX(i), by0 + headH / 2 + 10); });
      let ry = by0 + headH + pad / 2; rule(ry - 8);
      const fs = Math.round(Math.min(34, rowH * 0.6));
      for (let r = 1; r <= rows; r++) { const it = (h.r || {})['r' + r] || {}, res = it.res || {}, cy = ry + rowH / 2;
        x.font = `600 ${fs}px ${F}`; x.fillStyle = '#2a2350'; x.textAlign = 'left'; x.fillText(fitText(x, `${t_('round')} ${r}`, labW - 50), 120, cy);
        sorted.forEach((t, i) => { const win = res.winner && res.winner !== 'draw' && res.winner.includes(t);
          x.textAlign = 'center'; x.fillText(`${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}`, colX(i), cy); });
        ry += rowH; }
      ry += pad / 2; rule(ry); ry += pad / 2;
      const sumRow = (label, txt, w) => { const cy = ry + sumH / 2; x.fillStyle = '#2a2350'; x.textAlign = 'left'; x.font = `${w} 32px ${F}`; x.fillText(label, 120, cy);
        sorted.forEach((t, i) => { const v = txt(t); if (!v) return; x.fillStyle = '#2a2350'; x.textAlign = 'center'; x.fillText(fitFont(x, v, colW - 24, 32, 18, w), colX(i), cy); }); ry += sumH; };
      // chỉ ghi "N lượt thắng" cho đội có thắng; đội không thắng để trống (Quan)
      sumRow('⭐', t => val(t) ? t_(val(t) === 1 ? 'roundWon1' : 'roundsWon', { n: val(t) }) : '', 500);
      sumRow('👏', t => t_('clapsTotal', { n: Object.values(h.r || {}).reduce((n, it) => n + ((it && it.res && it.res[t] && it.res[t].claps) || 0), 0) }), 600);
      x.textBaseline = 'alphabetic';
      await finish(c); }
    // Mỗi lượt một trang: hình mẫu bên trái, tranh các đội bên phải
    for (let r = 1; r <= (h.rounds || 0); r++) {
      const it = (h.r || {})['r' + r] || {}, res = it.res || {}, w = res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
      const [c, x] = page(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `800 56px ${F}`; x.fillText(`${t_('round')} ${r}`, 70, 90);
      x.font = `600 34px ${F}`; x.fillText(fitText(x, Santa.name(it.pose), PW - 420), 330, 88);
      x.textAlign = 'right'; x.font = `800 36px ${F}`;
      x.fillText(res.winner === 'draw' ? t_('roundDraw', { r }) : w.length ? t_(w.length > 1 ? 'roundWinN' : 'roundWin', { r, team: w.map(t => teamName(h.teams, t)).join(' & ') }) : '', PW - 70, 150);
      const top = 180, mW = 520, gx = 70 + mW + 30, gw = PW - gx - 70, gh = PH - top - 50;
      x.fillStyle = '#fff'; roundRect(x, 70, top, mW, gh, 26); x.fill();
      x.fillStyle = '#2a2350'; x.textAlign = 'center'; x.font = `800 34px ${F}`; x.fillText(t_('model'), 70 + mW / 2, top + 50);
      try { const m = await modelImg(it.pose); if (m) fitDraw(x, m, 90, top + 70, mW - 40, gh - 100); } catch (e) {}
      const cols = T.length > 2 ? 2 : T.length, rowsN = Math.ceil(T.length / cols), cw = (gw - (cols - 1) * 24) / cols, ch = (gh - (rowsN - 1) * 24) / rowsN;
      for (let i = 0; i < T.length; i++) { const t = T[i], cx = gx + (i % cols) * (cw + 24), cy = top + Math.floor(i / cols) * (ch + 24), win = w.includes(t), img = it.img && it.img[t];
        x.fillStyle = win ? '#fff8df' : '#fff'; roundRect(x, cx, cy, cw, ch, 26); x.fill();
        if (win) { x.strokeStyle = '#ffc83d'; x.lineWidth = 8; roundRect(x, cx, cy, cw, ch, 26); x.stroke(); }
        const cl = `${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}`; x.font = `800 32px ${F}`; const clW = x.measureText(cl).width;
        x.fillStyle = '#2a2350'; x.textAlign = 'right'; x.fillText(cl, cx + cw - 24, cy + 48);
        x.fillStyle = TEAM_COL[t]; x.textAlign = 'left'; x.fillText(fitFont(x, teamName(h.teams, t), cw - 72 - clW, 32, 20), cx + 24, cy + 48);
        const bx = cx + 20, by = cy + 66, bw = cw - 40, bh = ch - 86;
        if (img) { try { fitDraw(x, await loadImg(img), bx, by, bw, bh); } catch (e) {} }
        else { x.fillStyle = '#999'; x.textAlign = 'center'; x.font = `600 30px ${F}`; x.fillText(t_('noImg'), cx + cw / 2, by + bh / 2); } }
      await finish(c);
    }
    // Poster từng người vẽ: tranh to chiếm cả trang, hình mẫu nhỏ ở góc dưới bên phải (Quan)
    for (const t of T) for (let r = 1; r <= (h.rounds || 0); r++) {
      const it = (h.r || {})['r' + r] || {}, res = it.res || {}, img = it.img && it.img[t]; if (!img) continue;
      const win = res.winner && res.winner !== 'draw' && res.winner.includes(t);
      const [c, x] = page(), top = 130, cx = 70, cw = PW - 140, ch = PH - top - 50;
      x.textAlign = 'left'; x.fillStyle = '#fff'; const head = `${teamName(h.teams, t)}`;
      x.fillText(fitFont(x, head, PW - 700, 56, 30), 70, 90);
      x.textAlign = 'right'; x.font = `600 38px ${F}`; x.fillText(`${t_('round')} ${r} · ${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}`, PW - 70, 88);
      x.fillStyle = win ? '#fff8df' : '#fff'; roundRect(x, cx, top, cw, ch, 30); x.fill();
      if (win) { x.strokeStyle = '#ffc83d'; x.lineWidth = 10; roundRect(x, cx, top, cw, ch, 30); x.stroke(); }
      try { fitDraw(x, await loadImg(img), cx + 30, top + 30, cw - 60, ch - 60); } catch (e) {}
      try { const m = await modelImg(it.pose); if (m) {
        const mw = 340, mh = 260, mx = cx + cw - mw - 24, my = top + ch - mh - 24;
        x.save(); x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 18; x.fillStyle = '#fff'; roundRect(x, mx, my, mw, mh, 18); x.fill(); x.restore();
        x.strokeStyle = TEAM_COL[t]; x.lineWidth = 4; roundRect(x, mx, my, mw, mh, 18); x.stroke();
        x.fillStyle = '#2a2350'; x.textAlign = 'center'; x.font = `700 22px ${F}`; x.fillText(t_('model'), mx + mw / 2, my + 28);
        fitDraw(x, m, mx + 12, my + 38, mw - 24, mh - 50); } } catch (e) {}
      await finish(c);
    }
    return { blob: makePdf(pages), name: `santa-picasso-${room}-${fileDate(h)}.pdf` };
  }
  // Nút tạo file (PDF / zip): hiện ⏳ khi đang tạo; iPad cần bấm lần nữa để mở bảng Chia sẻ (Safari chặn share sau khi chờ lâu)
  const built = new Map();
  async function buildAndSave(btn, key, make) {
    if (built.has(key)) { const f = built.get(key); return saveBlob(f.blob, f.name); }
    const lbl = btn.textContent; btn.disabled = true; btn.textContent = '⏳ ' + lbl;
    try { const f = await make(); built.set(key, f);
      if (isMobile()) { btn.textContent = '✅ ' + lbl; btn.classList.add('ready'); } else { btn.textContent = lbl; saveBlob(f.blob, f.name); } }
    catch (e) { btn.textContent = lbl; throw e; }
    finally { btn.disabled = false; }
  }
  let album = null; // { room, list, id, h, posters }
  async function openAlbum(room, sel) {
    show('album'); $('albErr').textContent = ''; $('albBody').innerHTML = ''; $('albInfo').textContent = '…';
    album = { room, list: [], id: null, h: null, posters: {} };
    let idx;
    try { idx = (await net.get(room, 'historyIdx')) || {}; }
    catch (e) { $('albInfo').textContent = ''; $('albErr').textContent = t_('albumErr') + ' (' + e.message + ')'; return; }
    album.list = Object.entries(idx).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.at || 0) - (a.at || 0));
    if (!album.list.length) { $('albSel').classList.add('hidden'); $('albInfo').textContent = t_('albumEmpty', { room }); return; }
    const id = album.list.some(v => v.id === sel) ? sel : album.list[0].id;
    await albumLoad(id);
  }
  async function albumLoad(id) {
    const { room } = album; album.id = id; album.h = null; album.posters = {};
    navSet('album', `?album=${room}&s=${id}`);
    $('albBody').innerHTML = ''; $('albInfo').textContent = '…';
    try { album.h = await net.get(room, `history/${id}`); } catch (e) { $('albErr').textContent = t_('albumErr') + ' (' + e.message + ')'; return; }
    if (!album.h) { $('albErr').textContent = t_('albumErr'); return; }
    Santa.learn(album.h.custom);
    albumRender();
  }
  function albumRender() {
    if (curScreen() !== 'album' || !album) return;
    const { room, h, list } = album;
    $('albSel').classList.toggle('hidden', !list.length);
    $('albSel').innerHTML = list.map(v => `<option value="${esc(v.id)}"${v.id === album.id ? ' selected' : ''}>${esc((v.play === 'chain' ? t_('albumOptChain', { date: fmtWhen(v.at), n: v.players || 0 }) : v.play === 'activity' ? t_('albumOptAct', { date: fmtWhen(v.at), n: v.players || 0 }) : t_('albumOpt', { date: fmtWhen(v.at), n: v.rounds || 0 })) + (v.note ? ' · ' + v.note.slice(0, 40) : ''))}</option>`).join('');
    const note = (list.find(v => v.id === album.id) || {}).note;
    $('albNote').textContent = note ? '📝 ' + note : ''; $('albNote').classList.toggle('hidden', !note);
    if (!h) return;
    if (h.play === 'activity') { // Activity: bảng xếp hạng + mỗi lượt một bức vẽ
      const R = [...(h.ring || [])].sort((a, b) => ((h.pos || {})[b] || 0) - ((h.pos || {})[a] || 0));
      $('albInfo').textContent = t_('albActInfo', { room, date: fmtWhen(h.at), n: chainN(h) }) + ' · ' + R.map(id => `${(h.champ || []).includes(id) ? '🏆 ' : ''}${chAvName(h, id)} ${(h.pos || {})[id] || 0}/${h.goal}`).join(' · ') + (h.ended ? ' · ' + t_('actEnded') : '');
      $('albBody').innerHTML = `<div class="albPosters"><button class="albZip">${esc(t_('downloadAll'))}</button></div><div class="albGrid actAlb">` + actTurns(h).map(x =>
        `<figure class="albCell${x.winner ? ' win' : ''}"><figcaption>${esc(t_(x.mode === 'voice' ? 'actAlbCapV' : 'actAlbCap', { name: chName(h, x.drawer), word: x.word, n: x.card || x.pts || 0 }))}</figcaption>${imgSrc(x.img) ? `<img src="${imgSrc(x.img)}" alt="">` : x.mode === 'voice' ? `<div class="albNo albVoice"><span>🎤</span><span class="avClips">${avClipsOf('h' + x.n, x.voice)}</span></div>` : `<div class="albNo">${esc(t_('noImg'))}</div>`}
          <div class="albMeta"><span>${esc((x.winner ? '✅ ' + chName(h, x.winner) + (x.got && x.got.text ? ` “${x.got.text}”${x.got.lang ? ' ' + (LANG_FLAG[x.got.lang] || '') : ''}` : '') : (x.cheat ? t_('actCheatTag') : '❌ ' + t_(x.skip ? 'actSkipBtn' : 'actNobody'))) + actBonusTag(x))}</span>${imgSrc(x.img) ? `<button class="small albDl actDl" data-n="${x.n}">${esc(t_('download'))}</button>` : ''}</div></figure>`).join('') + '</div>';
      return;
    }
    if (h.play === 'chain') { // Tam sao thất bản: mỗi câu chuyện một đoạn chat, tải từng tranh hoặc cả bộ (.zip)
      const N = chainN(h);
      $('albInfo').textContent = t_('albChainInfo', { room, date: fmtWhen(h.at), n: N });
      $('albBody').innerHTML = `<div class="albPosters"><button class="albZip">${esc(t_('downloadAll'))}</button></div>` + [...Array(N)].map((_, i) =>
        `<section class="albRound albStory"><h2>${esc(t_('stTitle', { i: i + 1, n: N, name: chName(h, h.ring[i]) }))}</h2><div class="stLog albStLog">${storyHtml(h, (h.chain || {})['s' + i], i, h.steps || N, true)}</div></section>`).join('');
      return;
    }
    const T = ALL_TEAMS.slice(0, h.teamCount || 2), sc = h.scores || {};
    $('albInfo').textContent = t_('albumInfo', { room, date: fmtWhen(h.at), list: T.map(t => `${teamName(h.teams, t)} ${sc[t] || 0} ⭐`).join(' · ') });
    const posters = `<div class="albPosters"><button class="albPdf">${esc(t_('downloadPdf'))}</button><button class="albZip">${esc(t_('downloadAll'))}</button>${T.map(t => `<button class="albPoster t${t}" data-team="${t}">${esc(t_('posterBtn', { team: teamName(h.teams, t) }))}</button>`).join('')}</div>`;
    let rows = '';
    for (let r = 1; r <= (h.rounds || 0); r++) {
      const it = (h.r || {})['r' + r] || {}, res = it.res || {}, wins = res.winner && res.winner !== 'draw' ? res.winner.split('') : [];
      const cells = T.map(t => { const img = it.img && it.img[t], win = wins.includes(t);
        return `<figure class="albCell${win ? ' win' : ''}"><figcaption class="t${t}">${esc(teamName(h.teams, t))}</figcaption>
          ${img ? `<img src="${img}" alt="">` : `<div class="albNo">${esc(t_('noImg'))}</div>`}
          <div class="albMeta"><span>${res[t] ? res[t].claps : 0} 👏${win ? ' 🏆' : ''}</span>${img ? `<button class="small albDl" data-r="${r}" data-team="${t}">${esc(t_('download'))}</button>` : ''}</div></figure>`; }).join('');
      rows += `<section class="albRound"><h2>${esc(t_('round'))} ${r}<span class="albPose">${esc(Santa.name(it.pose))}</span><span class="albRes">${esc(res.winner === 'draw' ? t_('roundDraw', { r }) : wins.length ? t_(wins.length > 1 ? 'roundWinN' : 'roundWin', { r, team: wins.map(w => teamName(h.teams, w)).join(' & ') }) : '')}</span></h2>
        <div class="albGrid"><figure class="albCell model"><figcaption>${esc(t_('model'))}</figcaption><div class="albModel">${it.pose != null ? Santa.render(it.pose) : ''}</div></figure>${cells}</div></section>`;
    }
    $('albBody').innerHTML = posters + rows;
  }
  $('albSel').onchange = e => albumLoad(e.target.value);
  $('albBack').onclick = navBack;
  $('albBody').onclick = async e => {
    const h = album && album.h; if (!h) return;
    const v = e.target.closest('.stV'); if (v) return stVoice(v, i => (h.chain || {})['s' + i]);
    const ad = e.target.closest('.actDl');
    if (ad) { const x = actTurns(h).find(y => y.n === +ad.dataset.n), img = x && imgSrc(x.img); if (!img) return; const blob = dataUrlToBlob(img);
      return saveBlob(blob, `santa-picasso-${album.room}-${x.n}-${safeName(x.word)}-${safeName(chName(h, x.drawer))}.${extOf(blob.type)}`); }
    const cd = e.target.closest('.chDl');
    if (cd) { const i = +cd.dataset.i, s = +cd.dataset.s, ent = ((h.chain || {})['s' + i] || {})['e' + s], img = ent && imgSrc(ent.img); if (!img) return;
      const blob = dataUrlToBlob(img);
      return saveBlob(blob, `santa-picasso-${album.room}-story${i + 1}-${s + 1}-${safeName(chName(h, ent.by || chWho(h, i, s)))}.${extOf(blob.type)}`); }
    const d = e.target.closest('.albDl');
    if (d) { // tải một bức tranh: đổi data URL sang file ngay (không chờ) để Safari còn cho mở bảng Chia sẻ
      const it = h.r['r' + d.dataset.r], img = it && it.img && it.img[d.dataset.team]; if (!img) return;
      const blob = dataUrlToBlob(img);
      return saveBlob(blob, `santa-picasso-${album.room}-r${d.dataset.r}-${safeName(teamName(h.teams, d.dataset.team))}.${extOf(blob.type)}`);
    }
    const z = e.target.closest('.albZip, .albPdf');
    if (z) { const note = (album.list.find(v => v.id === album.id) || {}).note, pdf = z.classList.contains('albPdf');
      try { await buildAndSave(z, `${album.room}/${album.id}/${pdf ? 'pdf' : 'zip'}/${I18N.lang}`, () => (pdf ? buildPdf : buildZip)(album.room, h, note)); }
      catch (err) { $('albErr').textContent = t_('albumErr') + ' (' + err.message + ')'; }
      return; }
    const p = e.target.closest('.albPoster'); if (!p) return;
    const t = p.dataset.team, name = `santa-picasso-${album.room}-poster-${safeName(teamName(h.teams, t))}.jpg`;
    if (album.posters[t] instanceof Blob) return saveBlob(album.posters[t], name);
    // Lần đầu: vẽ poster rồi mới lưu. iPad cần bấm lần nữa để mở bảng Chia sẻ (Safari chặn share sau khi chờ lâu)
    p.disabled = true; const lbl = p.textContent; p.textContent = '⏳ ' + lbl;
    try { album.posters[t] = await buildPoster(album.room, h, t);
      if (isMobile()) { p.textContent = t_('posterReady', { team: teamName(h.teams, t) }); p.classList.add('ready'); }
      else { p.textContent = lbl; saveBlob(album.posters[t], name); } }
    catch (err) { p.textContent = lbl; $('albErr').textContent = t_('albumErr') + ' (' + err.message + ')'; }
    finally { p.disabled = false; }
  };
  window.addEventListener('langchange', () => { if (curScreen() === 'album') { album && (album.posters = {}); albumRender(); } });

  /* ================= Quay lại phòng đã tạo ================= */
  // Máy C nhớ phòng cuối cùng mình tạo/mở (theo từng chế độ: Firebase thật, emulator, thử nghiệm)
  const LAST_HOST = 'santa-last-host', hostKind = () => net.mode === 'local' ? 'local' : net.emu ? 'emu' : 'fb';
  const readLast = () => { try { const v = JSON.parse(localStorage.getItem(LAST_HOST)); return v && v.room && v.k === hostKind() ? v : null; } catch (e) { return null; } };
  function rememberHost(room) { try { localStorage.setItem(LAST_HOST, JSON.stringify({ room, k: hostKind(), t: Date.now() })); } catch (e) {} }
  function forgetHost(room) { const v = readLast(); if (v && v.room === room) try { localStorage.removeItem(LAST_HOST); } catch (e) {} }
  async function showResume() {
    const v = readLast(); if (!v) return;
    let game, teams;
    try { [game, teams] = await Promise.all([net.get(v.room, 'game'), net.get(v.room, 'teams')]); } catch (e) { return; }
    if (!game) return forgetHost(v.room); // phòng đã bị xoá
    if (await isClosed(v.room)) return forgetHost(v.room); // 🚪 phòng đã đóng
    if (curScreen() !== 'home') return;
    const paint = () => {
      const T = teamsOf(game), n = T.filter(t => teams && teams[t] && teams[t].online).length;
      $('btnResume').textContent = t_('resumeRoom', { room: v.room });
      $('resumeInfo').textContent = game.phase === 'lobby' ? t_('resumeLobby', { n, total: T.length })
        : game.phase === 'final' ? t_('resumeFinal') : t_('resumeRound', { r: game.round || 1, total: game.totalRounds || '' });
    };
    paint(); window.addEventListener('langchange', paint);
    $('btnResume').onclick = () => { $('resumeBox').classList.add('hidden'); startHost(v.room, true); };
    $('resumeBox').classList.remove('hidden');
  }

  /* ================= 🔒 PIN người dẫn (Quan, FEAT-06) =================
     Tạo phòng: người dẫn đặt PIN 4 số -> rooms/<room>/pin = pinHash(room, pin) (không lưu PIN thật trong phòng).
     Mở ?host=<room> (hoặc nút "Quay lại phòng"): máy đã biết PIN (localStorage santa-host-pins, theo chế độ fb/emu/local)
     hoặc đang đăng nhập trang quản trị thì vào luôn; máy khác phải nhập PIN, sai 5 lần thì chờ 30 giây.
     Không biết PIN: "🎮 Mình chỉ vào chơi" mở ?join=<room>, hoặc Thôi về trang chủ. Người chơi / khán giả (?join=, ?room=, ?watch=) không cần PIN.
     Phòng cũ chưa có PIN thì mở như trước. Chỉ là khoá ở phía trình duyệt (rules của Firebase vẫn cho ghi phòng), đủ để
     người chơi không tự thành người dẫn chỉ bằng link. */
  const HOST_PINS = 'santa-host-pins', PIN_TRIES = 5, PIN_LOCK = 30000;
  function pinHash(room, pin) { // cyrb53: crypto.subtle không có trên http trong mạng LAN
    const str = `santa-pin:${room}:${pin}`; let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'c53:' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  const readPins = () => { try { return JSON.parse(localStorage.getItem(HOST_PINS)) || {}; } catch (e) { return {}; } };
  const myPin = room => readPins()[hostKind() + ':' + room] || null;
  function savePin(room, h, pin) { try { const all = readPins(); all[hostKind() + ':' + room] = { h, ...(pin ? { p: pin } : {}), t: Date.now() };
    localStorage.setItem(HOST_PINS, JSON.stringify(Object.fromEntries(Object.entries(all).sort((a, b) => (b[1].t || 0) - (a[1].t || 0)).slice(0, 30)))); } catch (e) {} }
  const pinFails = () => { try { return JSON.parse(sessionStorage.getItem('santa-pin-fail')) || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } };
  const setPinFails = v => { try { sessionStorage.setItem('santa-pin-fail', JSON.stringify(v)); } catch (e) {} };
  // mode 'set': trả về PIN mới (null = Thôi). mode 'enter': trả về PIN đúng, 'play' (vào chơi) hoặc null
  function pinModal(o) {
    return new Promise(res => {
      const m = $('pinModal'), inp = $('pinIn'), err = $('pinErr'), set = o.mode === 'set';
      $('pinHead').textContent = t_(set ? 'pinSetHead' : 'pinEnterHead');
      $('pinMsg').innerHTML = set ? esc(t_('pinSetMsg')) : t_('pinEnterMsg', { room: esc(o.room) });
      $('pinOk').textContent = t_(set ? 'pinCreate' : 'pinOpen'); $('pinPlay').classList.toggle('hidden', set);
      inp.type = set ? 'text' : 'password'; inp.value = ''; err.textContent = '';
      const done = v => { m.classList.add('hidden'); inp.oninput = inp.onkeydown = m.onclick = $('pinOk').onclick = $('pinNo').onclick = $('pinPlay').onclick = null; res(v); };
      const ok = () => {
        const v = inp.value;
        if (!/^\d{4}$/.test(v)) { err.textContent = t_('pinBad'); inp.focus(); return; }
        if (set) return done(v);
        const f = pinFails(), wait = f.until - Date.now();
        if (wait > 0) { err.textContent = t_('pinWait', { s: Math.ceil(wait / 1000) }); return; }
        if (pinHash(o.room, v) !== o.hash) { const n = f.n + 1; setPinFails(n >= PIN_TRIES ? { n: 0, until: Date.now() + PIN_LOCK } : { n, until: 0 });
          err.textContent = t_(n >= PIN_TRIES ? 'pinWait' : 'pinWrong', { s: PIN_LOCK / 1000 }); inp.value = ''; inp.focus(); return; }
        setPinFails({ n: 0, until: 0 }); done(v);
      };
      inp.oninput = () => { const v = inp.value.replace(/\D/g, '').slice(0, 4); if (v !== inp.value) inp.value = v; err.textContent = ''; };
      inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) ok(); else if (e.key === 'Escape') done(null); };
      m.onclick = e => { if (e.target === m) done(null); };
      $('pinOk').onclick = ok; $('pinNo').onclick = () => done(null); $('pinPlay').onclick = () => done('play');
      m.classList.remove('hidden'); setTimeout(() => inp.focus(), 60);
    });
  }
  // true = được mở màn hình người dẫn của phòng này. false = đã chuyển đi (vào chơi / trang chủ)
  async function hostPinOk(room) {
    let h, bad = false; try { h = await net.get(room, 'pin'); } catch (e) { bad = true; }
    if (bad) { alert(t_('roomNotFound', { room })); location.replace(location.pathname); return false; } // không đọc được: không cho qua
    if (typeof h !== 'string' || !h) return true; // phòng tạo trước khi có PIN
    const mine = myPin(room); if (mine && mine.h === h) return true;
    if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) { savePin(room, h); return true; } // quản trị viên
    const v = await pinModal({ mode: 'enter', room, hash: h });
    if (v && v !== 'play') { savePin(room, h, v); return true; }
    if (v === 'play') deadLink(room); // vào phòng như người chơi (chọn đội / nhập tên)
    else if (/[?&]host=/.test(location.search)) location.replace(location.pathname);
    else $('resumeBox').classList.remove('hidden');
    return false;
  }

  /* ================= Điều hướng ================= */
  const genCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; };
  /* ================= Trang chủ (Quan): Tạo phòng / Vào phòng bằng mã ================= */
  $('btnCreate').onclick = () => { navPush('games'); homeView('games'); };
  $('btnGamesBack').onclick = navBack;
  const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  $('inCode').oninput = () => { const el = $('inCode'), v = cleanCode(el.value); if (el.value !== v) el.value = v; $('codeErr').textContent = ''; };
  async function joinByCode() {
    const code = cleanCode($('inCode').value); $('codeErr').textContent = '';
    if (!/^[A-Z0-9]{4,6}$/.test(code)) { $('codeErr').textContent = t_(code ? 'codeBad' : 'enterRoom'); $('inCode').focus(); return; }
    $('btnCodeJoin').disabled = true; let g = null;
    try { g = await net.get(code, 'game'); } catch (e) {}
    $('btnCodeJoin').disabled = false;
    if (!g) { $('codeErr').textContent = t_('roomNotFound', { room: code }); $('inCode').select(); return; }
    if (await isClosed(code)) { $('codeErr').textContent = t_('roomClosed', { room: code }); forgetRoom(code); $('inCode').select(); return; }
    navPush('chooser', '?join=' + code); openChooser(code);
  }
  $('btnCodeJoin').onclick = joinByCode;
  const showRecent = () => paintRecent($('recentBox'), '', code => { $('inCode').value = code; joinByCode(); });
  $('inCode').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) joinByCode(); };
  // "Bạn là 🐧 Minh · ✏️ Đổi": tên đã lưu trên máy này, đổi được bất cứ lúc nào
  function paintMe() { const p = loadProfile(), el = $('meLine'); el.classList.toggle('hidden', !p); if (!p) return;
    el.innerHTML = `<span>${esc(t_('meIs', { who: (p.av ? p.av + ' ' : '') + p.name }))}</span> <button type="button" class="linkBtn" id="btnMe">${esc(t_('meEdit'))}</button>`;
    $('btnMe').onclick = openProfile; }
  function openProfile() { const p = loadProfile() || {}, m = $('profileModal'), close = () => { m.classList.add('hidden'); $('profileBody').innerHTML = ''; };
    profileUI($('profileBody'), { head: t_('profTitle'), btn: t_('save'), name: p.name, av: p.av, cancel: close, submit: (v, a) => { saveProfile(v, a); close(); paintMe(); } });
    m.classList.remove('hidden'); }
  paintMe(); window.addEventListener('langchange', paintMe);

  /* ---- Chọn trò chơi: mỗi trò một ô (biểu tượng, tên, mô tả, số người, ❤️ lượt thích, 🎮 lượt chơi) ----
     Thêm trò mới: thêm một dòng vào GAMES (+ chữ playX / descX / whoX trong js/i18n.js) */
  const GAMES = [
    { p: 'hall', ico: '🙈', badge: '👏', grp: 'hall', name: 'playHall', desc: 'descHall', who: 'whoHall', bg: 'linear-gradient(135deg,#ff6b6b,#ffb443)' },
    { p: 'online', ico: '🙈', badge: '🌐', grp: 'online', name: 'playOnline', desc: 'descOnline', who: 'whoOnline', bg: 'linear-gradient(135deg,#4f7cff,#9b6bff)' },
    { p: 'chain', ico: '🔁', badge: '✏️', grp: 'online', name: 'playChain', desc: 'descChain', who: 'whoChain', bg: 'linear-gradient(135deg,#16a36a,#7bd88f)' },
    { p: 'activity', ico: '🃏', badge: '🏆', grp: 'online', name: 'playAct', desc: 'descAct', who: 'whoAct', bg: 'linear-gradient(135deg,#a259ff,#ff6fb5)' },
  ];
  const noEmoji = s => String(s).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
  let gStats = null, gStatsOff = null;
  const getLiked = () => { try { return JSON.parse(localStorage.getItem('santa-liked')) || []; } catch (e) { return []; } };
  const fmtN = n => Number(n || 0).toLocaleString(I18N.lang);
  function renderGames() {
    if (!gStatsOff) gStatsOff = net.onStats(v => { gStats = v || {}; if (!$('gamesCard').classList.contains('hidden')) renderGames(); });
    const liked = getLiked();
    $('gameGrid').innerHTML = GAMES.map(g => { const st = (gStats || {})[g.p] || {}, plays = st.plays || 0, likes = st.likes || 0, on = liked.includes(g.p);
      return `<div class="gTile" role="button" tabindex="0" data-p="${g.p}" style="--g:${g.bg}">` +
        `<div class="gIco" aria-hidden="true"><span>${g.ico}</span><i>${g.badge}</i></div>` +
        `<div class="gInfo"><div class="gGrp ${g.grp}">${esc(t_(g.grp === 'hall' ? 'grpHall' : 'grpOnline'))}</div><b class="gName">${esc(noEmoji(t_(g.name)))}</b><p class="gDesc">${esc(t_(g.desc))}</p>` +
        `<div class="gMeta"><span class="gWho">${esc(t_(g.who))}</span>` +
        `<span class="gPlays">${gStats === null ? '' : plays ? esc(t_('gPlays', { n: fmtN(plays) })) : esc(t_('gNew'))}</span>` +
        `<button type="button" class="gLike${on ? ' on' : ''}" aria-pressed="${on}" title="${esc(t_('gLike'))}">${on ? '❤️' : '🤍'} <span>${fmtN(likes)}</span></button></div></div></div>`; }).join('');
  }
  function countPlay(p) { net.bumpStat(p, 'plays', 1).catch(() => {}); }
  $('gameGrid').onclick = e => {
    const lk = e.target.closest('.gLike'), tile = e.target.closest('.gTile'); if (!tile) return;
    const p = tile.dataset.p;
    if (lk) { // ❤️ thích / bỏ thích (mỗi máy một lần, nhớ trong localStorage)
      const liked = getLiked(), on = !liked.includes(p), d = on ? 1 : -1;
      try { localStorage.setItem('santa-liked', JSON.stringify(on ? [...liked, p] : liked.filter(x => x !== p))); } catch (er) {}
      gStats = gStats || {}; gStats[p] = { ...(gStats[p] || {}), likes: Math.max(0, ((gStats[p] || {}).likes || 0) + d) }; renderGames();
      net.bumpStat(p, 'likes', d).catch(() => {}); return; }
    pinModal({ mode: 'set' }).then(pin => { if (pin) startHost(genCode(), false, false, p, pin); }); // 🔒 đặt PIN trước (FEAT-06), rồi = tạo phòng với trò đó, rồi đến phần thiết lập phòng
  };
  $('gameGrid').onkeydown = e => { const tile = e.target.classList.contains('gTile') && e.target; if (tile && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tile.click(); } };
  window.addEventListener('langchange', () => { if (!$('gamesCard').classList.contains('hidden')) renderGames(); });

  const SWAP = params.get('swap'); // từ QR "Vào lại" trên máy C
  const joinWith = async force => {
    const room = $('inRoom').value.trim().toUpperCase(), team = document.querySelector('input[name=team]:checked').value;
    if (!room) return $('joinErr').textContent = t_('enterRoom');
    $('teamBusy').classList.add('hidden');
    const guide = (document.querySelector('input[name=role]:checked') || {}).value === 'guide';
    try { if (isSolo(await net.get(room, 'game'))) { history.replaceState(history.state, '', `?join=${room}`); return openChooser(room); } } catch (e) {} // Tam sao thất bản: nhập tên
    try { $('joinErr').textContent = ''; await (guide ? startGuide(room, team) : startPlayer(room, team, undefined, force)); }
    catch (e) { if (e.busy) $('teamBusy').classList.remove('hidden'); else $('joinErr').textContent = e.message; }
  };
  $('btnJoin').onclick = () => joinWith(SWAP || false);
  // Rời trang quản trị / album: dừng tự tải lại, bỏ album đang xem
  navLeft = cur => { if (cur === 'admin') clearInterval(admTimer); if (cur === 'album') album = null; };
  // Back / Forward của trình duyệt (và nút ⬅ trong app): hiện lại màn hình của mục lịch sử
  window.addEventListener('popstate', e => {
    if (navUndo) { navUndo = false; return; }
    const cur = curScreen(), st = e.state || {}, leaving = navLeaving; navLeaving = false;
    if (cur.startsWith('host') || cur === 'player' || cur === 'guide') { // đang ở phòng chơi: tải lại trang trước cho sạch listener
      if (!leaving && leaveGuard && !leaveGuard()) { navUndo = true; history.go(1); return; } // bấm Huỷ: ở lại
      leaveGuard = null; location.reload(); return;
    }
    navLeft(cur);
    if (st.scr === 'settings' || st.scr === 'help') { if (st.scr === 'settings') renderSettings(); else renderHelp(); show(st.scr); }
    else if (st.scr === 'admin') { if (sessionStorage.getItem('santa-admin') === ADMIN_HASH) openAdmin(); else location.reload(); }
    else if (st.scr === 'join') { show('home'); showJoin(); }
    else if (st.scr === 'games') { show('home'); homeView('games'); }
    else if (!st.scr && !location.search.replace(/^\?/, '').split('&').some(kv => /^(admin|album|watch|host|room|join)=/.test(kv))) { hideJoin(); show('home'); }
    else location.reload(); // album, phòng chơi, link có tham số: mở lại như lúc đầu
  });
  let noAuto = false; try { noAuto = !!sessionStorage.getItem('santa-noauto'); sessionStorage.removeItem('santa-noauto'); } catch (e) {}
  if (params.get('admin')) askAdmin();
  else if (params.get('album')) openAlbum(params.get('album').toUpperCase().replace(/[^A-Z0-9]/g, ''), params.get('s'));
  else if (params.get('join')) {
    const room = params.get('join').toUpperCase().replace(/[^A-Z0-9]/g, ''), as = params.get('as'), tok = params.get('swap');
    let replaced = null; try { replaced = sessionStorage.getItem('santa-replaced'); sessionStorage.removeItem('santa-replaced'); } catch (e) {}
    const msg = m => { $('joinErr').textContent = m; };
    if (as && tok) { // QR "📱 Vào lại" của một người chơi: nhận lại chỗ cũ rồi vào phòng như lúc tải lại trang
      history.replaceState(history.state, '', location.search.replace(/[?&](as|swap)=[^&]*/g, '').replace(/^&/, '?') || location.pathname);
      claimSlot(room, as, tok).then(ok => { if (ok) noAuto = false; openChooser(room); if (!ok) msg(t_('rjUsed')); }).catch(e => { openChooser(room); msg(e.message); });
    } else { openChooser(room); if (replaced === room) msg(t_('rjReplaced')); }
  }
  else if (params.get('watch')) startHost(params.get('watch').toUpperCase(), true, true);
  else if (params.get('host')) startHost(params.get('host').toUpperCase(), true);
  else if (params.get('room')) {
    $('inRoom').value = params.get('room').toUpperCase();
    const t = params.get('team'), okT = ALL_TEAMS.includes(t); if (okT) document.querySelector(`input[name=team][value=${t}]`).checked = true;
    const asGuide = params.get('role') === 'guide'; if (asGuide) document.querySelector('input[name=role][value=guide]').checked = true;
    if (okT) { // vào bằng QR / link: chỉ chào, không cần sửa mã phòng và đội
      const room = params.get('room').toUpperCase();
      let tms = null;
      const showWelcome = () => { $('welcome').innerHTML = t_(asGuide ? 'welcomeGuide' : 'welcome', { room: esc(room), team: `<span class="t${t}">${esc(teamName(tms, t))}</span>` }); };
      net.get(room, 'teams').then(v => { tms = v; showWelcome(); }).catch(() => {});
      $('joinCard').classList.add('fromLink'); $('welcome').classList.remove('hidden'); showWelcome();
      window.addEventListener('langchange', showWelcome);
    }
    if (okT && await roomGone(params.get('room').toUpperCase())) deadLink(params.get('room').toUpperCase()); // link đội đã lưu của phòng đã đóng / không còn
    else if (noAuto) {} // vừa bấm ⬅ trên bảng vẽ: không tự vào lại phòng
    else if (params.get('auto') && okT) $('btnJoin').click();
    else if (okT) { // vào bằng QR: tự vào phòng sau 10 giây, có đếm lùi
      let left = 10; const box = $('autoJoin'); box.classList.remove('hidden');
      const tick = () => { box.innerHTML = t_('autoJoin', { s: `<b>${left}</b>` }); };
      tick(); window.addEventListener('langchange', tick);
      const iv = setInterval(() => {
        if (document.body.dataset.screen && document.body.dataset.screen !== 'home') { clearInterval(iv); return; }
        left--; tick();
        if (left <= 0) { clearInterval(iv); box.classList.add('hidden'); $('btnJoin').click(); }
      }, 1000);
      $('btnJoin').addEventListener('click', () => { clearInterval(iv); box.classList.add('hidden'); });
    }
  }
  else if (history.state && history.state.scr === 'join') showJoin(); // tải lại / quay lại trang "Vào phòng"
  else if (history.state && history.state.scr === 'games') { homeView('games'); showResume(); showRecent(); }
  else { showResume(); showRecent(); }
})();
