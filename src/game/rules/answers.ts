import { ACT_HINTS, ACT_WORDS } from '../../words';
import { net } from '../session/connection';

/* ---- Activity: so đáp án (bỏ dấu, chữ hoa, mạo từ / loại từ ở đầu) ---- */
const ACT_ART =
  /^(a|an|the|der|die|das|den|ein|eine|einen|le|la|les|l|un|une|des|du|con|cai|chiec|qua|cay|mot|nhung|cac)\s+/;
export const actNorm = (s: any) =>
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
    .replace(/(.{3,})s$/, '$1');

// "cái ô": giữ "cai o", không còn mỗi "o"
// Cùng một từ trong mọi ngôn ngữ (ACT_WORDS[lang][mức][i] là cùng một nghĩa), dùng khi so đáp án và gợi ý cho người vẽ
export function actTrans(p: any, i: any) {
  const W = ACT_WORDS,
    x: any = {};
  for (const l of Object.keys(W)) {
    const w = W[l] && W[l][p] && W[l][p][i];
    if (w) x[l] = w;
  }
  return x;
}

// mọi cách viết được tính là đúng: từ trên thẻ + bản dịch (thẻ cũ không có x thì chỉ có từ trên thẻ)
export const actForms = (e: any) => [e.w, ...Object.values(e.x || {})].join('|');

// từ trên thẻ bằng ngôn ngữ của máy này, nếu khác từ trên thẻ (để người vẽ hiểu từ khi phòng chơi bằng ngôn ngữ khác)
// từ của thẻ theo từng ngôn ngữ (dạng hiển thị, trước "|"): {lang: word}; lang = ngôn ngữ của ván (từ w)
export const actWx = (e: any, lang: any) => {
  const m: any = {};
  for (const [l, w] of Object.entries((e && e.x) || {})) if (w) m[l] = String(w).split('|')[0];
  if (e && e.w) m[lang || 'en'] = String(e.w).split('|')[0];
  return m;
};

// Gợi ý dần (Quan): bậc 0 = chưa có, 1 = chủ đề (sau 1/3 thời gian), 2 = thêm câu gợi ý (sau 2/3). Mỗi bậc bớt 1 điểm, ít nhất còn 1.
// ACT_HINTS cùng thứ tự với ACT_WORDS, câu gợi ý theo ngôn ngữ của ván (game.lang), chủ đề dịch theo ngôn ngữ từng máy.
export function actHintOf(lang: any, cur: any) {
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
    H = ACT_HINTS,
    bank = (ACT_WORDS[lang] || ACT_WORDS.en)[p] || [],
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
export const actHintPts = (p: any, st: any) => Math.max(1, (p || 1) - (st || 0));

// Điểm người đoán (Quan): trọn điểm thẻ nếu đúng trong ACT_FULL_MS đầu, sau đó giảm dần tuyến tính tới hết giờ, ít nhất 1.
// Gợi ý dần (game.hints) vẫn hạ trần điểm này (t.pts). Không bao giờ hơn điểm thẻ (= điểm người vẽ).
const ACT_FULL_MS = 15000;

// Lượt tả bằng lời (Quan): đồng hồ điểm chỉ chạy từ lúc người tả gửi đoạn đầu tiên (v0; Infinity = chưa gửi gì -> trọn điểm),
// khoảng giảm dần là phần thời gian còn lại tính từ lúc đó.
export function actGuessPts(g: any, t: any, at: any, card: any, v0: any) {
  const left = t.paused ? t.remain || 0 : (t.endsAt || 0) - at;
  const el = v0 != null ? Math.max(0, at - v0) : (g.tDraw || 90) * 1000 - left,
    total = v0 != null ? left + el : (g.tDraw || 90) * 1000;
  const byTime = el <= ACT_FULL_MS ? card : Math.ceil((card * Math.max(0, left)) / Math.max(1, total - ACT_FULL_MS));
  return Math.max(1, Math.min(card, byTime, t.pts || card));
}
export function actHintStage(g: any, t: any, now: any) {
  if (!g.hints || t.state !== 'draw') return 0;
  const tot = (g.tDraw || 90) * 1000,
    el = tot - (t.paused ? t.remain || 0 : t.endsAt - now);
  return el >= (tot * 2) / 3 ? 2 : el >= tot / 3 ? 1 : 0;
}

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

// Đoán đúng (Quan): người thắng đã gõ chữ gì, và chữ đó khớp với đáp án ở ngôn ngữ nào (đáp án đa ngôn ngữ).
// got = {text, lang, form} — lang/form = null khi người vẽ tự chấm đúng mà không lượt đoán nào khớp (hand: true).
export function actGot(guesses: any, by: any, cur: any, lang0: any) {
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
export const LANG_FLAG: any = { vi: '🇻🇳', en: '🇬🇧', de: '🇩🇪', fr: '🇫🇷' };

// Chấm đáp án (Quan): câu gõ chứa trọn đáp án là đúng ("giày trượt băng", "đôi giày trượt băng" đều đúng với "trượt băng").
// So sau actNorm (không hoa/thường, không dấu, bỏ mạo từ), bỏ hết khoảng trắng. Đáp án ngắn (< ACT_SUB chữ) phải là cả một từ
// trong câu gõ, để "cá" / "mắt" không khớp nhầm với "cái ca" / "mặt trời".
const ACT_SUB = 4;
export const ACT_BZ_BAN = 10000;

// 🙋 trả lời sai: chờ 10 giây mới được bấm lại
export function actMatch(guess: any, word: any) {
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

// FEAT-10: lượt xong -> tự sang lượt sau ACT_NEXT_MS; số giây còn lại tính từ turn.doneAt theo giờ máy chủ (net.now()), mọi máy thấy như nhau
export const ACT_NEXT_MS = 15000;
export const actNextLeft: any = (t: any) =>
  Math.max(0, Math.ceil(((t.doneAt || net.now()) + ACT_NEXT_MS - net.now()) / 1000));

// Điểm của người vẽ / người tả khi có người đoán đúng, trong danh sách đáp án và album
export const actBonusTag = (x: any) => (x.winner && x.dp ? ` · ${x.mode === 'voice' ? '🎤' : '✏️'} +${x.dp}` : '');
