/* ---- Activity: so đáp án (bỏ dấu, chữ hoa, mạo từ / loại từ ở đầu) ---- */
const ACT_ART =
  /^(a|an|the|der|die|das|den|ein|eine|einen|le|la|les|l|un|une|des|du|con|cai|chiec|qua|cay|mot|nhung|cac)\s+/;
const actNorm = (s: any) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^.*$/, (b) => {
      const c = b.replace(ACT_ART, '');
      return c.length >= 2 ? c : b;
    })
    .replace(/(.{3,})s$/, '$1'); // "cái ô": giữ "cai o", không còn mỗi "o"
// Cùng một từ trong mọi ngôn ngữ (ACT_WORDS[lang][mức][i] là cùng một nghĩa), dùng khi so đáp án và gợi ý cho người vẽ
function actTrans(p: any, i: any) {
  const W = window.ACT_WORDS || {},
    x: any = {};
  for (const l of Object.keys(W)) {
    const w = W[l] && W[l][p] && W[l][p][i];
    if (w) x[l] = w;
  }
  return x;
}
// mọi cách viết được tính là đúng: từ trên thẻ + bản dịch (thẻ cũ không có x thì chỉ có từ trên thẻ)
const actForms = (e: any) => [e.w, ...Object.values(e.x || {})].join('|');
// từ trên thẻ bằng ngôn ngữ của máy này, nếu khác từ trên thẻ (để người vẽ hiểu từ khi phòng chơi bằng ngôn ngữ khác)
// từ của thẻ theo từng ngôn ngữ (dạng hiển thị, trước "|"): {lang: word}; lang = ngôn ngữ của ván (từ w)
const actWx = (e: any, lang: any) => {
  const m: any = {};
  for (const [l, w] of Object.entries((e && e.x) || {})) if (w) m[l] = String(w).split('|')[0];
  if (e && e.w) m[lang || 'en'] = String(e.w).split('|')[0];
  return m;
};
// Quan: ngôn ngữ đang chọn trên máy này in to và đậm (trên thẻ và trong đáp án); các ngôn ngữ khác in nhỏ bên dưới.
// Không có bản dịch cho ngôn ngữ này (danh sách từ riêng thiếu) thì dùng từ của ván (fb, ngôn ngữ lang).
function actWordParts(m: any, fb: any, lang: any) {
  const cur = I18N.lang,
    ml = m[cur] ? cur : lang,
    main = m[cur] || fb || m[lang] || '?';
  const others = Object.entries(m).filter(([l, w]) => l !== ml && w);
  return { main, ml, sub: others.map(([l, w]) => `<i>${esc(l.toUpperCase())}</i> ${esc(w)}`).join(' · ') };
}
const actLocal = (e: any) => {
  const t = e && e.x && e.x[I18N.lang],
    d = t && t.split('|')[0];
  return d && actNorm(d) !== actNorm(e.w.split('|')[0]) ? d : '';
};
// Gợi ý dần (Quan): bậc 0 = chưa có, 1 = chủ đề (sau 1/3 thời gian), 2 = thêm câu gợi ý (sau 2/3). Mỗi bậc bớt 1 điểm, ít nhất còn 1.
// ACT_HINTS cùng thứ tự với ACT_WORDS, câu gợi ý theo ngôn ngữ của ván (game.lang), chủ đề dịch theo ngôn ngữ từng máy.
function actHintOf(lang: any, cur: any) {
  if (cur.h) {
    // bộ từ riêng: lời giải thích bằng ngôn ngữ của ván, đáp án trong đó được che đi
    const d = cur.h.tip || {},
      tip = d[lang] || d.en || Object.values(d)[0] || null,
      tips: any = {};
    for (const l in d) if (d[l]) tips[l] = actMask(d[l], actForms(cur));
    return {
      cat: cur.h.cat || null,
      tip: tip && actMask(tip, actForms(cur)),
      tips: Object.keys(tips).length ? tips : null,
    };
  }
  const w = cur.w,
    p = cur.p,
    H = window.ACT_HINTS,
    bank = ((window.ACT_WORDS || {})[lang] || window.ACT_WORDS.en)[p] || [],
    i = bank.indexOf(w);
  if (!H || i < 0 || !H.cat[p]) return null;
  // các danh sách cùng thứ tự ở mọi ngôn ngữ: lấy câu gợi ý của mọi ngôn ngữ để mỗi máy hiện theo ngôn ngữ đang chọn
  const tips: any = {};
  for (const l in H) if (l !== 'cat' && H[l] && H[l][p] && H[l][p][i]) tips[l] = H[l][p][i];
  return {
    cat: H.cat[p][i],
    tip: ((H[lang] || H.en)[p] || [])[i] || null,
    tips: Object.keys(tips).length ? tips : null,
  };
}
// câu gợi ý theo ngôn ngữ đang chọn của máy này (Quan); ván cũ chỉ có t.tip (ngôn ngữ của ván)
const actTipText = (t: any) => (t.tips && t.tips[I18N.lang]) || t.tip || '';
const actHintPts = (p: any, st: any) => Math.max(1, (p || 1) - (st || 0));
// Điểm người đoán (Quan): trọn điểm thẻ nếu đúng trong ACT_FULL_MS đầu, sau đó giảm dần tuyến tính tới hết giờ, ít nhất 1.
// Gợi ý dần (game.hints) vẫn hạ trần điểm này (t.pts). Không bao giờ hơn điểm thẻ (= điểm người vẽ).
const ACT_FULL_MS = 15000;
// Lượt tả bằng lời (Quan): đồng hồ điểm chỉ chạy từ lúc người tả gửi đoạn đầu tiên (v0; Infinity = chưa gửi gì -> trọn điểm),
// khoảng giảm dần là phần thời gian còn lại tính từ lúc đó.
function actGuessPts(g: any, t: any, at: any, card: any, v0: any) {
  const left = t.paused ? t.remain || 0 : (t.endsAt || 0) - at;
  const el = v0 != null ? Math.max(0, at - v0) : (g.tDraw || 90) * 1000 - left,
    total = v0 != null ? left + el : (g.tDraw || 90) * 1000;
  const byTime = el <= ACT_FULL_MS ? card : Math.ceil((card * Math.max(0, left)) / Math.max(1, total - ACT_FULL_MS));
  return Math.max(1, Math.min(card, byTime, t.pts || card));
}
function actHintStage(g: any, t: any, now: any) {
  if (!g.hints || t.state !== 'draw') return 0;
  const tot = (g.tDraw || 90) * 1000,
    el = tot - (t.paused ? t.remain || 0 : t.endsAt - now);
  return el >= (tot * 2) / 3 ? 2 : el >= tot / 3 ? 1 : 0;
}
// chủ đề: khoá actCats (kho có sẵn), chữ tự do hoặc {en, vi, ...} theo ngôn ngữ từng máy (bộ từ riêng)
const actCatName = (c: any) =>
  c && typeof c === 'object'
    ? c[I18N.lang] || c.en || Object.values(c)[0] || '?'
    : (t_('actCats') || {})[c] || c || '?';
// che đáp án (mọi cách viết, mọi ngôn ngữ) trong lời giải thích của bộ từ riêng
function actMask(tip: any, forms: any) {
  const fs = [
    ...new Set(
      String(forms)
        .split('|')
        .map((f) => f.trim())
        .filter((f) => f.length >= 2),
    ),
  ].sort((a, b) => b.length - a.length);
  let out = tip;
  for (const f of fs)
    out = out.replace(
      new RegExp('(?<![\\p{L}\\p{N}])' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'giu'),
      '…',
    );
  return out;
}
const actHintHtml = (t: any) =>
  !t.hint
    ? ''
    : [
        t.cat ? `💡 ${esc(t_('actCatL'))}: <b>${esc(actCatName(t.cat))}</b>` : '',
        t.hint >= 2 && actTipText(t)
          ? `<span class="actTip">${t.cat ? ' · ' : '💡 '}${esc(t_('actTipL'))}: <b>${esc(actTipText(t))}</b></span>`
          : '',
      ].join('');
