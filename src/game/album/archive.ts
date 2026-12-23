import { type RefereeGame } from '../rules/referee';
import { type HostGame, type HostTeams } from '../host/game';
import { type ActivityGame, type Clip, type SavedGame, type Turn } from './saved-games';
import { net } from '../session/connection';
import { chainN } from '../rules/telephone';
import { teamsOf } from '../rules/teams';
import { avList, imgSrc } from '../browser';
import { Net } from '../../net';

/* ================= Album: xem lại ván đã chơi và tải tranh ================= */
// Khi ván sang màn chung cuộc, máy C chép tranh + kết quả vào rooms/<mã>/history/<id> (dữ liệu đầy đủ)
// và rooms/<mã>/historyIdx/<id> (tóm tắt nhỏ để liệt kê). Mỗi phòng giữ vài ván gần nhất.
// "Chơi lại" xoá drawings của ván đang chơi nhưng không đụng tới history.
// Firebase / Emulator: giữ mọi ván (mỗi ván ~0,5–1 MB, gói miễn phí có 1 GB). Chế độ thử: localStorage chỉ có ~5 MB nên giữ 2 ván
const HIST_KEEP = () => (net.mode === 'local' ? 2 : Infinity);
export const albumUrl = (room: string, id?: string) => Net.shareUrl(`album=${room}` + (id ? `&s=${id}` : ''));
const newKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export async function archiveGame(room: string, game: HostGame, teams: HostTeams) {
  const T = teamsOf(game),
    rounds = game.round || 0;
  const drawings = (await net.get<Record<number, Record<string, string>>>(room, 'drawings')) || {};
  const results = game.results || {},
    order = game.order || [],
    id = newKey();
  const tm = Object.fromEntries(
    T.map((t) => {
      const x = teams[t] || {};
      return [t, { name: x.name || null, nameIdx: x.nameIdx ?? null }];
    }),
  );
  const rs: Record<string, unknown> = {};
  for (let r = 1; r <= rounds; r++)
    rs['r' + r] = { pose: order[(r - 1) % order.length], res: results[r] || null, img: drawings[r] || null };
  const at = net.now();
  await net.set(room, `history/${id}`, {
    at,
    teamCount: T.length,
    rounds,
    teams: tm,
    scores: game.scores || {},
    custom: game.custom || null,
    r: rs,
  });
  await net.set(room, `historyIdx/${id}`, { at, teamCount: T.length, rounds, scores: game.scores || {}, teams: tm });
  await pruneHist(room);
  return id;
}
async function pruneHist(room: string) {
  if (HIST_KEEP() !== Infinity)
    try {
      // bỏ bớt ván cũ (chỉ chế độ thử)
      const idx = (await net.get<Record<string, SavedGame>>(room, 'historyIdx')) || {};
      const old = Object.keys(idx)
        .sort((a, b) => (idx[b].at || 0) - (idx[a].at || 0))
        .slice(HIST_KEEP());
      for (const k of old) {
        await net.set(room, `history/${k}`, null);
        await net.set(room, `historyIdx/${k}`, null);
      }
    } catch (e) {}
}

// Two devices may save the same game when the referee changes at its end: both use the id of the game, and the first one
// counts. Its pictures may already be gone for the second one, so ask only after reading them.
const isSaved = async (room: string, id: string) => !!(await net.get(room, `historyIdx/${id}`));

// Tam sao thất bản: lưu mọi câu chuyện (tranh + chữ + giọng nói) vào album
export async function archiveChain(room: string, game: RefereeGame) {
  const chain = (await net.get(room, 'chain')) || {},
    id = game.gameId || newKey(),
    at = net.now(),
    N = chainN(game);
  if (await isSaved(room, id)) return id;
  await net.set(room, `history/${id}`, {
    at,
    play: 'chain',
    ring: game.ring,
    names: game.names,
    avs: game.avs || null,
    host: game.host || null,
    steps: game.steps || N,
    chain,
  });
  await net.set(room, `historyIdx/${id}`, { at, play: 'chain', players: N, rounds: 0 });
  await pruneHist(room);
  return id;
}

// Activity: mỗi lượt một bức vẽ + từ + ai đoán đúng, và vị trí cuối trên bàn cờ
type SavedTurn = { res?: object; img?: string; v?: Record<string, Clip> };
export async function archiveAct(room: string, game: RefereeGame) {
  await new Promise((r) => setTimeout(r, 1500)); // chờ bức vẽ cuối của người vẽ
  const act = (await net.get<Record<string, SavedTurn | null>>(room, 'act')) || {},
    id = game.gameId || newKey(),
    at = net.now();
  if (await isSaved(room, id)) return id;
  const turns: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(act))
    if (v?.res)
      turns[k] = {
        ...v.res,
        img: imgSrc(v.img) || null,
        voice: v.v ? avList(v.v) : null,
      };
  await net.set(room, `history/${id}`, {
    at,
    play: 'activity',
    ring: game.ring,
    names: game.names,
    avs: game.avs || null,
    host: game.host || null,
    goal: game.goal,
    pos: game.pos || {},
    champ: game.champ || null,
    ended: game.ended || null,
    turns,
  });
  await net.set(room, `historyIdx/${id}`, {
    at,
    play: 'activity',
    players: chainN(game),
    rounds: Object.keys(turns).length,
  });
  await pruneHist(room);
  return id;
}
export const actTurns = (h: ActivityGame): Turn[] =>
  Object.entries(h.turns || {})
    .map(([k, v]) => ({ ...v, n: +k.slice(1) }))
    .sort((a, b) => a.n - b.n);
