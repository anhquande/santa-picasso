const $ = (id: string): any => document.getElementById(id);
const show = (id: any) => {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('hidden', s.id !== id));
  document.body.dataset.screen = id;
  UI.setScreen(id); // màn hình đã chuyển sang React (src/game/screens/)
  setTitle();
  placeLang(id);
};
// Chọn ngôn ngữ ở thanh menu; bảng vẽ, máy gợi ý và màn chờ có nút riêng ở thanh trên (src/ui/LanguageSwitch.tsx)
let sideLang: any = null;
function placeLang(id: any) {
  sideLang = sideLang || $('sideBottom').querySelector('#langSwitch');
  if (['player', 'guide', 'wait'].includes(id)) return sideLang.remove();
  if (sideLang.isConnected) return;
  $('sideBottom').appendChild(sideLang);
  sideLang.querySelectorAll('button').forEach((b: any) => b.classList.toggle('on', b.dataset.lang === I18N.lang));
}
// Tiêu đề tab trình duyệt theo từng màn hình (chỉ trang chủ ghi "Santa Picasso")
function setTitle() {
  const id = document.body.dataset.screen || 'home',
    g = (x: any) => (document.getElementById(x) || {}).textContent || '';
  const rn = (document.querySelector('.rNum') || {}).textContent || '',
    p: any = {
      room: id === 'album' ? new URLSearchParams(location.search).get('album') : g('roomCode'),
      r: rn,
      team: g(id === 'guide' ? 'gTeam' : 'pTeam'),
    };
  const chP = document.body.classList.contains('chainP') && (id === 'player' || id === 'guide' || id === 'wait');
  if (chP) p.team = UI.playerLabel() || g('pTeam');
  const key = chP
    ? 'ttlChainP'
    : {
        hostAct: 'ttlAct',
        hostChain: 'ttlChain',
        hostStory: 'ttlStory',
        hostLobby: 'ttlLobby',
        hostDraw: 'ttlDraw',
        hostReveal: 'ttlReveal',
        hostResult: g('btnNextRound') === I18N.t('playAgain') ? 'ttlFinal' : 'ttlResult',
        settings: 'ttlSettings',
        help: 'ttlHelp',
        player: 'ttlPlayer',
        guide: 'ttlGuide',
        admin: 'ttlAdmin',
        album: 'ttlAlbum',
      }[id];
  const t = key ? I18N.t(key, p) : I18N.t('title');
  const full = (document.body.classList.contains('spectator') ? '👀 ' : '') + t;
  if (document.title !== full) document.title = full;
}
setInterval(setTitle, 1000);
window.addEventListener('langchange', setTitle);
const fmt = (ms: any) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const t_ = I18N.t;
const isMobile = () =>
  /iPad|iPhone|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
// Trò và vai trò của phòng đang ở (ghi mỗi khi nhận game), cho hộp "cách chơi" mở từ nút ❓ trong phòng (src/game/dialogs/GameInfoDialog.tsx)
const setHelpCtx = (g: any, role: any) => UI.setRoomInfo({ play: (g && g.play) || 'hall', role });
// Nút ❓ trên thanh menu: trong phòng = cách chơi trò này; ở trang chủ / cài đặt = trang hướng dẫn chung
const ROOM_SCREENS = [
  'hostLobby',
  'hostDraw',
  'hostReveal',
  'hostResult',
  'hostChain',
  'hostStory',
  'hostAct',
  'player',
  'guide',
  'wait',
];
const roomHelp: any = () => {
  if (!UI.getRoomInfo() || !ROOM_SCREENS.includes(document.body.dataset.screen!)) return false;
  UI.gameInfo();
  return true;
};
// Tách emoji đầu tên đội (avatar) khỏi phần chữ: "☃️ Jolly Snowmen" -> ['☃️', 'Jolly Snowmen']
const splitAvatar = (s: any) => {
  const m = String(s).match(
    /^(\p{Extended_Pictographic}(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u,
  );
  return m ? [m[1], m[2]] : ['', String(s)];
};
// 2–4 đội: A, B, C, D. Số đội nằm ở game.teamCount (mặc định 2)
const ALL_TEAMS = ['A', 'B', 'C', 'D'];
const nTeams = (g: any) => Math.min(4, Math.max(2, (g && g.teamCount) || 2));
const teamsOf = (g: any) => ALL_TEAMS.slice(0, nTeams(g));
const zeroScores = (n: any) => Object.fromEntries(ALL_TEAMS.slice(0, n).map((t) => [t, 0]));
// Thứ tự chấm lượt r: xoay vòng để mỗi lượt một đội khác lên trước
const revealSeq = (g: any, r: any) => {
  const T = teamsOf(g),
    k = (r - 1) % T.length;
  return T.slice(k).concat(T.slice(0, k));
};
// Đội có số cao nhất; nếu tất cả bằng nhau thì là hoà (không ai được điểm)
const topTeams = (T: any, val: any) => {
  const mx = Math.max(...T.map(val));
  const w = T.filter((t: any) => val(t) === mx);
  return w.length === T.length ? [] : w;
};
// Tổng tiếng vỗ tay của một đội qua mọi lượt đã chơi (results có thể là mảng khi Firebase thấy key số)
const totalClaps = (results: any, t: any) =>
  Object.values(results || {}).reduce((s, x: any) => s + ((x && x[t] && x[t].claps) || 0), 0);
// Chế độ chơi: tại hội trường (mặc định, game.play trống) hoặc online (game.play = 'online'): mỗi đội 1 máy vẽ + máy gợi ý
const isOnline = (g: any) => !!g && g.play === 'online';
const guideCount = (tm: any) =>
  Object.entries((tm && tm.guides) || {}).filter(([id, v]) => v === true && !isBlk(id)).length; // 🚫 máy gợi ý bị chặn không tính
const teamName = (teams: any, t: any) => {
  const x = teams && teams[t];
  return (x && x.name) || (x && x.nameIdx != null ? I18N.teamNameAt(x.nameIdx) : t_('team') + ' ' + t);
};
I18N.mount();
const params = new URLSearchParams(location.search);
// Kênh quảng bá (?ref=tiktok, ?ref=final ...): nhớ trong phiên, ghi vào rooms/<room>/ref khi tạo phòng để biết người tổ chức đến từ đâu
const REF = (() => {
  try {
    const r = (params.get('ref') || '').replace(/[^\w-]/g, '').slice(0, 24);
    if (r) sessionStorage.setItem('santaRef', r);
    return r || sessionStorage.getItem('santaRef') || '';
  } catch (e) {
    return '';
  }
})();
// Trang chính thức: dấu trên poster/PDF và nút "Tổ chức ván của bạn" cho người chơi
const SITE = 'santa-picasso.web.app',
  SITE_URL = 'https://' + SITE + '/';
const esc = (x: any) =>
  String(x).replace(
    /[&<>"]/g,
    (c) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }) as Record<string, string>)[c],
  );