// Đoán đúng (Quan): người thắng đã gõ chữ gì, và chữ đó khớp với đáp án ở ngôn ngữ nào (đáp án đa ngôn ngữ).
// got = {text, lang, form} — lang/form = null khi người vẽ tự chấm đúng mà không lượt đoán nào khớp (hand: true).
function actGot(guesses: any, by: any, cur: any, lang0: any) {
  const said = (guesses || []).some((g: any) => g.by === by && g.voice);
  const mine = (guesses || []).filter((g: any) => g.by === by && g.text);
  if (!mine.length) return said ? { voice: true } : null;
  const langs = cur ? [[lang0 || 'en', cur.w], ...Object.entries(cur.x || {}).filter(([l]) => l !== lang0)] : [];
  for (let i = mine.length - 1; i >= 0; i--) {
    const hit = langs.find(([, f]) => actMatch(mine[i].text, f));
    if (hit) return { text: mine[i].text, lang: hit[0], form: String(hit[1]).split('|')[0] };
  }
  return said ? { voice: true } : { text: mine[mine.length - 1].text, lang: null, form: null, hand: true };
}
const LANG_FLAG: any = { vi: '🇻🇳', en: '🇬🇧', de: '🇩🇪', fr: '🇫🇷' };
// dòng "Minh gõ “cat” ✅ khớp với 🇬🇧 Tiếng Anh: cat"
function actGotHtml(g: any, who: any, got: any) {
  if (got && got.voice)
    return `<div class="actGot"><span class="actGotM">🙋🗣️ ${esc(t_('bzGot', { name: who }))}</span></div>`;
  if (!got || !got.text) return '';
  const ln = (t_('langNames') || {})[got.lang] || got.lang;
  return (
    `<div class="actGot"><span class="actGotQ">${esc(t_('actTyped', { name: who }))} <b>“${esc(got.text)}”</b></span>` +
    (got.lang
      ? `<span class="actGotM">✅ ${esc(t_('actMatches'))} ${LANG_FLAG[got.lang] || '🌍'} ${esc(ln)}: <b>${esc(got.form || '')}</b></span>`
      : `<span class="actGotM">✋ ${esc(t_('actByHand'))}</span>`) +
    '</div>'
  );
}
// Chấm đáp án (Quan): câu gõ chứa trọn đáp án là đúng ("giày trượt băng", "đôi giày trượt băng" đều đúng với "trượt băng").
// So sau actNorm (không hoa/thường, không dấu, bỏ mạo từ), bỏ hết khoảng trắng. Đáp án ngắn (< ACT_SUB chữ) phải là cả một từ
// trong câu gõ, để "cá" / "mắt" không khớp nhầm với "cái ca" / "mặt trời".
const ACT_SUB = 4;
const ACT_BZ_BAN = 10000; // 🙋 trả lời sai: chờ 10 giây mới được bấm lại
function actMatch(guess: any, word: any) {
  const n = actNorm(guess);
  if (n.length < 2) return false;
  const g = ' ' + n + ' ',
    gs = n.replace(/ /g, '');
  return String(word)
    .split('|')
    .some((w) => {
      const a = actNorm(w),
        as = a.replace(/ /g, '');
      if (!as) return false;
      return as.length >= ACT_SUB ? gs.includes(as) : n === a || g.includes(' ' + a + ' ');
    });
}

/* ---- Activity: hoạt ảnh rút thẻ (Quan): hai chồng bài, một bàn tay rút một thẻ, thẻ bay ra giữa rồi lật lên.
   mode 'deal' = người vẽ (thẻ lật ra 3 từ), 'wait' = máy C / người đoán (thẻ úp, chờ chọn), 'reveal' = vừa chọn xong (thẻ lật ra số điểm, rồi mờ dần).
   Hai chồng (Quan): trái "Thẻ mới" (úp, số thẻ còn lại t.left), luôn rút từ đây; phải "Đã dùng" (ngửa, mờ hơn, xếp lệch) = thẻ đã đổi / đã vẽ,
   chỉ để xem: chạm vào thì mở danh sách (#pileModal). Đổi thẻ (t.redraw): thẻ cũ trượt sang chồng phải (prev = mặt thẻ cũ, chỉ máy người vẽ có), rồi rút thẻ mới. */
let cardLogo = '';
function cardScene(mode: any, t: any, front: any, cls = '', prev = '') {
  const r = (t && t.redraw) || 0,
    left = t && t.left != null ? t.left : null;
  // mặt sau thẻ = logo ông già Noel của trò chơi (Quan), cả thẻ đang rút lẫn thẻ trên cùng của chồng "Thẻ mới"
  const logo = cardLogo || (cardLogo = Santa.logo());
  const lbl = (k: any, n: any) => `<span class="cdLbl">${esc(t_(k))}${n != null ? ` <b>${n}</b>` : ''}</span>`;
  const deck = `<div class="cdDeck" data-side="L"${mode === 'deal' ? ` role="button" title="${esc(t_('actRedrawTip'))}"` : ''}><i class="cdPat"></i><i class="cdPat"></i><i class="cdPat"><b class="cdLogo">${logo}</b></i>${lbl('pileNew', left)}</div>`;
  // chồng "Đã dùng": nội dung do paintPiles() vẽ (đổi theo act/pile mà không dựng lại cảnh, để hoạt ảnh không chạy lại)
  const used = `<div class="cdUsed" role="button" title="${esc(t_('pileTip'))}"><div class="cdUsedIn"></div>${lbl('pileUsed', '')}</div>`;
  const out = r ? `<div class="cdOut${prev ? ' big' : ''}">${prev || pileFace({}, 0)}</div>` : '';
  return (
    `<div class="cd cd-${mode} fromL ${r ? 'redo' : ''} ${cls}" data-r="${r}"><div class="cdDecks">${deck}${used}</div>${out}` +
    `<div class="cdMove"><div class="cdCard"><div class="cdIn"><div class="cdFace cdBack cdPat"><span class="cdLogo">${logo}</span></div><div class="cdFace cdFront">${front}</div></div></div>` +
    `<div class="cdHand" aria-hidden="true">🤚</div></div></div>`
  );
}
// mặt thẻ của người vẽ: 3 từ (cấp 1–3), kèm từ đó ở các ngôn ngữ khác; btn = chọn được (thẻ đang rút), không thì chỉ để xem (thẻ cũ trượt đi)
function actCardFront(c: any, lang: any, btn: any) {
  const tag = btn ? 'button' : 'div';
  return `<div class="cdHead">🎄 ACTIVITY 🎄</div><div class="actCard">${c
    .map((x: any, i: any) => {
      const w = actWordParts(actWx(x, lang), String(x.w).split('|')[0], lang);
      return `<${tag} class="actPick lv${x.p}" data-i="${i}" style="--k:${i}"><em>${'⭐'.repeat(x.p)}${ageTag(x.a, x.b)}</em><b lang="${w.ml}">${esc(w.main)}</b>${w.sub ? `<small>${w.sub}</small>` : ''}<span>+${x.p}</span></${tag}>`;
    })
    .join('')}</div><div class="cdFoot">❄️ ⛄ 🍬 🎁 ❄️</div>`;
}
// chồng "Đã dùng" của phòng đang xem (act/pile), cũ trước; getGame = ván đang hiện (tên người chơi trong danh sách)
let actPile: any = [],
  actPileRoom: any = null,
  actPileOff: any = null,
  actPileG = {},
  actPileGet = () => ({});
function watchPile(net: any, room: any, getGame: any) {
  if (getGame) actPileGet = getGame;
  if (actPileRoom === room) return;
  if (actPileOff) actPileOff();
  actPileRoom = room;
  actPileOff = net.on(room, 'act/pile', (v: any) => {
    actPile = Object.values(v || {})
      .filter((e: any) => e && Array.isArray(e.c))
      .sort((a: any, b: any) => (a.at || 0) - (b.at || 0));
    paintPiles();
    if (!$('pileModal').classList.contains('hidden')) renderPile();
  });
}
// mặt ngửa nhỏ của một thẻ đã dùng: 3 vạch màu theo cấp (chữ quá nhỏ để đọc; xem chi tiết trong danh sách)
const pileFace = (e: any, i: any) =>
  `<i class="cdPf${e.st === 'play' ? ' play' : ''}" style="--i:${i}"><em>🎄</em>${[1, 2, 3].map((p) => `<u class="lv${p}${e.c && e.pick != null && e.c[e.pick] && e.c[e.pick].p === p ? ' on' : ''}"></u>`).join('')}</i>`;
