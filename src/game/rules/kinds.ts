import { type Maybe } from '../maybe';

/* ================= Tam sao thất bản (game.play = 'chain') =================
   Không chia đội: ≥ 3 người chơi, mỗi người một máy (players/<máy> = {name, at, online}).
   Lúc bắt đầu, máy C chốt vòng tròn game.ring = [máy...] (thứ tự vào phòng) và game.names.
   Có N câu chuyện (N = số người), mỗi câu chuyện N bước: bước chẵn = tả (chữ / giọng nói), bước lẻ = vẽ.
   Ở bước s, người thứ j làm câu chuyện i = (j - s) mod N, nên A gửi cho B, B gửi cho C, C gửi cho A.
   Dữ liệu: chain/s<i>/e<s> = {by, done, img} (vẽ) hoặc {by, done, msgs: {k: {text} | {voice, dur}, at}} (tả).
   Hết giờ (game.up) thì mọi máy tự gửi phần đang làm; máy C chuyển bước khi đủ bài hoặc sau 12 giây chờ.
   Xong bước cuối thì game.phase = 'final': mỗi máy tự trình diễn các câu chuyện dạng chat, độc lập (storyPlayer). */
type Played = Maybe<{ play?: string | null }>;
export const isChain = (g: Played) => g?.play === 'chain';
export const isAct = (g: Played) => g?.play === 'activity';
export const isSolo = (g: Played) => isChain(g) || isAct(g);

// không chia đội: mỗi người một máy, vào phòng bằng tên
export const ACT_MIN = 2;
export const CH_MIN = 3;

// Chủ phòng đổi trò ở phòng chờ (vd. Activity -> Tam sao thất bản, BUG-04): máy người chơi đang chạy màn của trò cũ,
// nên tải lại trang vào phòng (?join=) để vào đúng trò; Tam sao / Activity tự vào lại bằng tên cũ, trò chia đội thì chọn đội
export const playKind = (g: Played) => (isChain(g) ? 'chain' : isAct(g) ? 'act' : 'team');
// What the host has set for Activity and Telephone. It stays in the room while another game is played.
type Kept = { cfg?: unknown; wl?: unknown; hostPlay?: boolean | null };
export const keptOf = <T extends Kept>({ cfg, wl, hostPlay }: T) =>
  ({
    ...(cfg ? { cfg } : {}),
    ...(wl ? { wl } : {}),
    ...(hostPlay === false ? { hostPlay } : {}),
  }) as Pick<T, 'cfg' | 'wl' | 'hostPlay'>;
export const chSecs = (v: unknown, d: number) => Math.max(15, Math.min(600, Math.round(parseFloat(String(v)) || d)));