// 0,05 giây im lặng (WAV 8 kHz): dùng để "mở khoá" loa trên iPad ở lần chạm đầu tiên
const SILENT_WAV = (() => {
  const n = 400,
    b = new Uint8Array(44 + n),
    v = new DataView(b.buffer),
    w = (o: any, s: any) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  w(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, 'data');
  v.setUint32(40, n, true);
  b.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
})();
const imgSrc = (u: any) => (typeof u === 'string' && /^data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+$/.test(u) ? u : ''); // chỉ nhận ảnh data URL (dữ liệu do máy khác ghi)
// Activity: người vẽ thả emoji (Quan). Chỉ emoji, không gõ chữ, để không lộ đáp án.
// Lưu cùng chỗ với lượt đoán: act/t<n>/g/<k> = {by, emo, at} (không có text nên không bao giờ bị chấm là đoán đúng)
// Nhóm tuổi của thẻ (Quan, FEAT-03): 4 = 4–6, 7 = 7–9, 10 = 10–12, 13 = 13–15, 16 = 16+. Mỗi từ có a = nhóm nhỏ nhất hợp với nó
// (b = nhóm lớn nhất, chỉ khi bộ từ ghi khoảng "4-9"); từ hợp với mọi nhóm từ a đến b (không có b = đến 16+).
// Chủ phòng chọn một hoặc nhiều nhóm (game.age = [4, 7, …], null / không có = mọi nhóm) -> chỉ chia từ hợp với ít nhất một nhóm đã chọn.
// Lọc xong còn ít hơn ACT_AGE_MIN từ thì bỏ lọc, để trò chơi không hết thẻ. Số tuổi cũ (3 / 6 / 9 / 12) được đổi sang nhóm chứa nó.
const ACT_AGE_GROUPS = [4, 7, 10, 13, 16],
  ACT_AGE_MIN = 9;
const ageGrp = (n: any) => ACT_AGE_GROUPS.filter((a) => a <= n).pop() || ACT_AGE_GROUPS[0];
const ageHi = (g: any) => {
  const i = ACT_AGE_GROUPS.indexOf(g);
  return i >= 0 && i < ACT_AGE_GROUPS.length - 1 ? ACT_AGE_GROUPS[i + 1] - 1 : null;
};
const ageLbl = (g: any) => (ageHi(g) ? `${g}–${ageHi(g)}` : `${g}+`);
// danh sách nhóm đã chọn -> null khi không lọc (không chọn gì, chọn tất cả, hoặc giá trị cũ dạng số)
const ageSel = (v: any) => {
  if (!Array.isArray(v)) return null;
  const l = ACT_AGE_GROUPS.filter((g) => v.map(Number).includes(g));
  return l.length && l.length < ACT_AGE_GROUPS.length ? l : null;
};
const actAgeOk = (sel: any, a: any, b: any) => {
  sel = ageSel(sel);
  if (!sel || !a) return true;
  const lo = ageGrp(+a),
    hi = b ? ageGrp(+b) : Infinity;
  return sel.some((g: any) => g >= lo && g <= hi);
};
const actBankN = (b: any) => [1, 2, 3].reduce((n, p) => n + (b[p] || []).length, 0);
const ACT_EMOS = ['💩', '🤡', '🙈', '🤪', '💀', '🐔', '😜', '🎉', '😤', '😱'];
UI.setScreen('home'); // hiện ngay khi có chữ; UI.setConnected() (main.ts) khi đã nối cơ sở dữ liệu