const pileFaces = () => {
  const l: any = actPile.slice(-3);
  return l.length ? l.map((e: any, i: any) => pileFace(e, i - l.length + 3)).join('') : '<i class="cdPf none"></i>';
};
// vẽ chồng "Đã dùng" vào mọi cảnh rút thẻ đang hiện; gọi sau khi chèn cảnh và khi act/pile đổi
function paintPiles() {
  const sig: any =
    actPile.length +
    ':' +
    actPile
      .slice(-3)
      .map((e: any) => e.n + '.' + e.k + e.st)
      .join(',');
  document.querySelectorAll('.cdUsed').forEach((u: any) => {
    if (u.dataset.sig === sig) return;
    u.dataset.sig = sig;
    u.querySelector('.cdUsedIn').innerHTML = pileFaces();
    u.querySelector('.cdLbl b').textContent = actPile.length;
    u.classList.toggle('empty', !actPile.length);
  });
}
// danh sách thẻ đã dùng: mới nhất trước; từ đã vẽ được tô đậm (lượt đang vẽ chưa có trong chồng nên không lộ đáp án)
function renderPile() {
  const g: any = actPileG,
    l: any = actPile.slice().reverse();
  $('pileList').innerHTML = l.length
    ? l
        .map(
          (e: any) =>
            `<div class="pileRow ${e.st}"><div class="pileH"><b>${esc(t_('pileTurn', { n: e.n }))}</b>${e.by && g.names ? ` · ${esc(chAvName(g, e.by))}` : ''}<span>${esc(t_(e.st === 'play' ? (e.mode === 'voice' ? (e.miss ? 'pileVoiceMiss' : 'pileVoice') : e.miss ? 'pileMiss' : 'pilePlay') : 'pileSkip'))}</span></div>` +
            `<div class="pileW">${e.c.map((x: any, i: any) => `<span class="lv${x.p}${e.st === 'play' && i === e.pick ? ' on' : ''}"><em>${'⭐'.repeat(x.p)}</em>${esc(String(x.w).split('|')[0])}${ageTag(x.a, x.b)}</span>`).join('')}</div></div>`,
        )
        .join('')
    : `<p class="pileEmpty">${esc(t_('pileEmpty'))}</p>`;
}
function openPile(g: any) {
  actPileG = g || {};
  renderPile();
  $('pileModal').classList.remove('hidden');
  $('pileList').scrollTop = 0;
}
document.addEventListener(
  'click',
  (e) => {
    if ((e.target as any).closest('.cdUsed')) {
      e.stopPropagation();
      openPile(actPileGet());
    }
  },
  true,
);
$('pileClose').onclick = () => $('pileModal').classList.add('hidden');
$('pileModal').onclick = (e: any) => {
  if (e.target === $('pileModal')) $('pileModal').classList.add('hidden');
};
window.addEventListener('langchange', () => {
  if (!$('pileModal').classList.contains('hidden')) renderPile();
});
// vừa chọn thẻ (3 giây đầu của lượt vẽ): hiện thẻ lật ra số điểm
const actFresh: any = (t: any) => t.state === 'draw' && !!t.pickAt && net.now() - t.pickAt < 3000;
// thu nhỏ cảnh rút thẻ cho vừa khung (điện thoại, màn hình thấp); h, w = chỗ còn trống
function cdFit(box: any, h: any, w: any) {
  const cd = box.querySelector('.cd');
  if (!cd) return;
  cd.style.zoom = '';
  const z = Math.min(1, h / cd.offsetHeight, w / cd.offsetWidth);
  if (z < 1) cd.style.zoom = Math.max(0.3, z).toFixed(3);
}
const cardPtsFace = (p: any) =>
  `<div class="cdPtsFace lv${p}"><div class="cdStars">${'⭐'.repeat(p)}</div><b>+${p}</b><small>${esc(t_('actPtsL', { n: p }))}</small></div>`;

/* ---- Máy người chơi (Activity): người vẽ lật thẻ và vẽ trên bảng vẽ; người khác xem tranh trực tiếp và gõ đáp án ---- */
// embed = {back()}: chạy kèm trong trang máy C khi chủ phòng cũng chơi (Quan). Máy C tự ghi players/<id> + presence, tự hiện bàn cờ;
// phần này chỉ hiện bảng vẽ khi đến lượt chủ phòng vẽ (chọn thẻ + vẽ), xong lượt thì gọi embed.back()
/* ---- Màn chờ trước khi chủ phòng bấm Bắt đầu (Activity / Tam sao thất bản) ----
   Quan: trước đây người chơi chỉ thấy bảng vẽ trống và không hiểu chuyện gì. Màn này vui cho trẻ con: tuyết rơi, ông già Noel nhảy,
   mỗi vài giây một trò hề (tuần lộc trượt ngã, người tuyết tan chảy, Noel "pủm" 💨…), avatar mọi người nhảy nhót, chạm vào là làm trò */
