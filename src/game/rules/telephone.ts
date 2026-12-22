import { type Message, type Story, type StoryStep } from '../album/saved-games';
import { type Maybe } from '../maybe';

type Ring = Maybe<{ ring?: string[] }>;
type Step = Maybe<StoryStep>;
export const chainN = (g: Ring) => (g?.ring || []).length;
export const chStory = (g: Ring, j: number, s: number) => {
  const N = chainN(g);
  return (((j - s) % N) + N) % N;
};

// câu chuyện người j làm ở bước s
export const chWho = (g: { ring: string[] }, i: number, s: number) => g.ring[(i + s) % chainN(g)];
export const entMsgs = (e: Step): Message[] =>
  Object.entries(e?.msgs || {})
    .map(([k, m]) => ({ k, ...m }))
    .sort((a, b) => (a.at || 0) - (b.at || 0));
export const entHas = (e: Step) => !!e && (!!e.img || entMsgs(e).length > 0);

// Đầu vào của bước s: bài của bước trước; nếu người đó không gửi gì thì lấy bài gần nhất có nội dung
export const chInput = (story: Maybe<Story>, s: number) => {
  for (let k = s - 1; k >= 0; k--) {
    const e = story?.['e' + k];
    if (e && entHas(e)) return { k, e };
  }
  return null;
};

// Thời gian trình diễn tự động: gõ chữ (ms mỗi ký tự, tối đa ST_TYPE_MAX), đọc, nghe tin thoại, xem tranh
const ST_TYPE = 40;
const ST_TYPE_MAX = 4500;
export const entChars = (e: Step) => entMsgs(e).reduce((a, m) => a + (m.text ? [...m.text].length : 0), 0);
const entVoice = (e: Step) => entMsgs(e).reduce((a, m) => a + (m.voice ? Math.max(1, m.dur || 1) : 0), 0);
export const stTypeOut = (c: number) => Math.min(c * ST_TYPE, ST_TYPE_MAX);

// bước vừa hiện đứng yên bao lâu trước khi người kế tiếp bắt đầu "gõ"
export const stDwell = (e: Step) => {
  if (!e || !entHas(e)) return 2200;
  if (e.img) return 6000;
  const c = entChars(e),
    v = entVoice(e);
  return stTypeOut(c) + (c ? 1800 + Math.min(c * 50, 6000) : 0) + (v ? v * 1000 + 1200 : 0);
};

// "… đang gõ / đang vẽ / đang ghi âm" hiện bao lâu trước khi bước s xuất hiện
export const stTypeMs = (e: Step, s: number) => (s % 2 ? 2600 : 1400 + Math.min(entChars(e) * 25, 2000));
