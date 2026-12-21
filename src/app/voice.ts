/* ---- Activity: tả bằng lời thay vì vẽ (Quan) ----
   Rút thẻ xong, người chơi chọn ✏️ Vẽ hoặc 🎤 Tả bằng lời (turn.mode = 'voice'; tắt được ở phòng chờ: game.voice = false).
   Người tả ghi từng đoạn: act/t<n>/v/<k> = {voice, dur, at}; act/t<n>/rec = {at} trong lúc đang ghi.
   Mọi máy (trừ người tả và khán giả) tự phát đoạn mới; chạm vào một đoạn (.avClip) để nghe lại. AVP.src: mã đoạn -> data URL,
   nên đáp án / album cũng dùng chung nút .avClip mà không nhét tiếng vào HTML. */
/* Nhạc nền (Quan, làm sau): chỗ để tắt nhạc khi cần nghe tiếng nói. bgmMute(lý do, bật/tắt) giữ danh sách lý do;
   nhạc nền sau này chỉ cần nghe sự kiện 'santa-bgm' (detail.mute) hoặc hỏi window.santaBgmMuted() trước khi phát. */
const BGM_WHY = new Set();
function bgmMute(why: any, on: any) {
  const was = BGM_WHY.size > 0;
  on ? BGM_WHY.add(why) : BGM_WHY.delete(why);
  const now = BGM_WHY.size > 0;
  if (now !== was) window.dispatchEvent(new CustomEvent('santa-bgm', { detail: { mute: now, why: [...BGM_WHY] } }));
}
window.santaBgmMuted = () => BGM_WHY.size > 0;
const AVP: any = {
  key: '',
  offs: [],
  list: [],
  rec: null,
  seen: new Set(),
  since: 0,
  cbs: {},
  autos: {},
  src: {},
  q: [],
  cur: null,
  audio: new Audio(),
};
// iPad chỉ cho phát tiếng sau một lần chạm: lần chạm đầu phát một tiếng im lặng để "mở khoá"
document.addEventListener(
  'pointerdown',
  () => {
    if (!AVP.cur) {
      AVP.audio.src = SILENT_WAV;
      AVP.audio.play().catch(() => {});
    }
  },
  { capture: true, once: true },
);
// đang phát: đoạn đó hiện ⏸, nút ⏹ Dừng nghe hiện ra (Quan: nghe nửa chừng đã đoán ra thì dừng được ngay)
const avMark = () => {
  const on = !!AVP.cur && !AVP.audio.paused;
  document.querySelectorAll('.avClip').forEach((b: any) => {
    const me = on && b.dataset.k === AVP.cur;
    b.classList.toggle('on', me);
    const i = b.querySelector('.avPl');
    if (i) i.textContent = me ? '⏸' : '▶';
  });
  document.querySelectorAll('.avStop').forEach((b) => b.classList.toggle('hidden', !on));
};
function avStop() {
  AVP.q = [];
  if (AVP.cur) {
    AVP.audio.pause();
    AVP.cur = null;
  }
  avMark();
}
function avPlay(k: any) {
  const s = AVP.src[k];
  if (!s) return;
  AVP.cur = k;
  AVP.audio.src = s;
  AVP.audio.play().catch(() => {
    AVP.cur = null;
    avMark();
  });
  avMark();
}
function avQueue(ks: any) {
  AVP.q.push(...ks);
  if (!AVP.cur || AVP.audio.paused) avPlay(AVP.q.shift());
}
AVP.audio.addEventListener('ended', () => {
  AVP.cur = null;
  const nx = AVP.q.shift();
  if (nx) avPlay(nx);
  else avMark();
});
['play', 'pause'].forEach((ev) => AVP.audio.addEventListener(ev, avMark));
document.addEventListener('click', (e) => {
  if ((e.target as any).closest('.avStop')) {
    e.preventDefault();
    return avStop();
  }
  const b = (e.target as any).closest('.avClip');
  if (!b) return;
  e.preventDefault();
  AVP.q = [];
  if (AVP.cur === b.dataset.k && !AVP.audio.paused) AVP.audio.pause();
  else avPlay(b.dataset.k);
});
/* ---- Activity: nghe trực tiếp khi người tả đang nói (Quan) ----
   Trong lúc ghi âm, người tả gửi tiếng nói từng mẩu LIVE_MS: PCM LIVE_SR Hz nén μ-law (1 byte / mẫu), base64,
   vào act/t<n>/sc/<sid> = {at, p<số thứ tự>: mẩu, end: số mẩu}. Người đoán và máy C phát ngay bằng Web Audio (đệm ~0,3 giây cho đều).
   Đoạn hoàn chỉnh (MediaRecorder) vẫn gửi vào act/t<n>/v/<k> kèm sid khi ghi xong, để nghe lại / đáp án / album;
   máy đã nghe trực tiếp đoạn đó thì không tự phát lại. Máy chưa mở khoá loa / vào giữa chừng thì phát đoạn hoàn chỉnh như trước. */