const WAIT_GAGS = ['dance', 'slip', 'melt', 'toot', 'gift', 'sneeze'];
const WV: any = { built: false, gag: -1, timer: null, sig: '', say: null };
function waitGag(k?: any) {
  const st = $('wStage');
  if (!st) return;
  st.classList.remove(...WAIT_GAGS.map((g) => 'g-' + g));
  void st.offsetWidth; // chạy lại hoạt ảnh từ đầu
  if (k === undefined) {
    const bag = WAIT_GAGS.filter((g, i) => i !== WV.gag);
    k = bag[Math.floor(Math.random() * bag.length)];
  }
  WV.gag = WAIT_GAGS.indexOf(k);
  st.classList.add('g-' + k);
  const say = $('wSay'),
    txt = (t_('waitGags') || {})[k] || '';
  say.textContent = txt;
  say.classList.remove('pop');
  void say.offsetWidth;
  say.classList.add('pop');
}
// một avatar ngẫu nhiên (hoặc avatar được chạm) làm trò: xoay, nhảy, bẹp, lắc, kèm câu nói ngớ ngẩn
function waitPoke(el?: any) {
  const all = [...document.querySelectorAll('#wPlayers .wP')];
  el = el || all[Math.floor(Math.random() * all.length)];
  if (!el) return;
  const moves = ['spin', 'jump', 'squash', 'shake', 'flip'],
    words = t_('waitSilly') || [];
  el.classList.remove(...moves.map((m) => 'm-' + m));
  void el.offsetWidth;
  el.classList.add('m-' + moves[Math.floor(Math.random() * moves.length)]);
  const b = el.querySelector('.wPSay');
  if (b && words.length) {
    b.textContent = words[Math.floor(Math.random() * words.length)];
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
  }
}
function waitBuild() {
  if (WV.built) return;
  WV.built = true;
  // bông tuyết: vị trí, cỡ, tốc độ ngẫu nhiên, chỉ dựng một lần
  $('wait').querySelector('.wSnow').innerHTML = Array.from(
    { length: 34 },
    () =>
      `<i style="left:${(Math.random() * 100).toFixed(1)}%;font-size:${(10 + Math.random() * 18).toFixed(0)}px;animation-duration:${(6 + Math.random() * 8).toFixed(1)}s,${(2 + Math.random() * 3).toFixed(1)}s;animation-delay:-${(Math.random() * 12).toFixed(1)}s,-${(Math.random() * 3).toFixed(1)}s">❄</i>`,
  ).join('');
  $('wSanta').innerHTML = Santa.logo();
  // chạm ông già Noel: "Hô hô hô!" rồi một trò hề mới
  $('wSanta').onclick = () => {
    const s = $('wSanta');
    s.classList.remove('boing');
    void s.offsetWidth;
    s.classList.add('boing');
    const say = $('wSay');
    say.textContent = t_('waitHoHo');
    say.classList.remove('pop');
    void say.offsetWidth;
    say.classList.add('pop');
    clearTimeout(WV.say);
    WV.say = setTimeout(() => waitGag(), 1400);
  };
  $('wPlayers').addEventListener('click', (e: any) => {
    const p = e.target.closest('.wP');
    if (p) waitPoke(p);
  });
  $('wBack').onclick = () => $('gBack').onclick && $('gBack').onclick();
  $('wHelp').onclick = roomHelp;
  window.addEventListener('langchange', () => {
    WV.sig = '';
    if (curScreen() !== 'wait' || !WV.last) return;
    (waitView as any)(...WV.last);
    waitGag(WAIT_GAGS[WV.gag] || 'dance');
  });
}
function waitView(room: any, game: any, players: any, me: any, name: any, av: any, min: any) {
  waitBuild();
  WV.last = [room, game, players, me, name, av, min];
  if (curScreen() !== 'wait') {
    show('wait');
    setTimeout(() => waitGag('dance'), 300);
  }
  // người đã vào phòng, theo thứ tự vào; chủ phòng cũng chơi thì có "(chủ phòng)"
  const list = Object.entries(players || {})
    .filter(([id, x]) => x && (x as any).name && ((x as any).online || id === me))
    .sort((a, b) => ((a[1] as any).at || 0) - ((b[1] as any).at || 0));
  const n = list.filter(([id]) => !isBlk(id)).length; // 🚫 người bị chặn không tính
  const html = list
    .map(
      ([id, x], i) =>
        `<button class="wP${id === me ? ' me' : ''}${isBlk(id) ? ' blk' : ''}" style="--c:${CH_COLORS[i % CH_COLORS.length]};--d:${((i * 0.23) % 1.4).toFixed(2)}s"><span class="wPSay"></span><span class="wPAv">${esc((x as any).av || [...(x as any).name][0] || '?')}</span><b>${esc((x as any).name)}${isBlk(id) ? ' 🚫' : ''}</b>${(x as any).host || id === me ? `<i class="wTag">${esc([(x as any).host && t_('hostTag'), id === me && t_('waitMe')].filter(Boolean).join(' · '))}</i>` : ''}</button>`,
    )
    .join('');
  const sig: any =
    html +
    '|' +
    I18N.lang +
    '|' +
    room +
    name +
    av +
    n +
    (curRef && curRef.hostAway() ? '|lead' : '') +
    (isBlk(me) ? '|blk' : '');
  if (sig === WV.sig) return;
  WV.sig = sig;
  setRoomChip(room);
  $('wRoom').innerHTML = t_('waitRoom', { room: esc(room) }) + ' <i class="rcSw">🔁</i>';
  $('wHi').innerHTML = t_('waitHi', { name: `${av ? esc(av) + ' ' : ''}${esc(name)}` });
  $('wBlk').textContent = t_('blkWait');
  $('wBlk').classList.toggle('hidden', !isBlk(me));
  // Máy chủ phòng không có mặt và máy này đang làm trọng tài: người chơi tự bấm Bắt đầu (Quan: máy host chỉ để tạo phòng)
  const lead: any = !!(curRef && curRef.hostAway()),
    on = list.filter(([id, x]) => (x as any).online && !isBlk(id)).length;
  $('wWaitT').textContent = t_(lead ? 'waitNoHost' : 'waitHost');
  $('wStart').classList.toggle('hidden', !lead);
  $('wStart').disabled = on < min || (isAct(game) && !actCardsOk(game.cfg));
  $('wStart').onclick = () => {
    if (!curRef || !curRef.hostAway()) return;
    $('wStart').disabled = true;
    (isChain(game) ? curRef.startChain() : curRef.startAct())
      .catch((e: any) => console.warn('start', e))
      .finally(() => {
        $('wStart').disabled = false;
      });
  };
  $('wCount').innerHTML =
    t_('waitCount', { n }) + ' · ' + (n < min ? t_('waitNeed', { k: min - n }) : t_('waitEnough'));
  $('wCount').classList.toggle('ok', n >= min);
  const box = $('wPlayers'),
    old = new Map([...box.querySelectorAll('.wP')].map((el) => [el.querySelector('b').textContent, el]));
  box.innerHTML = html;
  // người mới vào: nhảy vào sân khấu
  if (old.size)
    box.querySelectorAll('.wP').forEach((el: any) => {
      if (!old.has(el.querySelector('b').textContent)) el.classList.add('new');
    });
  if (!WV.timer)
    WV.timer = setInterval(() => {
      if (curScreen() !== 'wait' || document.hidden) return;
      WV.tick = (WV.tick || 0) + 1;
      if (WV.tick % 2) waitGag();
      else waitPoke();
    }, 2600);
}

