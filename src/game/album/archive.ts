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
const HIST_KEEP: any = () => (net.mode === 'local' ? 2 : Infinity);
export const albumUrl = (room: any, id: any) => Net.shareUrl(`album=${room}` + (id ? `&s=${id}` : ''));
const asList = (v: any) =>
  Array.isArray(v)
    ? v
    : v && typeof v === 'object'
      ? Object.entries(v).reduce((a: any, [k, x]) => ((a[k] = x), a), [])
      : [];
export async function archiveGame(room: any, game: any, teams: any) {
  const T = teamsOf(game),
    rounds = game.round || 0;
  const drawings: any = asList(await net.get(room, 'drawings'));
  const results = asList(game.results),
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const tm = Object.fromEntries(
    T.map((t) => {
      const x = teams[t] || {};
      return [t, { name: x.name || null, nameIdx: x.nameIdx ?? null }];
    }),
  );
  const rs: any = {};
  for (let r = 1; r <= rounds; r++)
    rs['r' + r] = { pose: game.order[(r - 1) % game.order.length], res: results[r] || null, img: drawings[r] || null };
  const at: any = net.now();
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
async function pruneHist(room: any) {
  if (HIST_KEEP() !== Infinity)
    try {
      // bỏ bớt ván cũ (chỉ chế độ thử)
      const idx: any = (await net.get(room, 'historyIdx')) || {};
      const old = Object.keys(idx)
        .sort((a, b) => (idx[b].at || 0) - (idx[a].at || 0))
        .slice(HIST_KEEP());
      for (const k of old) {
        await net.set(room, `history/${k}`, null);
        await net.set(room, `historyIdx/${k}`, null);
      }
    } catch (e) {}
}

// Tam sao thất bản: lưu mọi câu chuyện (tranh + chữ + giọng nói) vào album
export async function archiveChain(room: any, game: any) {
  const chain: any = (await net.get(room, 'chain')) || {},
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    at: any = net.now(),
    N = chainN(game);
  await net.set(room, `history/${id}`, {
    at,
    play: 'chain',
    ring: game.ring,
    names: game.names,
    avs: game.avs || null,
    steps: game.steps || N,
    chain,
  });
  await net.set(room, `historyIdx/${id}`, { at, play: 'chain', players: N, rounds: 0 });
  await pruneHist(room);
  return id;
}

// Activity: mỗi lượt một bức vẽ + từ + ai đoán đúng, và vị trí cuối trên bàn cờ
export async function archiveAct(room: any, game: any) {
  await new Promise((r) => setTimeout(r, 1500)); // chờ bức vẽ cuối của người vẽ
  const act: any = (await net.get(room, 'act')) || {},
    id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    at: any = net.now();
  const turns: any = {};
  for (const [k, v] of Object.entries(act))
    if (v && (v as any).res)
      turns[k] = {
        ...(v as any).res,
        img: imgSrc((v as any).img) || null,
        voice: (v as any).v ? avList((v as any).v) : null,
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
export const actTurns = (h: any) =>
  Object.entries(h.turns || {})
    .map(([k, v]) => ({ n: +k.slice(1), ...(v as any) }))
    .sort((a, b) => a.n - b.n);