const LIVE_SR = 12000,
  LIVE_MS = 300;
const LIVE: any = { ctx: null, next: {}, heard: new Set(), t: 0, srcs: [] };
const liveCtx = () => {
  if (!LIVE.ctx)
    try {
      LIVE.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {}
  return LIVE.ctx;
};
// iPad / Chrome chỉ cho Web Audio chạy sau một lần chạm
document.addEventListener(
  'pointerdown',
  () => {
    const c: any = liveCtx();
    if (c && c.state !== 'running') c.resume().catch(() => {});
  },
  { capture: true },
);
const liveOn = () => !!LIVE.ctx && (LIVE.ctx as any).state === 'running';
function muEnc(v: any) {
  let x = Math.max(-32635, Math.min(32635, Math.round(v * 32767)));
  const sign = x < 0 ? 0x80 : 0;
  if (x < 0) x = -x;
  x += 0x84;
  let e = 7;
  for (let m = 0x4000; !(x & m) && e > 0; m >>= 1) e--;
  return ~(sign | (e << 4) | ((x >> (e + 3)) & 0x0f)) & 0xff;
}
const MU_DEC = new Float32Array(256).map((_, u) => {
  u = ~u & 0xff;
  const x = (((u & 0x0f) << 3) + 0x84) << ((u >> 4) & 7);
  return (u & 0x80 ? 0x84 - x : x - 0x84) / 32768;
});
// hạ tần số mẫu (trung bình các mẫu trong mỗi khoảng) rồi nén μ-law
function liveEnc(rate: any) {
  const r = rate / LIVE_SR,
    out: any = [];
  let acc = 0,
    n = 0,
    pos = 0;
  return {
    add(f: any) {
      for (let i = 0; i < f.length; i++) {
        acc += f[i];
        n++;
        if (++pos >= r) {
          pos -= r;
          out.push(muEnc(acc / n));
          acc = 0;
          n = 0;
        }
      }
    },
    take() {
      if (!out.length) return '';
      let s = '';
      for (let i = 0; i < out.length; i += 4096) s += String.fromCharCode.apply(null, out.slice(i, i + 4096));
      out.length = 0;
      return btoa(s);
    },
  };
}
function livePlay(b64: any) {
  const c: any = LIVE.ctx,
    bin = atob(b64),
    n = bin.length;
  if (!c || !n) return;
  const len = Math.max(1, Math.round((n * c.sampleRate) / LIVE_SR)),
    buf = c.createBuffer(1, len, c.sampleRate),
    d = buf.getChannelData(0),
    k = (n - 1) / Math.max(1, len - 1);
  for (let i = 0; i < len; i++) {
    const p = i * k,
      j = p | 0,
      a = MU_DEC[bin.charCodeAt(j)],
      b = MU_DEC[bin.charCodeAt(Math.min(n - 1, j + 1))];
    d[i] = a + (b - a) * (p - j);
  }
  const s = c.createBufferSource();
  s.buffer = buf;
  s.connect(c.destination);
  if (LIVE.t < c.currentTime + 0.05) LIVE.t = c.currentTime + 0.3; // bắt đầu / bị trễ: đệm lại 0,3 giây
  s.start(LIVE.t);
  LIVE.t += buf.duration;
  LIVE.srcs.push(s);
  s.onended = () => {
    LIVE.srcs = LIVE.srcs.filter((x: any) => x !== s);
  };
}
function liveStop() {
  LIVE.srcs.forEach((s: any) => {
    try {
      s.stop();
    } catch (e) {}
  });
  LIVE.srcs = [];
  LIVE.next = {};
  LIVE.heard = new Set();
  LIVE.t = 0;
}
// act/t<n>/sc đổi: phát các mẩu mới theo thứ tự. Luồng đã bắt đầu trước khi máy này theo dõi (hoặc máy không tự phát) thì bỏ qua
function liveFeed(v: any, play: any) {
  for (const [sid, s] of Object.entries(v || {})) {
    if (!s || typeof s !== 'object') continue;
    if (!(sid in LIVE.next)) {
      const ok = play && liveOn() && ((s as any).at || 0) > AVP.since;
      (LIVE.next as any)[sid] = ok ? 0 : Infinity;
      if (ok) LIVE.heard.add(sid);
    }
    while ((s as any)['p' + (LIVE.next as any)[sid]] != null) {
      if (play && liveOn()) livePlay((s as any)['p' + (LIVE.next as any)[sid]]);
      (LIVE.next as any)[sid]++;
    }
  }
}
// theo dõi các đoạn tả của lượt đang chơi; who = tên chỗ gọi (máy C và bảng vẽ chạy kèm có thể cùng gọi), auto() = máy này có tự phát không
function actVoiceSync(room: any, g: any, who: any, auto: any, cb: any) {
  AVP.cbs[who] = cb;
  AVP.autos[who] = auto;
  const t = (g && g.turn) || {},
    tk = room + ':' + ((g && g.gameId) || '') + ':' + (t.n || '');
  // lượt khác: bỏ các đoạn tả / câu trả lời bằng giọng nói của lượt cũ (data URL đến ~900 KB mỗi đoạn; trước đây giữ mãi cả buổi chơi)
  if (tk !== AVP.tk) {
    AVP.tk = tk;
    for (const k of Object.keys(AVP.src))
      if ((k.startsWith('v:') || k.startsWith('g:')) && k !== AVP.cur) delete AVP.src[k];
  }
  const key = isAct(g) && g.phase === 'act' && t.mode === 'voice' && t.n ? room + ':' + g.gameId + ':' + t.n : '';
  // 🙋 có người đang nói đáp án: tắt tiếng tả để cả phòng nghe rõ
  if (key && t.buzz && AVP.cur && AVP.cur.startsWith('v:')) avStop();
  if (key === AVP.key) return;
  AVP.key = key;
  AVP.offs.forEach((f: any) => f());
  AVP.offs = [];
  AVP.list = [];
  AVP.rec = null;
  AVP.q = [];
  AVP.seen = new Set();
  AVP.since = net.now() - 4000;
  if (AVP.cur && AVP.cur.startsWith('v:')) {
    AVP.audio.pause();
    AVP.cur = null;
  }
  liveStop();
  bgmMute('actVoice', !!key); // lượt tả bằng lời: tắt nhạc nền trên mọi máy
  if (!key) return;
  const fire = () =>
    Object.values(AVP.cbs as Record<string, any>).forEach((f) => {
      try {
        f();
      } catch (e) {
        console.warn('voice', e);
      }
    });
  AVP.offs.push(
    net.on(room, `act/t${t.n}/v`, (v: any) => {
      AVP.list = Object.entries(v || {})
        .filter(([, m]) => m && (m as any).voice)
        .map(([k, m]) => ({ k: 'v:' + k, ...(m as any) }))
        .sort((a, b) => (a.at || 0) - (b.at || 0));
      const fresh: any = [],
        play = Object.values(AVP.autos as Record<string, any>).some((f) => f && f());
      AVP.list.forEach((m: any) => {
        AVP.src[m.k] = m.voice;
        if (!AVP.seen.has(m.k)) {
          AVP.seen.add(m.k);
          if (play && (m.at || 0) > AVP.since && !(m.sid && LIVE.heard.has(m.sid))) fresh.push(m.k);
        }
      });
      if (fresh.length) avQueue(fresh);
      fire();
    }),
  );
  AVP.offs.push(
    net.on(room, `act/t${t.n}/rec`, (v: any) => {
      AVP.rec = v || null;
      fire();
    }),
  );
  AVP.offs.push(
    net.on(room, `act/t${t.n}/sc`, (v: any) =>
      liveFeed(
        v,
        Object.values(AVP.autos as Record<string, any>).some((f) => f && f()),
      ),
    ),
  );
}
const avClipHtml = (m: any, i: any) =>
  `<button type="button" class="avClip" data-k="${esc(m.k)}"><i class="avPl">▶</i> ${i + 1} · ${Math.max(1, Math.round(m.dur || 1))}s</button>`;
// các đoạn tả của một lượt đã xong (đáp án, album): đăng ký vào AVP.src theo khoá pre:i
const avClipsOf = (pre: any, list: any) =>
  (list || [])
    .filter((m: any) => m && m.voice)
    .map((m: any, i: any) => {
      const k = pre + ':' + i;
      AVP.src[k] = m.voice;
      return avClipHtml({ ...m, k }, i);
    })
    .join('');
const avList = (v: any) =>
  Object.values(v || {})
    .filter((m: any) => m && m.voice)
    .sort((a: any, b: any) => (a.at || 0) - (b.at || 0))
    .map((m: any) => ({ voice: m.voice, dur: m.dur || null, at: m.at || null }));
// được / không được khi tả bằng lời (Quan): thay cho bảng vẽ, người tả cần biết luật
const actDoDont = () =>
  `<div class="avRules"><div class="avDo"><b>${esc(t_('actDoT'))}</b><ul>${(t_('actDoL') || []).map((x: any) => `<li>${esc(x)}</li>`).join('')}</ul></div>` +
  `<div class="avDont"><b>${esc(t_('actDontT'))}</b><ul>${(t_('actDontL') || []).map((x: any) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
const micOk = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
// Loại thẻ Activity (Quan, FEAT-09): game.draw = false -> chỉ thẻ tả bằng lời; game.voice = false -> chỉ thẻ vẽ; cả hai -> người rút thẻ chọn.
// Cả hai đều tắt thì không cho bắt đầu (phòng cũ không có draw: vẫn là thẻ vẽ)
const actDescOnly = (g: any) => !!g && g.draw === false && g.voice !== false;
const actMixed = (g: any) => !!g && g.draw !== false && g.voice !== false;
const actCardsOk = (c: any) => !c || c.draw !== false || c.voice !== false;
const actModeOf = (g: any, v: any) =>
  actDescOnly(g) || (v && typeof v === 'object' && v.m === 'voice' && g.voice !== false) ? 'voice' : null;
// giữa màn hình người đoán / máy C: avatar người tả nhấp nháy khi đang nói + các đoạn đã gửi
function actVoiceStage(g: any, t: any) {
  const rec: any = !!AVP.rec && net.now() - (AVP.rec.at || 0) < 75000,
    nm = chName(g, t.drawer) + hostTagT(g, t.drawer);
  const clips = AVP.list.map(avClipHtml).join('');
  return (
    `<div class="avStage${rec ? ' rec' : ''}"><div class="avSpk" style="--c:${chColor(g, t.drawer)}"><i></i><i></i><span>${esc(chAv(g, t.drawer))}</span><b class="avMic">🎙️</b></div>` +
    `<div class="avEq" aria-hidden="true">${'<u></u>'.repeat(7)}</div>` +
    `<div class="avCap">${esc(t_(rec ? 'actSpeaking' : AVP.list.length ? 'actListen' : 'actWaitVoice', { name: nm }))}</div>` +
    (clips
      ? `<div class="avClips">${clips}</div><button type="button" class="avStop hidden">${esc(t_('actStop'))}</button>`
      : '') +
    '</div>'
  );
}
let net: any;
$('logoSvg').innerHTML = Santa.logo();