async function startAct(room: any, name: any, av: any, embed?: any) {
  if (!embed) {
    const game0: any = await net.get(room, 'game');
    if (!game0) throw new Error(t_('roomNotFound', { room }));
    await assertOpen(room);
    await uniqueTabId();
    await guardSlot(room, DEVICE_ID);
    const old: any = (await net.get(room, `players/${DEVICE_ID}`)) || {};
    name =
      String(name || old.name || '')
        .trim()
        .slice(0, 20) || '?';
    await checkName(room, DEVICE_ID, name, old);
    av = AVATARS.includes(av) ? av : AVATARS.includes(old.av) ? old.av : null;
    await net.update(room, `players/${DEVICE_ID}`, { name, at: old.at || net.now(), av });
    try {
      localStorage.setItem('santa-name', name);
      if (av) localStorage.setItem('santa-av', av);
    } catch (e) {}
    (history.state && history.state.scr === 'chain' ? navSet : navPush)('chain', `?join=${room}`);
    const stopP: any = net.presence(room, `players/${DEVICE_ID}/online`);
    watchSlot(room, DEVICE_ID, () => stopP);
    answerPing(room, DEVICE_ID);
    savePid(room, DEVICE_ID, myGen(room));
    document.body.classList.add('chainP', 'actP');
    $('roomCode').textContent = room;
    show('player');
    setRoomChip(room);
  } else document.body.classList.add('actHost');
  const me = DEVICE_ID;
  $('guide').classList.add('act');
  wakeLock();
  const { board, finishSticker, fit, resetTools } = setupBoardUI();
  const pc = pChatUI(fit);
  let game: any = {},
    players: any = {},
    turnN: any = null,
    turnK: any = null,
    offs: any = [],
    card: any = null,
    guesses: any = [],
    myKey: any = null,
    streamDirty = false,
    sentImg: any = null,
    listSig = '',
    ask: any = null,
    streamV: any = null,
    ansAct: any = null,
    ansOff: any = null,
    comp: any = null;
  if (!embed) {
    leaveGuard = () => {
      const ok = game.phase !== 'act' || !(game.ring || []).includes(me) || confirm(t_('leaveChain'));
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
    $('actAlbum').onclick = () => window.open(albumUrl(room, game.archive), '_blank');
  }
  // chỉ vẽ lại khi nội dung đổi, để hoạt ảnh rút thẻ không bị chạy lại ở mỗi lần cập nhật
  const overlay = (html: any) => {
    $('pOverlay').classList.toggle('hidden', !html);
    if (html && $('pMsg').dataset.h !== html) {
      $('pMsg').dataset.h = html;
      $('pMsg').innerHTML = html;
    }
  };
  const setI18n = (el: any, key: any, p?: any) => {
    el.dataset.i18n = key;
    el.textContent = t_(key, p);
  };
  setI18n($('pChat').querySelector('.chatTitle'), 'actGuesses');
  setI18n($('gChat').querySelector('.chatTitle'), 'actGuesses');
  setI18n($('gRole'), 'actRoleGuess');
  $('gText').dataset.i18nPh = 'actGuessPh';
  $('gText').placeholder = t_('actGuessPh');
  const T = () => game.turn || {};
  const iDraw = () => game.phase === 'act' && T().drawer === me;
  // 🚫 bị chặn, hoặc vừa được bỏ chặn trong lượt này (chơi lại từ lượt sau)
  const actBench = () =>
    !embed && game.phase === 'act' && (game.ring || []).includes(me) && (isBlk(me) || (T().out || []).includes(me));
  function sync() {
    const n = game.phase === 'act' && T().n ? T().n : null;
    // khoá theo ván + lượt + vai (Quan, playtest 20.12): cùng số lượt ở ván khác, hoặc người vẽ của lượt đổi sau khi máy này đã theo dõi
    // (hai trọng tài cùng mở lượt, máy ngủ rồi thức dậy), thì vẫn phải nghe lại thẻ; trước đây người vẽ kẹt ở '⏳' cho tới khi tải lại trang
    const k = n ? `${game.gameId || ''}:${n}:${iDraw() ? 'd' : 'g'}` : null;
    if (k === turnK) return;
    turnK = k;
    turnN = n;
    offs.forEach((f: any) => f());
    offs = [];
    card = null;
    guesses = [];
    listSig = '';
    streamV = null;
    $('gModel').dataset.img = '';
    if (!n) return;
    offs.push(
      net.on(room, `act/t${n}/g`, (v: any) => {
        guesses = actGsLive(
          Object.entries(v || {})
            .map(([k, m]) => ({ k, ...(m as any) }))
            .sort((a, b) => (a.at || 0) - (b.at || 0)),
        );
        autoOk();
        render();
        avHear();
      }),
    );
    if (iDraw())
      offs.push(
        net.on(room, `act/t${n}/w`, (v: any) => {
          card = v;
          autoOk();
          render();
        }),
      );
    else
      offs.push(
        net.on(room, 'stream/act', (v: any) => {
          if (v && v.n === turnN) {
            streamV = v;
            $('gModel').dataset.img = imgSrc(v.img);
            render();
          }
        }),
      );
  }
  // Người đoán gõ đúng đáp án: máy người vẽ cũng tự báo "đoán đúng" để vòng kết thúc ngay (máy C vẫn tự chấm như cũ)
  let okSent: any = null;
  function autoOk() {
    const t = T(),
      w: any = card && card.c && t.pick != null && card.c[t.pick];
    if (!iDraw() || t.state !== 'draw' || !w || okSent === game.gameId + ':' + t.n) return;
    const hit: any = guesses.find(
      (g: any) => g.by !== me && (game.ring || []).includes(g.by) && actMatch(g.text, actForms(w)),
    );
    if (!hit) return;
    // máy C thường đã chấm xong trước; chỉ gửi nếu sau 1,5 giây vòng vẫn chưa kết thúc
    okSent = game.gameId + ':' + t.n;
    setTimeout(() => {
      const u = T();
      if (u.n === t.n && u.state === 'draw' && iDraw())
        net.set(room, `act/t${t.n}/cmd`, { k: 'ok', by: hit.by, at: net.now(), auto: true }).catch(() => {});
    }, 1500);
  }
  const setDraw = (on: any) => {
    $('pChat').classList.toggle('hidden', !on);
    $('actWordBar').classList.toggle('hidden', !on);
    $('pEmo').classList.toggle('hidden', !on);
    $('bActOk').classList.toggle('hidden', !on);
    $('bActSkip').classList.toggle('hidden', !on);
    if (!on) ask = null;
    board.enabled = !!on && !T().paused;
    if (!on) finishSticker();
    fit();
  };
  const guessBubbles: any = () =>
    guesses.map((g: any) =>
      g.voice
        ? { k: g.k, voice: g.voice, dur: g.dur, who: chAvName(game, g.by), at: g.at }
        : {
            k: g.k,
            text: g.emo
              ? `${t_('actEmoMe')} ${g.emo}`
              : g.rec
                ? `${chAvName(game, g.by)}: 🎙️ ${t_('actGuessRec')}`
                : `${chAvName(game, g.by)}: ${g.text || ''}`,
            at: g.at,
          },
    );
  // câu trả lời bằng giọng nói mới tới: chỉ máy người vẽ / người tả (người chấm) tự phát, các máy khác chạm để nghe
  const heard = new Set();
  let heardN: any = null;
  function avHear() {
    const t = T();
    if (heardN !== t.n) {
      heardN = t.n;
      heard.clear();
      guesses.forEach((g: any) => {
        if (g.voice && net.now() - (g.at || 0) > 8000) heard.add(g.k);
      });
    }
    const fresh: any = guesses.filter((g: any) => g.voice && !heard.has(g.k));
    fresh.forEach((g: any) => heard.add(g.k));
    if (!fresh.length || !iDraw() || t.state !== 'draw') return;
    if (t.mode === 'voice') {
      if (!(comp && comp.rec)) avQueue(fresh.map((g: any) => 'g:' + g.k));
    } else pc.play(guessBubbles().find((m: any) => m.k === fresh[fresh.length - 1].k));
  }
  // Thanh emoji của người vẽ (Quan): chạm là gửi vào khung đoán, nghỉ 1 giây giữa hai lần để khỏi spam
  $('pEmo').innerHTML = ACT_EMOS.map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('');
  const emoTips = () =>
    $('pEmo')
      .querySelectorAll('button')
      .forEach((b: any) => {
        b.title = (t_('actEmos') || {})[b.dataset.e] || '';
      });
  emoTips();
  $('pEmo').title = t_('actEmoHint');
  let emoAt = 0;
  $('pEmo').onclick = (e: any) => {
    const b = e.target.closest('button[data-e]'),
      t = T();
    if (!b || !iDraw() || t.state !== 'draw') return;
    const at: any = net.now();
    if (at - emoAt < 1000) return;
    emoAt = at;
    b.classList.remove('sent');
    void b.offsetWidth;
    b.classList.add('sent');
    net
      .set(room, `act/t${t.n}/g/${at.toString(36) + Math.random().toString(36).slice(2, 6)}`, {
        by: me,
        emo: b.dataset.e,
        at,
      })
      .catch(() => {});
  };
  // Bàn cờ (giống màn hình máy C, không có nút điều khiển): lúc chờ chọn thẻ, xong lượt, kết thúc, và cho người vào sau khi đã bắt đầu
  function boardView() {
    setDraw(false);
    overlay(null);
    show('hostAct');
    actView(() => {}).render(game, guesses, streamV, { ans: ansAct, me, own: true });
    $('actAlbum').classList.toggle('hidden', !(game.phase === 'final' && game.archive));
    $('actAgain').classList.toggle('hidden', !(game.phase === 'final' && curRef && curRef.hostAway())); // máy chủ phòng tắt: người chơi trọng tài bấm Chơi lại
  }
  // xong lượt: gửi bức vẽ cuối cùng (để lưu album)
  function sendFinal(t: any) {
    const key = game.gameId + ':' + t.n;
    if (myKey === key && sentImg !== key) {
      sentImg = key;
      if (!board.isEmpty()) net.set(room, `act/t${t.n}/img`, board.exportImage()).catch(() => {});
    }
  }
  function render() {
    const p = game.phase,
      t = T(),
      inRing = (game.ring || []).includes(me),
      bench = actBench();
    const desc = !bench && iDraw() && t.mode === 'voice' && t.state === 'draw';
    const gRec = p === 'act' && !iDraw() && t.state === 'draw' && inRing && !bench; // người đoán đang ghi câu trả lời
    $('guide').classList.toggle('actDesc', desc);
    if (!desc && !gRec && comp && comp.rec) comp.stop();
    $('pTeam').textContent = $('gTeam').textContent = (av ? av + ' ' : '') + name;
    $('pTeam').style.color = $('gTeam').style.color = inRing ? chColor(game, me) : '';
    if (embed) {
      // máy C: chỉ lo lượt vẽ của chủ phòng
      if (iDraw() && (t.state === 'card' || t.state === 'draw')) return drawerView(t);
      if (iDraw() && t.state === 'done') sendFinal(t);
      if (['player', 'guide'].includes(document.body.dataset.screen!)) {
        setDraw(false);
        overlay(null);
        embed.back();
      }
      return;
    }
    if (followGame(room, 'act', game)) return; // chủ phòng đã đổi sang trò khác
    if (!p || p === 'lobby') {
      setDraw(false);
      overlay(null);
      waitView(room, game, players, me, name, av, ACT_MIN);
      return;
    }
    if (p === 'final' && !ansOff)
      ansOff = net.on(room, 'act', (v: any) => {
        ansAct = v || {};
        if (game.phase === 'final') render();
      });
    else if (p !== 'final' && ansOff) {
      ansOff();
      ansOff = null;
      ansAct = null;
    }
    if (p === 'final' || !inRing || bench) return boardView(); // 🚫 bị chặn: xem bàn cờ như khán giả
    if (iDraw()) return drawerView(t);
    guessView(t);
  }
  // ---- người vẽ ----
  function drawerView(t: any) {
    show('player');
    const key = game.gameId + ':' + t.n;
    if (myKey !== key) {
      myKey = key;
      resetTools();
      board.clear();
      sentImg = null;
      pc.open();
      pickMode = actDescOnly(game) ? 'voice' : 'draw';
    }
    if (t.state === 'card') {
      setDraw(false);
      const voiceOk = actMixed(game),
        only = actDescOnly(game),
        mOk = micOk();
      // Vẽ hay tả bằng lời (Quan): chọn trước, rồi chạm một từ. Nút đang chọn được tô bằng markMode() để thẻ không phải vẽ lại
      const modes = voiceOk
        ? `<div class="actModes"><span>${esc(t_('actModeQ'))}</span><button type="button" data-m="draw">${esc(t_('actModeDraw'))}</button>` +
          `<button type="button" data-m="voice"${mOk ? '' : ` disabled title="${esc(t_('actModeNoMic'))}"`}>${esc(t_('actModeVoice'))}</button></div>` +
          (mOk ? '' : `<div class="actModeNo">${esc(t_('actModeNoMic'))}</div>`)
        : '';
      overlay(
        !card
          ? '⏳'
          : `<div class="actCardT">${esc(t_(only ? 'actYourTurnD' : voiceOk ? 'actYourTurnV' : 'actYourTurn'))}</div>` +
              modes +
              (only && !mOk ? `<div class="actModeNo">${esc(t_('actDescNoMic'))}</div>` : '') +
              cardScene(
                'deal',
                { n: t.n, redraw: card.k, side: card.side, left: card.left != null ? card.left : t.left },
                actCardFront(card.c, game.lang, true),
                '',
                card.k && card.prev ? actCardFront(card.prev, game.lang, false) : '',
              ) +
              `<div class="actCardH"><b>${esc(t_('actRedrawHint'))}</b><br>${esc(t_('actCardHint'))}<br>${esc(t_('actLangHint'))}</div>`,
      );
      paintPiles();
      markMode();
      return;
    }
    const w: any = card && t.pick != null && card.c[t.pick];
    if (t.state === 'draw' && t.mode === 'voice') return descView(t, w);
    if (t.state === 'draw') {
      setDraw(true);
      $('actWordBar').textContent = w
        ? `🃏 ${actLocal(w) ? `${actLocal(w)} (${w.w.split('|')[0]})` : w.w.split('|')[0]} · ${'⭐'.repeat(t.pts || w.p)}${t.hint && t.cat ? ' · 💡 ' + actCatName(t.cat) : ''}`
        : '';
      const list = guessBubbles(),
        sig = list.map((m: any) => m.k).join(',');
      if (sig !== listSig) {
        listSig = sig;
        pc.set(list.length ? list : [{ k: 'none', text: t_('actNoGuess') }], list.length ? 1 : 0);
      }
      overlay(t.buzz ? bzAskHtml(t) : ask ? askHtml(t) : t.paused ? t_('pausedP') : null);
      return;
    }
    // xong lượt: gửi bức vẽ cuối cùng, rồi xem quân đi trên bàn cờ
    sendFinal(t);
    boardView();
  }
  // Người vẽ tự chấm: "✔ Vẽ xong" -> chọn người đoán đúng; "⏭️ Bỏ qua" -> hỏi lại rồi lộ đáp án, không ai được điểm
  function askHtml(t: any) {
    if (ask === 'skip')
      return `<div class="actAskT">${esc(t_('actSkipQ'))}</div><div class="actAsk"><button class="actAskSkip" data-k="skip">${esc(t_('actSkipBtn'))}</button><button class="actAskNo">${esc(t_(t.mode === 'voice' ? 'actCancelV' : 'actCancel'))}</button></div>`;
    // người đã đoán (mới nhất trước) lên đầu, kèm lượt đoán gần nhất
    const last: any = {};
    guesses.forEach((g: any) => {
      if (!g.rec && !g.emo) last[g.by] = g;
    });
    const ids = (game.ring || [])
      .filter((id: any) => id !== me && !isBlk(id) && !(t.out || []).includes(id))
      .sort((a: any, b: any) => ((last[b] || {}).at || 0) - ((last[a] || {}).at || 0));
    return `<div class="actAskT">${esc(t_('actWhoOk'))}</div><div class="actAsk">${ids.map((id: any) => `<button class="actAskWho" data-k="ok" data-by="${esc(id)}" style="--c:${chColor(game, id)}"><b>✔ ${esc(chAvName(game, id))}</b>${last[id] ? `<span>${last[id].voice ? '🗣️ ' + esc(t_('actSaidIt')) : `“${esc(last[id].text || '')}”`}</span>` : ''}</button>`).join('')}<button class="actAskNo">${esc(t_(t.mode === 'voice' ? 'actCancelV' : 'actCancel'))}</button></div>`;
  }
  // 🙋 có bé giành quyền trả lời: người vẽ nghe bé nói rồi chấm (chủ phòng cũng chấm được trên máy C)
  const bzAskHtml = (t: any) =>
    `<div class="actAskT">🙋 ${esc(t_('bzAnswering', { name: chAvName(game, t.buzz.by) }))}</div><div class="bzQ">${esc(t_('bzJudgeQ'))}</div>` +
    `<div class="actAsk bzBtns"><button class="big green" data-bzk="bzOk">${esc(t_('bzOk'))}</button><button class="big bzNo" data-bzk="bzNo">${esc(t_('bzNo'))}</button></div>`;
  $('pMsg').addEventListener('click', (e: any) => {
    const b = e.target.closest('[data-bzk]'),
      t = T();
    if (!b || !iDraw() || t.state !== 'draw' || !t.buzz) return;
    document.querySelectorAll('[data-bzk]').forEach((x: any) => {
      x.disabled = true;
    });
    net.set(room, `act/t${t.n}/cmd`, { k: b.dataset.bzk, at: net.now() }).catch(() => {});
  });
  const openAsk = (k: any) => {
    const t = T();
    if (!iDraw() || t.state !== 'draw') return;
    finishSticker();
    ask = k;
    render();
  };
  $('bActOk').onclick = () => openAsk('ok');
  $('bActSkip').onclick = () => openAsk('skip');
  const askClick: any = (e: any) => {
    if (!ask) return;
    const b = e.target.closest('button');
    if (!b) return;
    const t = T(),
      k = b.dataset.k;
    ask = null;
    if (k && iDraw() && t.state === 'draw') {
      document.querySelectorAll('.actAsk button').forEach((x: any) => (x.disabled = true));
      net
        .set(room, `act/t${t.n}/cmd`, k === 'ok' ? { k, by: b.dataset.by, at: net.now() } : { k, at: net.now() })
        .catch(() => {});
      return;
    }
    render();
  };
  $('pMsg').addEventListener('click', askClick);
  // người tả (màn #guide): ✔ có người đoán đúng / ⏭️ bỏ qua, rồi cùng hộp hỏi như người vẽ
  $('gModel').addEventListener('click', (e: any) => {
    if (!iDraw() || T().mode !== 'voice') return;
    if (ask) return askClick(e);
    if (e.target.closest('.avOk')) openAsk('ok');
    else if (e.target.closest('.avSkip')) openAsk('skip');
  });
  // chọn ✏️ Vẽ / 🎤 Tả bằng lời trên thẻ
  let pickMode = 'draw';
  const markMode = () =>
    document.querySelectorAll('.actModes button').forEach((b: any) => {
      b.classList.toggle('on', b.dataset.m === pickMode);
      b.setAttribute('aria-pressed', b.dataset.m === pickMode);
    });
  $('pMsg').addEventListener('click', (e: any) => {
    const b = e.target.closest('.actModes button');
    if (!b || b.disabled) return;
    pickMode = b.dataset.m;
    markMode();
  });
  // chạm vào chồng bài: rút thẻ khác (máy C chia thẻ mới); trong lúc chờ thẻ mới thì không chọn được từ trên thẻ cũ
  $('pMsg').addEventListener('click', (e: any) => {
    const d = e.target.closest('.cd-deal:not(.chosen):not(.more) .cdDeck');
    const t = T();
    if (!d || !iDraw() || t.state !== 'card' || !card) return;
    const cd = d.closest('.cd');
    cd.classList.add('more');
    d.classList.add('tapped');
    document.querySelectorAll('.actPick').forEach((x: any) => {
      x.disabled = true;
    });
    net.set(room, `act/t${t.n}/more`, { k: (card.k || 0) + 1, side: d.dataset.side, at: net.now() }).catch(() => {});
    // máy C không trả lời (mất mạng): cho chạm lại sau 6 giây
    setTimeout(() => {
      if (cd.isConnected) {
        cd.classList.remove('more');
        d.classList.remove('tapped');
        document.querySelectorAll('.actPick').forEach((x: any) => {
          x.disabled = false;
        });
      }
    }, 6000);
  });
  $('pMsg').addEventListener('click', (e: any) => {
    const b = e.target.closest('button.actPick');
    const t = T();
    if (!b || b.disabled || !iDraw() || t.state !== 'card') return;
    document.querySelectorAll('button.actPick').forEach((x: any) => {
      x.disabled = true;
      x.classList.toggle('picked', x === b);
      x.classList.toggle('faded', x !== b);
    });
    b.closest('.cd').classList.add('chosen');
    const v =
      actDescOnly(game) || (pickMode === 'voice' && game.voice !== false && micOk())
        ? { i: +b.dataset.i, m: 'voice' }
        : +b.dataset.i;
    setTimeout(() => net.set(room, `act/t${t.n}/pick`, v), 700);
  });
  board.onchange = () => {
    streamDirty = true;
  };
  $('board').addEventListener('pointermove', () => {
    if (board.enabled) streamDirty = true;
  });
  setInterval(() => {
    const t = T();
    if (streamDirty && iDraw() && t.state === 'draw' && !document.hidden) {
      streamDirty = false;
      net.set(room, 'stream/act', { img: board.snapshot(), n: t.n, at: net.now() }).catch(() => {});
    }
    const txt: any =
      game.phase === 'act' && t.state === 'draw'
        ? t.paused
          ? '⏸ ' + fmt(t.remain)
          : '⏱ ' + fmt(t.endsAt - net.now())
        : '';
    $('pTimer').textContent = $('gTimer').textContent = txt;
  }, 700);
  // ---- người tả bằng lời (Quan): màn #guide, bên trái là từ trên thẻ + ✔ / ⏭️, bên phải các đoạn đã gửi + lượt đoán, dưới cùng nút 🎤 ----
  function descView(t: any, w: any) {
    show('guide');
    board.enabled = false;
    setI18n($('gRole'), 'actRoleDesc');
    setI18n($('gModelLbl'), 'actYourWord');
    const word = w ? (actLocal(w) ? `${actLocal(w)} (${w.w.split('|')[0]})` : w.w.split('|')[0]) : '…';
    const model: any = ask
      ? `<div class="avAskBox">${askHtml(t)}</div>`
      : t.paused
        ? `<div class="chPrompt">${t_('pausedP')}</div>`
        : `<div class="avWord"><div class="avLive" aria-hidden="true"><span>🎙️</span><div class="avEq">${'<u></u>'.repeat(7)}</div></div><div class="avWordW lv${w ? w.p : 2}">${esc(word)}</div><div class="avWordS">${'⭐'.repeat(t.pts || (w && w.p) || 1)}${t.hint && t.cat ? ' · 💡 ' + esc(actCatName(t.cat)) : ''}</div>` +
          `<div class="avTip">${esc(t_(micOk() ? 'actDescTip' : 'actDescNoMic'))}</div>${actDoDont()}<div class="actAsk avBtns"><button type="button" class="avOk">${esc(t_('actOkV'))}</button><button type="button" class="avSkip">${esc(t_('actSkipBtn'))}</button></div></div>`;
    if ($('gModel').dataset.h !== model) {
      $('gModel').dataset.h = model;
      $('gModel').innerHTML = model;
    }
    const items: any = [
      ...guesses.map((g: any) => ({ at: g.at, h: actGuessBub(game, g) })),
      ...AVP.list.map((m: any, i: any) => ({ at: m.at, h: `<div class="bub out">${avClipHtml(m, i)}</div>` })),
    ]
      .sort((a, b) => (a.at || 0) - (b.at || 0))
      .map((x) => x.h)
      .join('');
    const log = items || `<div class="chatEmpty">${esc(t_('actNoGuess'))}</div>`;
    if ($('gLog').dataset.h !== log) {
      $('gLog').dataset.h = log;
      $('gLog').innerHTML = log;
      $('gLog').scrollTop = $('gLog').scrollHeight;
    }
    avMark();
    const st = '';
    if ($('gStatus').dataset.h !== st) {
      $('gStatus').dataset.h = st;
      $('gStatus').innerHTML = st;
    }
    $('gChat').classList.remove('off');
    document.querySelectorAll('.gSend input, .gSend button').forEach((b: any) => {
      b.disabled = false;
    });
  }
  // ---- người đoán ----
  function guessView(t: any) {
    if (t.state !== 'draw') return boardView();
    show('guide');
    setDraw(false);
    setI18n($('gRole'), 'actRoleGuess');
    const dn = chName(game, t.drawer) + hostTagT(game, t.drawer),
      voice = t.mode === 'voice';
    setI18n($('gModelLbl'), voice ? 'actDescribing' : 'actDrawing', { name: dn });
    const img = $('gModel').dataset.img,
      fresh = actFresh(t);
    const model = fresh
      ? cardScene('reveal', t, cardPtsFace(t.pts || 1))
      : voice
        ? actVoiceStage(game, t)
        : img
          ? '<img class="actLiveImg" alt="">'
          : `<div class="chPrompt">${esc(t_('liveEmpty'))}</div>`;
    if ($('gModel').dataset.h !== model) {
      const m = $('gModel');
      m.dataset.h = model;
      m.innerHTML = model;
      if (fresh) setTimeout(render, 3300);
      paintPiles();
      cdFit(m, m.clientHeight - 16, m.clientWidth - 16);
      avMark();
    }
    // tranh trực tiếp (~1,5 ảnh mỗi giây): chỉ đổi src của cùng một thẻ <img>, không dựng lại khung mỗi lần
    const li = img && $('gModel').querySelector('img.actLiveImg');
    if (li && li.getAttribute('src') !== img) li.src = img;
    const mine: any = guesses.filter((g: any) => !(g.by === me && g.rec)); // đang ghi của chính mình: panel ghi âm đã hiện
    const log = mine.length
      ? mine
          .map((g: any) =>
            g.by === me
              ? g.voice
                ? `<div class="bub out">${avGuessClip(g)}</div>`
                : chatBubble(g, 'out')
              : actGuessBub(game, g),
          )
          .join('')
      : `<div class="chatEmpty">${esc(t_('actNoGuess'))}</div>`;
    if ($('gLog').dataset.h !== log) {
      $('gLog').dataset.h = log;
      $('gLog').innerHTML = log;
      $('gLog').scrollTop = $('gLog').scrollHeight;
    }
    actEmoPop($('gModel').parentNode, guesses);
    const bzMe = t.buzz && t.buzz.by === me;
    const st =
      (t.buzz
        ? `<b class="bzSt${bzMe ? ' me' : ''}">🙋 ${esc(bzMe ? t_('bzYou') : t_('bzAnswering', { name: chAvName(game, t.buzz.by) }))}</b>`
        : t.paused
          ? t_('pausedP')
          : t_(voice ? 'actDescHelp' : 'actGuessHelp', { name: esc(dn), n: t.pts || 0 })) +
      (t.hint ? `<div class="actHint">${actHintHtml(t)}</div>` : '');
    if ($('gStatus').dataset.h !== st) {
      $('gStatus').dataset.h = st;
      $('gStatus').innerHTML = st;
    }
    const can = !t.paused;
    $('gChat').classList.toggle('off', !can);
    bzPaint();
    $('gTypeGo').classList.toggle('hidden', !voice);
    $('gTypeGo').disabled = !can || !!t.buzz;
    document.querySelectorAll('.gSend input, .gSend button').forEach((b: any) => {
      b.disabled = !can;
    });
  }
  // 🙋 nút giành quyền nói đáp án (Quan: bé chưa biết gõ). Bấm sai bị cấm ACT_BZ_BAN; đang có người trả lời / tạm dừng thì không bấm được
  let bzSent = 0;
  function bzPaint() {
    const t = T(),
      b = $('gBuzz'),
      on =
        game.say === true && game.phase === 'act' && t.state === 'draw' && !iDraw() && (game.ring || []).includes(me);
    b.classList.toggle('hidden', !on);
    if (!on) return;
    const wait: any = Math.max(((t.bzBan || {})[me] || 0) - net.now(), 0),
      pend: any = !t.buzz && bzSent > (t.bzLast || t.pickAt || 0) && net.now() - bzSent < 4000;
    const recOn: any = !!(comp && comp.rec);
    const txt = recOn ? t_('bzRecOn') : wait > 0 ? '⏳ ' + t_('bzWait', { n: Math.ceil(wait / 1000) }) : t_('bzBtn');
    if (b.textContent !== txt) b.textContent = txt;
    b.classList.toggle('recOn', recOn);
    b.disabled = !!t.paused || wait > 0 || pend || recOn;
  }
  // lượt tả bằng lời: người đoán chọn ⌨️ gõ đáp án hoặc 🙋 nói đáp án (Quan); ⌨️ đưa con trỏ vào ô gõ
  $('gTypeGo').onclick = () => {
    const i = $('gText');
    if (i.disabled) return;
    i.scrollIntoView({ block: 'nearest' });
    i.focus();
  };
  $('gBuzz').onclick = () => {
    const t = T();
    if ($('gBuzz').disabled || iDraw() || t.state !== 'draw' || t.paused) return;
    avStop();
    // có micro (Quan): mở panel ghi âm ngay, nói đáp án rồi bấm gửi; trò chơi chạy tiếp, máy khác chỉ thấy "… đang nói"
    if (micOk()) {
      if (!(comp && comp.rec)) {
        $('gMic').click();
        setTimeout(() => {
          $('gRecPanel').scrollIntoView({ block: 'nearest' });
          bzPaint();
        }, 400);
      }
      return;
    }
    // không ghi âm được (LAN http…): như cũ, dừng lượt và nói to cho cả phòng nghe
    const at: any = net.now();
    bzSent = at;
    $('gBuzz').disabled = true;
    net
      .set(room, `act/t${t.n}/bz/${at.toString(36) + Math.random().toString(36).slice(2, 6)}`, { by: me, at })
      .catch(() => {});
    setTimeout(bzPaint, 4000);
  }; // trọng tài không trả lời: cho bấm lại
  setInterval(() => {
    if (curScreen() === 'guide' && isAct(game)) bzPaint();
  }, 500);
  const send: any = (m: any) => {
    const t = T(),
      at: any = net.now(),
      k = at.toString(36) + Math.random().toString(36).slice(2, 6);
    if (actBench()) return Promise.resolve(false);
    // người tả: chỉ gửi giọng nói (gõ chữ thì lộ đáp án)
    if (iDraw())
      return t.mode === 'voice' && t.state === 'draw' && m.voice
        ? net
            .set(room, `act/t${t.n}/v/${k}`, { voice: m.voice, dur: m.dur || null, at, sid: m.sid || null })
            .then(() => true)
        : Promise.resolve(false);
    if (t.state !== 'draw' || t.paused) return Promise.resolve(false);
    if (m.voice)
      return net.set(room, `act/t${t.n}/g/${k}`, { by: me, voice: m.voice, dur: m.dur || null, at }).then(() => true);
    if (!m.text) return Promise.resolve(false);
    return net.set(room, `act/t${t.n}/g/${k}`, { by: me, text: m.text, at }).then(() => true);
  };
  // máy C chạy kèm cũng cần nút 🎤 khi chủ phòng tả bằng lời; act/t<n>/rec báo cho mọi người "đang nói…"
  let recN: any = null,
    gRecN: any = null;
  comp = voiceComposer(
    send,
    () => render(),
    (on: any) => {
      const t = T();
      $('gModel').classList.toggle('avRecOn', !!on);
      if (on && iDraw() && t.mode === 'voice' && t.n) {
        recN = t.n;
        net.set(room, `act/t${t.n}/rec`, { at: net.now() }).catch(() => {});
      } else if (!on && recN) {
        net.set(room, `act/t${recN}/rec`, null).catch(() => {});
        recN = null;
      }
      // người đoán đang ghi câu trả lời: mọi máy thấy "🎙️ … đang nói" trong khung đoán
      if (on && !iDraw() && t.state === 'draw' && t.n) {
        gRecN = t.n;
        net.set(room, `act/t${t.n}/g/r_${me}`, { by: me, rec: true, at: net.now() }).catch(() => {});
      } else if (!on && gRecN) {
        net.set(room, `act/t${gRecN}/g/r_${me}`, null).catch(() => {});
        gRecN = null;
      }
      bzPaint();
    },
    {
      // tiếng nói đi thẳng tới người đoán trong lúc ghi (Quan): act/t<n>/sc/<sid>
      begin() {
        const t = T();
        if (!iDraw() || t.mode !== 'voice' || t.state !== 'draw' || !t.n) return null;
        const sid: any = net.now().toString(36) + Math.random().toString(36).slice(2, 6),
          path = `act/t${t.n}/sc/${sid}`;
        net.set(room, path + '/at', net.now()).catch(() => {});
        return { sid, path };
      },
      push: (L: any, i: any, b: any) => net.set(room, `${L.path}/p${i}`, b).catch(() => {}),
      end: (L: any, i: any) => net.set(room, `${L.path}/end`, i).catch(() => {}),
    },
  );
  // Lắng nghe sau cùng: Firebase có thể gọi callback ngay lập tức (dữ liệu đã có trong bộ nhớ đệm từ net.get ở trên),
  // khi đó render() dùng setDraw / okSent... phải được khai báo rồi, nếu không sẽ lỗi và màn chờ không hiện (Quan)
  net.on(room, 'game', (v: any) => {
    game = v || {};
    if (!embed) setHelpCtx(game, 'solo');
    sync();
    autoOk();
    actVoiceSync(room, game, embed ? 'embed' : 'player', () => !iDraw(), render);
    render();
  });
  if (!embed) watchPile(net, room, () => game);
  net.on(room, 'players', (v: any) => {
    players = v || {};
    const pm = players[me];
    if (pm && pm.name) {
      name = pm.name;
      av = pm.av || null;
    }
    if (game.phase !== 'act') render();
  });
  if (!embed)
    watchBlocked(room, () => {
      WV.sig = '';
      if (game.phase) render();
    });
  // máy này cũng có thể làm trọng tài khi máy chủ phòng tắt (máy C chơi kèm thì đã có trọng tài của máy C)
  if (!embed) {
    if (curRef) curRef.stop();
    curRef = referee(room, {
      onLead: (L: any) => {
        document.body.classList.toggle('refLead', L);
        WV.sig = '';
        render();
      },
    });
    $('actAgain').onclick = () => curRef && curRef.hostAway() && curRef.again();
  }
  window.addEventListener('langchange', () => {
    listSig = '';
    $('gModel').dataset.h = '';
    $('gLog').dataset.h = '';
    emoTips();
    $('pEmo').title = t_('actEmoHint');
    render();
  });
}
