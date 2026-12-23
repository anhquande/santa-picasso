import { type ActivityLive, type Card, type CardWord, type Guess, type LiveTurn } from '../activity/game';
import { type Command } from '../activity/Judge';
import { type Clip } from '../album/saved-games';
import { playersIn, type HostGame } from '../host/game';
import { type GameConfig } from '../host/settings';
import { isUsable, type ListWord, type WordDeck } from '../host/word-lists';
import { type Players } from '../ProfileForm';
import { ACT_AGES, ACT_WORDS } from '../../words';
import { chStory, chainN } from './telephone';
import { avsOf, editorsIn } from './people';
import { ACT_MIN, CH_MIN, chSecs, isAct, isChain, isSolo } from './kinds';
import { actCardsOk, actModeOf } from './cards';
import {
  ACT_BZ_BAN,
  ACT_NEXT_MS,
  actGot,
  actGuessPts,
  actHintOf,
  actHintPts,
  actHintStage,
  actMatch,
  actTrans,
  actWx,
} from './answers';
import { ACT_AGE_MIN, actAgeOk, actBankN, ageSel } from './ages';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { roomShut } from '../session/closed';
import { isBlk, watchBlocked } from '../session/blocked';
import { countPlay } from '../browser';
import { archiveAct, archiveChain } from '../album/archive';
import { I18N } from '../../i18n';

/* ================= TRỌNG TÀI (Activity / Tam sao thất bản) =================
   Quan: máy host chỉ để tạo phòng, tắt đi thì game vẫn chạy. Đồng hồ, chia thẻ, chấm đáp án, gợi ý, chuyển lượt / bước và lưu album
   chạy trên "máy trọng tài". Máy C và mọi người chơi trong phòng đều chạy referee(), nhưng chỉ máy đang giữ rooms/<room>/judge = {id, host, at}
   mới tự làm (lead()). Quyền này gia hạn mỗi JUDGE_BEAT ms; máy C luôn được ưu tiên lấy lại; máy giữ quyền tắt / ngủ quá JUDGE_STALE ms
   thì một máy người chơi đang online nhận thay. Máy giữ quyền tự coi là hết quyền sớm hơn 2 giây để hai máy không cùng làm. */
const JUDGE_BEAT = 2500;
const JUDGE_STALE = 8000;
export let curRef: Referee | null = null;

// trọng tài của trang này (người chơi: nút Bắt đầu / Chơi lại khi không có máy C)
// The whole game of Telephone or Activity as the referee reads and writes it
type RefereeTurn = LiveTurn & {
  at?: number;
  side?: 'L';
  cheatW?: string; // the winner before the turn was cancelled
  moved?: Record<string, number>; // steps on the board in this turn
  from?: Record<string, number>; // places before it
};
export type RefereeGame = Omit<HostGame, 'turn'> &
  Pick<ActivityLive, 'goal' | 'pos' | 'champ' | 'ended' | 'lang' | 'draw' | 'voice' | 'say'> &
  Pick<GameConfig, 'tDesc' | 'tDraw' | 'both' | 'hints' | 'age'> & {
    turn?: RefereeTurn;
    done?: number;
    upAt?: number; // when the time was over
    used?: string[]; // words that were on a card
    played?: string[]; // words that were drawn
  };
type OrNull<T> = { [Key in keyof T]?: T[Key] | null }; // null deletes the value
type Patch = OrNull<Omit<RefereeGame, 'turn'>> & { turn?: OrNull<RefereeTurn>; sv?: null };

type Off = () => void;
type Timer = ReturnType<typeof setTimeout>;
type Pick1 = number | { i: number; m?: 'voice' }; // the word of the card, "m" when it will be described
type Bank = Record<number, string[]>;
type Guesses = Record<string, Omit<Guess, 'k'>>;
type Seen = { p: string[]; u: string[] };
type Again = { k?: number };
type Buzz = { by: string; at: number };
type Ask = (Command & { at?: number }) | null;
type Pile = { by?: string; pick?: number; miss?: true; mode?: 'voice' };
type Options = {
  host?: boolean;
  watch?: boolean;
  fx?: { beep?: (frequency: number, seconds?: number) => void; cheer?: () => void };
  onLead?: (leads: boolean) => void;
};
export type Referee = ReturnType<typeof referee>;

export function referee(room: string, o: Options = {}) {
  const me = DEVICE_ID,
    isHost = !!o.host,
    fx = o.fx || {};
  const beep = (frequency: number, seconds?: number) => fx.beep?.(frequency, seconds);
  let game: RefereeGame = {},
    players: Players = {},
    deck: WordDeck | null = null,
    judge: { id: string } | null = null,
    okAt = 0,
    wasLead = false,
    archiving = false,
    stopped = false;
  let chSig = '',
    chOffs: Off[] = [],
    chDone: boolean[] = [],
    chAdv = '';
  let actV0: number | null = null,
    actTurn: number | null | undefined = null,
    actOffs: Off[] = [],
    actWord: Card | null = null,
    actGuesses: Guess[] = [],
    actFinishing: number | null | undefined = null,
    actAutoTm: Timer | undefined,
    actAutoN: string | null = null,
    actPickTm: Timer | undefined,
    actMoreK = 0,
    actHintAt = '',
    pickV: Pick1 | null = null,
    moreV: Again | null = null,
    cmdV: Ask = null,
    bzV: Record<string, Buzz> | null = null;
  const subs: Off[] = [],
    save = (patch: Patch) => net.update(room, 'game', patch);
  const actKey = (w: string) => w.split('|')[0].trim().toLowerCase();
  // Từ đã ra trong cả phòng (Quan, BUG-03: "Hamburger" ra lại ở ván sau): rooms/<room>/actSeen = {p: từ đã chọn để vẽ, u: từ chỉ hiện trên thẻ}.
  // Nằm ngoài game nên không mất khi đổi trò (Tam sao thất bản rồi quay lại), đổi ngôn ngữ hay đổi bộ từ; lưu mọi dạng ngôn ngữ của từ (x).
  let seen: Seen = { p: [], u: [] };
  const actForms = (c: CardWord) => [...new Set([c.w, ...Object.values(c.x || {})].filter(Boolean).map(actKey))];
  const actOff = () => new Set([...(game.played || []), ...seen.p].map(actKey));
  const actShown = () => new Set([...(game.used || []), ...seen.u].map(actKey));
  function seenAdd(k: keyof Seen, keys: string[]) {
    const next = [...(seen[k] || []).filter((x) => !keys.includes(x)), ...keys].slice(k === 'p' ? -3000 : -1500);
    seen = { ...seen, [k]: next };
    net.set(room, 'actSeen/' + k, next).catch(() => {});
  }
  const lead = () => !stopped && !roomShut && !!judge && judge.id === me && Date.now() - okAt < JUDGE_STALE - 2000;
  // 🚫 người bị chặn (FEAT-07): ngồi ngoài lượt / bước này nếu đang bị chặn, hoặc bị chặn lúc lượt / bước bắt đầu (bỏ chặn: chơi từ lượt sau)
  const benched = (id: string, out?: string[]) => isBlk(id) || (out || []).includes(id);
  const canPlay = (id: string) => !!id && (game.ring || []).includes(id) && !benched(id, (game.turn || {}).out);
  const outNow = (ring?: string[]) => {
    const o = (ring || []).filter((id) => isBlk(id));
    return o.length ? o : null;
  };
  const R = {
    lead,
    stop,
    startAct: startActGame,
    startChain: startChainGame,
    again,
    finish: actFinish,
    next: actNextTurn,
    end: actEnd,
    cheat: actCheat,
    buzz: actBuzzJudge,
    cur: () => actCur(),
    hostAway: () => !isHost && lead(),
  }; // người chơi đang làm trọng tài = máy C không có mặt
  async function beat() {
    if (stopped) return;
    // máy C đang ẩn (tab nền bị trình duyệt làm chậm đồng hồ) thì không giành lại quyền từ người chơi
    try {
      if (await net.claim(room, 'judge', { id: me, host: isHost && !document.hidden }, JUDGE_STALE)) okAt = Date.now();
    } catch (e) {}
    changed();
  }
  function changed() {
    const L = lead();
    if (L === wasLead) return;
    wasLead = L;
    if (L) {
      actPickTimer();
      pickV != null && onPick();
      moreV && onMore();
      cmdV && onCmd();
      actCheck();
      blkCheck();
    } else {
      clearTimeout(actPickTm);
      clearTimeout(actAutoTm);
      actAutoTm = undefined;
    }
    if (o.onLead) o.onLead(L);
  }
  function stop() {
    stopped = true;
    subs.forEach((f) => f());
    blkUn();
    actOffs.forEach((f) => f());
    chOffs.forEach((f) => f());
    if (beatTm) clearInterval(beatTm);
    clearInterval(tickTm);
    changed();
  }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // Ván xong: lưu vào album (một lần)
  function archive() {
    if (game.phase !== 'final' || game.archive || archiving || !lead() || !isSolo(game)) return;
    archiving = true;
    (isChain(game) ? archiveChain(room, game) : archiveAct(room, game))
      .then((id) => save({ archive: id }))
      .catch((e) => console.warn('archive', e))
      .finally(() => {
        archiving = false;
      });
  }
  // Cài đặt: máy C đưa từ các ô ở phòng chờ; người chơi bấm Bắt đầu thì lấy game.cfg (máy C lưu mỗi khi đổi), không có thì mặc định
  const cfgOf = (c?: GameConfig) =>
    Object.assign(
      { tDesc: 60, tDraw: 60, actDraw: 90, goal: 15, both: true, hints: true, voice: true, draw: true, say: false },
      game.cfg || {},
      c || {},
    );
  async function again() {
    if (isChain(game)) {
      await net.set(room, 'chain', null);
      return net.set(room, 'game', { phase: 'lobby', play: 'chain', ...(game.cfg ? { cfg: game.cfg } : {}) });
    }
    await Promise.all(['act', 'stream'].map((k) => net.set(room, k, null).catch(() => {})));
    return net.set(room, 'game', {
      phase: 'lobby',
      play: 'activity',
      ...(game.played ? { played: game.played, lang: game.lang } : {}),
      ...(game.hostPlay === false ? { hostPlay: false } : {}),
      ...(game.wl ? { wl: game.wl } : {}),
      ...(game.cfg ? { cfg: game.cfg } : {}),
    });
  }

  /* ----- Tam sao thất bản ----- */
  async function startChainGame(config?: GameConfig) {
    if (editorsIn(players, isBlk).length) return;
    const ring = playersIn(players)
      .filter((p) => p.online && !isBlk(p.id))
      .map((p) => p.id);
    if (ring.length < CH_MIN) return;
    countPlay('chain');
    const c = cfgOf(config);
    const names = Object.fromEntries(ring.map((id) => [id, String(players[id].name).slice(0, 20)]));
    const tDesc = chSecs(c.tDesc, 60),
      tDraw = chSecs(c.tDraw, 60);
    beep(880, 0.05);
    await net.set(room, 'chain', null);
    await net.set(room, 'game', {
      phase: 'chain',
      play: 'chain',
      ring,
      names,
      avs: avsOf(ring, players),
      steps: ring.length,
      step: 0,
      tDesc,
      tDraw,
      endsAt: net.now() + tDesc * 1000,
      done: 0,
      gameId: newId(),
      ...(game.cfg ? { cfg: game.cfg } : {}),
    });
  }
  // chỉ theo dõi cờ "xong" của bước đang chơi (không tải tranh / giọng nói)
  function chSync() {
    const sig = isChain(game) && game.phase === 'chain' && game.ring ? game.gameId + ':' + (game.step || 0) : '';
    if (sig === chSig) return;
    chSig = sig;
    chOffs.forEach((f) => f());
    chOffs = [];
    chDone = [];
    if (!sig) return;
    const s = game.step || 0;
    game.ring?.forEach((_, j) =>
      chOffs.push(
        net.on(room, `chain/s${chStory(game, j, s)}/e${s}/done`, (v) => {
          chDone[j] = !!v;
          chainCheck();
        }),
      ),
    );
  }
  // Chuyển bước khi mọi người đã xong; hết giờ thì chờ thêm tối đa 12 giây cho máy đang gửi (tin thoại), máy mất mạng thì bỏ qua
  function chainCheck() {
    if (!lead() || !isChain(game) || game.phase !== 'chain' || !game.ring) return;
    const s = game.step || 0,
      key = game.gameId + ':' + s;
    if (chAdv === key) return;
    const k = game.ring.filter((_, j) => chDone[j]).length,
      skip = (pid: string) => benched(pid, game.out);
    if ((game.done || 0) !== k) save({ done: k });
    // người bị chặn không phải làm bước này (câu chuyện của họ lấy bước có nội dung gần nhất, chInput)
    const all = game.ring.every((pid, j) => chDone[j] || skip(pid)),
      restOff = k > 0 && game.ring.every((pid, j) => chDone[j] || skip(pid) || !(players[pid] && players[pid].online));
    if (all || restOff || (game.up && net.now() - (game.upAt || 0) > 12000)) {
      chAdv = key;
      setTimeout(() => chainNext(key), all ? 900 : restOff ? 3000 : 0);
    }
  }
  function chainNext(key: string) {
    if (!lead() || game.phase !== 'chain' || game.gameId + ':' + (game.step || 0) !== key) {
      if (chAdv === key) chAdv = '';
      return;
    }
    const s = (game.step || 0) + 1,
      steps = game.steps || chainN(game);
    if (s >= steps) {
      beep(1000, 0.3);
      return save({ phase: 'final', sv: null, up: null, upAt: null, paused: null, remain: null });
    }
    beep(880, 0.15);
    return save({
      step: s,
      endsAt: net.now() + ((s % 2 ? game.tDraw : game.tDesc) || 60) * 1000,
      up: null,
      upAt: null,
      paused: null,
      remain: null,
      done: 0,
      out: outNow(game.ring),
    });
  }

  /* ----- Activity ----- */
  async function deckReady() {
    if (game.wl && !isUsable(deck)) deck = await net.get<WordDeck>(room, 'deck').catch(() => null);
  }
  async function startActGame(config?: GameConfig) {
    if (editorsIn(players, isBlk).length) return;
    // người bị chặn vẫn có quân trên bản đồ (bỏ chặn thì chơi từ lượt sau) nhưng không tính vào số người tối thiểu
    const ring = playersIn(players)
        .filter((p) => p.online)
        .map((p) => p.id),
      first = ring.find((id) => !isBlk(id));
    if (ring.filter((id) => !isBlk(id)).length < ACT_MIN) return;
    const c = cfgOf(config);
    if (!actCardsOk(c)) return;
    countPlay('activity');
    await deckReady();
    const names = Object.fromEntries(ring.map((id) => [id, String(players[id].name).slice(0, 20)]));
    beep(880, 0.05);
    await Promise.all(['act', 'stream'].map((k) => net.set(room, k, null).catch(() => {})));
    const g = {
      phase: 'act',
      play: 'activity',
      ring,
      names,
      avs: avsOf(ring, players),
      host: ring.find((id) => players[id] && players[id].host) || null,
      pos: Object.fromEntries(ring.map((id) => [id, 0])),
      goal: Math.max(5, Math.min(40, Math.trunc(Number(c.goal)) || 15)),
      tDraw: chSecs(c.actDraw, 90),
      both: c.both !== false,
      hints: c.hints !== false,
      voice: c.voice !== false,
      draw: c.draw !== false,
      say: c.say === true,
      ...(game.wl && isUsable(deck) ? { wl: game.wl } : {}),
      ...(ageSel(c.age) ? { age: ageSel(c.age) } : {}),
      lang: c.lang || I18N.lang,
      used: [],
      played: game.lang === (c.lang || I18N.lang) ? game.played || [] : [],
      gameId: newId(),
      ...(game.cfg ? { cfg: game.cfg } : {}),
      ...(game.hostPlay === false ? { hostPlay: false } : {}),
    };
    await net.set(room, 'game', g);
    game = g as RefereeGame;
    actStartTurn(1, first!);
  }
  // Thẻ: 3 từ (1, 2, 3 điểm). Từ đã được chọn để vẽ (game.played, giữ qua "Chơi lại" cùng ngôn ngữ) không bao giờ ra lại (Quan);
  // từ chỉ hiện trên thẻ mà không được chọn (game.used) thì tránh khi còn từ khác. So theo chữ hiển thị nên "fish" ở 2 cấp cũng chỉ ra 1 lần.
  function actDeal(bank: Bank, played: Set<string>, shown: Set<string>): CardWord[] {
    const card = new Set<string>(),
      all = [1, 2, 3].flatMap((p) => bank[p] || []),
      rnd = (l: string[]) => l[Math.floor(Math.random() * l.length)];
    return [1, 2, 3].map((p) => {
      const lvl = bank[p] || [],
        ok = (w: string) => !card.has(actKey(w)) && !played.has(actKey(w));
      const tiers = [
        lvl.filter((w) => ok(w) && !shown.has(actKey(w))),
        lvl.filter(ok),
        all.filter((w) => ok(w) && !shown.has(actKey(w))),
        all.filter(ok),
        lvl.filter((w) => !card.has(actKey(w))),
        lvl,
      ];
      const w = rnd(tiers.find((l) => l.length)!);
      card.add(actKey(w));
      return { w, p };
    });
  }
  // kho từ đang dùng: bank[1|2|3] = các từ hiển thị; by = từ -> mục của bộ từ riêng (game.wl); full = kho có sẵn chưa lọc (để tìm chỉ số)
  // Lọc theo nhóm tuổi (Quan): game.age = các nhóm đã chọn -> chỉ giữ từ hợp với ít nhất một nhóm (từ không ghi tuổi luôn được giữ)
  function actBank(): { bank: Bank; by?: Map<string, ListWord>; full?: Bank } {
    const fits = (a?: number, b?: number) => actAgeOk(game.age, a, b);
    if (game.wl && isUsable(deck)) {
      const L = game.lang,
        words = deck.words,
        mk = (f: typeof fits) => {
          const bank: Bank = { 1: [], 2: [], 3: [] },
            by = new Map<string, ListWord>();
          for (const e of words) {
            if (!f(e.a, e.b)) continue;
            const w = (L && e.w[L]) || e.w.en || Object.values(e.w)[0];
            if (w && !by.has(w)) {
              by.set(w, e);
              (bank[e.p] || bank[2]).push(w);
            }
          }
          return { bank, by };
        };
      const r = mk(fits);
      return actBankN(r.bank) >= ACT_AGE_MIN ? r : mk(() => true);
    }
    const full = ACT_WORDS[game.lang || 'en'],
      A = ACT_AGES;
    const bank = Object.fromEntries([1, 2, 3].map((p) => [p, (full[p] || []).filter((_, i) => fits((A[p] || [])[i]))]));
    return { bank: actBankN(bank) >= ACT_AGE_MIN ? bank : full, full };
  }
  function actNewCard() {
    // Bộ từ riêng (game.wl, từ file YAML): mỗi mục có từ + lời giải thích ở từng ngôn ngữ; h = chủ đề + lời giải thích cho gợi ý dần
    const { bank, by, full } = actBank();
    if (by) {
      return actDeal(bank, actOff(), actShown()).map((c) => {
        const e = by.get(c.w)!;
        return {
          ...c,
          x: { ...e.w },
          h: { cat: e.cat || null, tip: e.d || null },
          ...(e.a ? { a: e.a } : {}),
          ...(e.b ? { b: e.b } : {}),
        };
      });
    }
    // x = cùng từ đó trong mọi ngôn ngữ (kho từ các ngôn ngữ xếp cùng thứ tự), để người chơi đoán bằng ngôn ngữ nào cũng được
    return actDeal(bank, actOff(), actShown()).map((e) => {
      if (!full) return e;
      const q = [1, 2, 3].find((l) => (full[l] || []).includes(e.w));
      if (!q) return e;
      const i = full[q].indexOf(e.w),
        a = (ACT_AGES[q] || [])[i];
      return { ...e, x: actTrans(q, i), ...(a ? { a } : {}) };
    });
  }
  // chồng "Thẻ mới" (Quan): còn bao nhiêu thẻ chưa lộ mặt = số từ chưa ra ở cấp ít từ nhất (mỗi thẻ có 1 từ mỗi cấp)
  function actLeft(used: string[]) {
    const { bank } = actBank(),
      off = new Set([...actOff(), ...used.map(actKey)]);
    const n = (p: number) => new Set((bank[p] || []).map(actKey).filter((k) => !off.has(k))).size;
    // lọc theo tuổi làm các cấp lệch nhau (thẻ lấy bù từ cấp khác): đếm theo tổng số từ còn lại
    return ageSel(game.age) ? Math.floor((n(1) + n(2) + n(3)) / 3) : Math.min(...[1, 2, 3].map(n));
  }
  // chồng "Đã dùng" (Quan): act/pile/<key> = {n, k, by, st: 'skip' (đổi thẻ) | 'play' (đã vẽ, pick = từ đã chọn), c: [{w, p}], at}
  const actPileC = (c: CardWord[]) =>
    c.map((x) => ({ w: x.w, p: x.p, ...(x.a ? { a: x.a } : {}), ...(x.b ? { b: x.b } : {}) }));
  const actToPile = (n: number, k: number, st: 'skip' | 'play', c: CardWord[], more: Pile) =>
    net.set(room, `act/pile/t${n}k${k}`, { n, k, st, c: actPileC(c), at: net.now(), ...more }).catch(() => {});
  const actUsed = (c: CardWord[]) => {
    seenAdd('u', c.flatMap(actForms));
    return [...(game.used || []), ...c.map((x) => actKey(x.w))].slice(-200);
  };
  async function actStartTurn(n: number, drawer: string) {
    await deckReady();
    const c = actNewCard(),
      used = actUsed(c),
      left = actLeft(used);
    await net.set(room, `act/t${n}/w`, { c, left });
    await net.set(room, 'stream/act', null).catch(() => {});
    if (n > 1) net.set(room, `act/t${n - 1}/sc`, null).catch(() => {}); // tiếng nói trực tiếp của lượt trước (đoạn hoàn chỉnh vẫn ở v/)
    await save({ turn: { n, drawer, state: 'card', at: net.now(), left, out: outNow(game.ring) }, used });
  }
  // Rút thẻ khác (Quan): người vẽ chạm vào chồng bài -> act/t<n>/more = {k, side}; trọng tài chia thẻ mới (k = số lần rút lại),
  // từ của thẻ cũ đã vào game.used nên thẻ mới tránh chúng. Đồng hồ tự chọn 30 giây tính lại từ đầu.
  async function actRedraw(n: number | null | undefined, v: Again | null) {
    const t = game.turn || {},
      k = Number(v?.k) || 0;
    if (
      !lead() ||
      game.phase !== 'act' ||
      !n ||
      t.n !== n ||
      t.state !== 'card' ||
      !actWord ||
      k <= (actWord.k || 0) ||
      k <= actMoreK
    )
      return;
    // thẻ mới luôn rút từ chồng "Thẻ mới" (trái); thẻ cũ trượt sang chồng "Đã dùng" (phải), prev = thẻ cũ cho hoạt ảnh trên máy người vẽ
    actMoreK = k;
    await deckReady();
    const side = 'L' as const,
      old = actWord.c,
      c = actNewCard(),
      used = actUsed(c),
      left = actLeft(used);
    await net.set(room, `act/t${n}/w`, { c, k, side, left, prev: actPileC(old) });
    actToPile(n, actWord.k || 0, 'skip', old, { by: t.drawer });
    const u = game.turn || {};
    if (u.n !== n || u.state !== 'card') return;
    await save({ turn: { ...u, redraw: k, side, left }, used });
    actPickTimer();
  }
  // người vẽ không chọn thẻ sau 30 giây: tự lấy từ 2 điểm
  function actPickTimer() {
    clearTimeout(actPickTm);
    const t = game.turn || {},
      n = t.n;
    if (lead() && game.phase === 'act' && t.state === 'card')
      actPickTm = setTimeout(() => {
        const u = game.turn || {};
        if (lead() && u.n === n && u.state === 'card') net.set(room, `act/t${n}/pick`, 1);
      }, 30000);
  }
  // pick = số thứ tự từ (vẽ), hoặc {i, m: 'voice'} khi người rút thẻ chọn 🎤 tả bằng lời (Quan)
  const onPick = () => {
    const v = pickV;
    actPicked(actTurn, v && typeof v === 'object' ? +v.i : Number(v), actModeOf(game, v));
  };
  const onMore = () => actRedraw(actTurn, moreV);
  // người vẽ tự bấm "Vẽ xong" (chọn người) hoặc "Bỏ qua" trên máy của mình
  function onCmd() {
    const t = game.turn || {},
      v = cmdV;
    if (!v || !lead() || t.n !== actTurn || t.state !== 'draw') return;
    if (v.k === 'bzOk' || v.k === 'bzNo') return actBuzzJudge(v.k === 'bzOk');
    if (v.k === 'skip') actFinish(null, true);
    else if (v.k === 'ok' && v.by !== t.drawer && canPlay(v.by)) actFinish(v.by);
  }
  // lượt mới: theo dõi thẻ đã chọn và các lượt đoán của lượt đó (mọi máy, để máy nào nhận làm trọng tài cũng có sẵn)
  function actSync() {
    const n = isAct(game) && game.phase === 'act' && game.turn ? game.turn.n : null;
    if (n === actTurn) {
      if (n && (game.turn || {}).state === 'card' && !actPickTm) actPickTimer();
      return;
    }
    actTurn = n;
    actOffs.forEach((f) => f());
    actOffs = [];
    actWord = null;
    actGuesses = [];
    actFinishing = null;
    pickV = moreV = cmdV = bzV = null;
    actMoreK = 0;
    actV0 = null;
    clearTimeout(actPickTm);
    actPickTm = undefined;
    clearTimeout(actAutoTm);
    actAutoTm = undefined;
    if (!n) return;
    actOffs.push(
      net.on<Card>(room, `act/t${n}/w`, (v) => {
        if (v?.c) {
          actWord = v;
          actCheck();
        }
      }),
    );
    // lượt tả bằng lời: lúc người tả gửi đoạn đầu tiên (đồng hồ điểm của người đoán chạy từ đây, Quan)
    // đồng hồ điểm lượt nói: từ lúc người đoán nghe được tiếng đầu tiên = đoạn đầu tiên gửi xong, hoặc sớm hơn khi tiếng đi trực tiếp (sc)
    let v0c: number | null = null,
      v0s: number | null = null;
    const v0 = () => {
      const a = [v0c, v0s].flatMap((at) => at || []);
      actV0 = a.length ? Math.min(...a) : null;
    };
    actOffs.push(
      net.on<Record<string, Clip>>(room, `act/t${n}/v`, (v) => {
        const a = Object.values(v || {}).flatMap((m) => m?.at || []);
        v0c = a.length ? Math.min(...a) : null;
        v0();
      }),
    );
    actOffs.push(
      net.on<Record<string, Clip>>(room, `act/t${n}/sc`, (v) => {
        const a = Object.values(v || {}).flatMap((m) => m?.at || []);
        v0s = a.length ? Math.min(...a) : null;
        v0();
      }),
    );
    actOffs.push(
      net.on<Pick1>(room, `act/t${n}/pick`, (v) => {
        pickV = v;
        if (v != null) onPick();
      }),
    );
    actOffs.push(
      net.on<Again>(room, `act/t${n}/more`, (v) => {
        moreV = v;
        if (v) onMore();
      }),
    );
    actOffs.push(
      net.on<Command & { at?: number }>(room, `act/t${n}/cmd`, (v) => {
        cmdV = v;
        onCmd();
      }),
    );
    actOffs.push(
      net.on<Record<string, Buzz>>(room, `act/t${n}/bz`, (v) => {
        bzV = v;
        actBuzzCheck();
      }),
    );
    actOffs.push(
      net.on<Guesses>(room, `act/t${n}/g`, (v) => {
        actGuesses = Object.entries(v || {})
          .map(([k, m]) => ({ ...m, k }))
          .sort((a, b) => (a.at || 0) - (b.at || 0));
        actCheck();
      }),
    );
    actPickTimer();
  }
  const actCur = (): CardWord | null => {
    const t = game.turn || {};
    return (actWord && t.pick != null && actWord.c[t.pick]) || null;
  };
  function actPicked(n: number | null | undefined, i: number, mode: 'voice' | null) {
    const t = game.turn || {};
    if (!lead() || game.phase !== 'act' || t.n !== n || t.state !== 'card' || !actWord || !actWord.c[i]) return;
    clearTimeout(actPickTm);
    seenAdd('p', actForms(actWord.c[i]));
    beep(880, 0.15);
    save({
      played: [...(game.played || []), actKey(actWord.c[i].w)].slice(-500),
      turn: {
        ...t,
        state: 'draw',
        pick: i,
        mode: mode || null,
        pickAt: net.now(),
        pts: actWord.c[i].p,
        endsAt: net.now() + (game.tDraw || 90) * 1000,
      },
    });
  }
  // 🙋 Giành quyền trả lời bằng giọng nói (Quan, cho bé chưa biết gõ): người đoán bấm 🙋 -> act/t<n>/bz/<k> = {by, at}.
  // Trọng tài lấy lượt bấm sớm nhất hợp lệ (sau lần chấm trước, không bị cấm), dừng đồng hồ: turn.buzz = {by, at}, paused.
  // Bé nói to đáp án; chủ phòng (R.buzz) hoặc người vẽ (cmd bzOk / bzNo) chấm. Sai: chạy tiếp, bé đó chờ ACT_BZ_BAN mới bấm lại.
  function actBuzzCheck() {
    const t = game.turn || {};
    if (
      !lead() ||
      game.say !== true ||
      game.phase !== 'act' ||
      t.state !== 'draw' ||
      t.paused ||
      t.buzz ||
      actFinishing === t.n
    )
      return;
    const since = t.bzLast || t.pickAt || 0,
      ban = t.bzBan || {},
      now = net.now();
    const b = Object.values(bzV || {})
      .filter((x) => x && x.at > since && x.by !== t.drawer && canPlay(x.by) && !((ban[x.by] || 0) > x.at))
      .sort((a, c) => a.at - c.at)[0];
    if (!b) return;
    beep(990, 0.25);
    save({ turn: { ...t, buzz: { by: b.by, at: b.at }, paused: true, remain: Math.max(0, (t.endsAt || 0) - now) } });
  }
  function actBuzzJudge(ok: boolean) {
    const t = game.turn || {};
    if (game.phase !== 'act' || t.state !== 'draw' || !t.buzz) return;
    if (ok) return actFinish(t.buzz.by);
    const now = net.now();
    beep(330, 0.4);
    save({
      turn: {
        ...t,
        buzz: null,
        paused: null,
        remain: null,
        endsAt: now + (t.remain || 0),
        bzLast: now,
        bzBan: { ...(t.bzBan || {}), [t.buzz.by]: now + ACT_BZ_BAN },
      },
    });
  }
  // lúc người thắng gõ đáp án đúng (lượt đoán khớp gần nhất); không có thì là bây giờ (người vẽ chấm tay)
  function actWinAt(id: string) {
    const bz = (game.turn || {}).buzz;
    if (bz && bz.by === id) return bz.at;
    const cur = actCur(),
      m = cur && actGuesses.filter((g) => g.by === id && actMatch(g.text, actForms(cur).join('|'))).pop();
    const v = !m && actGuesses.filter((g) => g.by === id && g.voice).pop(); // 🙋 trả lời bằng giọng nói: tính từ lúc gửi
    return m && m.at ? m.at : v && v.at ? v.at : net.now();
  }
  function actCheck() {
    const t = game.turn || {},
      cur = actCur();
    if (!lead() || t.state !== 'draw' || !cur) return;
    const hit = actGuesses.find((g) => g.by !== t.drawer && canPlay(g.by) && actMatch(g.text, actForms(cur).join('|')));
    if (hit && !t.buzz) actFinish(hit.by);
  }
  // Gợi ý dần (Quan, tuỳ chọn game.hints): trọng tài ghi chủ đề / câu gợi ý vào turn khi tới 1/3 và 2/3 thời gian, điểm của lượt bớt theo
  function actGiveHint(st: 1 | 2) {
    const t = game.turn || {},
      cur = actCur(),
      key = game.gameId + ':' + t.n + ':' + st;
    if (!lead() || !cur || actHintAt === key || actFinishing === t.n) return;
    actHintAt = key;
    const h = actHintOf(cur, game.lang);
    if (!h) return;
    // bộ từ riêng có thể thiếu chủ đề / lời giải thích: bỏ bậc đó, không trừ điểm
    const tip = st >= 2 ? h.tip : null,
      given = (h.cat ? 1 : 0) + (tip ? 1 : 0);
    if (!given || (st >= 2 && !tip && t.hint)) return;
    beep(660, 0.12);
    save({
      turn: {
        ...t,
        hint: st,
        cat: h.cat || null,
        tip,
        tips: tip ? h.tips || null : null,
        pts: actHintPts(cur.p, given),
      },
    });
  }
  const goalOf = () => game.goal ?? Infinity;
  // Máy C bấm tay (chấm người đoán / bỏ qua / kết thúc) cũng đi qua đây, kể cả khi lúc đó máy C chưa lấy lại quyền trọng tài
  function actFinish(winner: string | null, skip?: boolean, cheat?: boolean, blk?: boolean) {
    const t = game.turn || {};
    if (game.phase !== 'act' || t.state !== 'draw' || actFinishing === t.n) return;
    actFinishing = t.n;
    if (t.mode === 'voice') setTimeout(() => net.set(room, `act/t${t.n}/sc`, null).catch(() => {}), 8000); // mẩu nghe trực tiếp không cần giữ
    const cur = actCur(),
      card = (cur && cur.p) || t.pts || 0,
      pos = { ...(game.pos || {}) },
      moved: Record<string, number> = {};
    // Tính điểm (Quan, để 2 người chơi không luôn bằng điểm): người vẽ luôn được trọn điểm của thẻ; người đoán được trọn điểm
    // nếu đúng trong ACT_FULL_MS đầu, sau đó ít dần theo thời gian (không quá người vẽ, ít nhất 1). Hết giờ / bỏ qua: không ai được, không trừ.
    const pts = winner
        ? actGuessPts(game, t, actWinAt(winner), card, t.mode === 'voice' ? actV0 || Infinity : null)
        : card,
      dp = winner && game.both !== false ? card : 0;
    if (winner) {
      moved[winner] = pts;
      if (dp && t.drawer) moved[t.drawer] = (moved[t.drawer] || 0) + dp;
    }
    const from: Record<string, number> = {};
    for (const id of Object.keys(moved)) from[id] = pos[id] || 0; // để trọng tài huỷ lượt (ăn gian) trả quân về chỗ cũ
    for (const [id, d] of Object.entries(moved)) pos[id] = Math.max(0, Math.min(goalOf(), (pos[id] || 0) + d));
    const champ = Object.keys(pos).filter((id) => pos[id] >= goalOf());
    if (winner) {
      beep(1000, 0.3);
      if (fx.cheer) fx.cheer();
    } else beep(cheat ? 300 : 440, 0.6);
    const got = winner
      ? t.buzz && t.buzz.by === winner
        ? { voice: true }
        : actGot(actGuesses, winner, cur, game.lang)
      : null;
    if (actWord)
      actToPile(t.n!, actWord.k || 0, 'play', actWord.c, {
        by: t.drawer,
        pick: t.pick,
        ...(winner ? {} : { miss: true }),
        ...(t.mode === 'voice' ? { mode: 'voice' } : {}),
      });
    const wx = cur ? actWx(cur, game.lang) : null;
    net
      .set(room, `act/t${t.n}/res`, {
        drawer: t.drawer,
        word: cur ? cur.w.split('|')[0] : '?',
        wx,
        pts,
        hint: t.hint || null,
        winner: winner || null,
        skip: skip ? true : null,
        cheat: cheat ? true : null,
        blk: blk ? true : null,
        card,
        dp: dp || null,
        got,
        mode: t.mode || null,
      })
      .catch(() => {});
    save({
      pos,
      champ: champ.length ? champ : null,
      turn: {
        ...t,
        state: 'done',
        paused: null,
        winner: winner || null,
        skip: !winner && skip ? true : null,
        cheat: cheat ? true : null,
        blk: blk ? true : null,
        buzz: null,
        card,
        dp: dp || null,
        gpts: winner ? pts : null,
        word: cur ? cur.w.split('|')[0] : '?',
        wx,
        got,
        moved,
        from,
        doneAt: blk ? net.now() - ACT_NEXT_MS + 4000 : net.now(),
      },
    }); // 🚫 lượt bị chặn: sang lượt sau sau 4 giây
  }
  // Báo ăn gian (Quan): chủ phòng là trọng tài, thấy người vẽ viết chữ lên tranh (hay gian lận kiểu khác) thì huỷ lượt.
  // Đang vẽ: kết thúc lượt, không ai được điểm. Đã có người đoán đúng: lấy lại điểm của người vẽ và người đoán, quân lùi về chỗ cũ.
  // Lượt vẫn mất (sang người kế tiếp như bình thường). Chỉ máy C gọi; giống chấm tay, không cần đang giữ quyền trọng tài.
  function actCheat() {
    const t = game.turn || {};
    if (!isAct(game) || game.phase !== 'act' || t.cheat) return;
    if (t.state === 'draw') return actFinish(null, false, true);
    if (t.state !== 'done' || !t.winner) return;
    const pos = { ...(game.pos || {}) };
    for (const [id, d] of Object.entries(t.moved || {}))
      pos[id] = t.from && t.from[id] != null ? t.from[id] : Math.max(0, (pos[id] || 0) - d);
    const champ = Object.keys(pos).filter((id) => pos[id] >= goalOf());
    clearTimeout(actAutoTm);
    actAutoTm = undefined;
    beep(300, 0.6);
    net
      .update(room, `act/t${t.n}/res`, { winner: null, cheat: true, cheatW: t.winner, pts: 0, dp: null, got: null })
      .catch(() => {});
    save({
      pos,
      champ: champ.length ? champ : null,
      turn: {
        ...t,
        winner: null,
        cheat: true,
        cheatW: t.winner,
        gpts: null,
        dp: null,
        got: null,
        moved: {},
        doneAt: net.now(),
      },
    });
  }
  function actNextTurn() {
    // khoá theo ván + lượt: sau "Chơi lại" lượt 1 của ván mới không bị chặn vì ván cũ đã từng sang lượt từ lượt 1
    const t = game.turn || {},
      key = game.gameId + ':' + t.n;
    if (game.phase !== 'act' || t.state !== 'done' || actAutoN === key) return;
    actAutoN = key;
    if (game.champ) return save({ phase: 'final' });
    save({ turn: { ...t, go: net.now() } }); // đếm ngược trên mọi máy dừng ngay, không chờ chia thẻ mới
    const ring = game.ring || [],
      k = ring.indexOf(t.drawer!);
    let nx = ring[(k + 1) % ring.length];
    // người kế tiếp đang online và không bị chặn; không có thì người không bị chặn kế tiếp
    const nxt = (f: (id: string) => boolean) => {
      for (let j = 1; j <= ring.length; j++) {
        const id = ring[(k + j) % ring.length];
        if (f(id)) return id;
      }
      return null;
    };
    nx = nxt((id) => !isBlk(id) && !!players[id]?.online) || nxt((id) => !isBlk(id)) || nx;
    actStartTurn((t.n || 0) + 1, nx);
  }
  // tự sang lượt sau ACT_NEXT_MS sau khi lộ đáp án (tính từ turn.doneAt = giờ máy chủ, nên mọi máy đếm ngược giống nhau
  // và máy mới nhận làm trọng tài không chờ lại từ đầu)
  function actAuto() {
    const t = game.turn || {};
    if (!lead() || !isAct(game) || game.phase !== 'act' || t.state !== 'done' || actAutoTm) return;
    actAutoTm = setTimeout(
      () => {
        actAutoTm = undefined;
        const u = game.turn || {};
        if (u.n === t.n && u.doneAt !== t.doneAt) return actAuto();
        if (lead() && u.n === t.n && u.state === 'done' && game.phase === 'act') actNextTurn();
      },
      Math.max(0, (t.doneAt || net.now()) + ACT_NEXT_MS - net.now()),
    );
  }
  // Kết thúc sớm (máy C): lượt đang dở không tính, ai dẫn đầu bàn cờ lúc này thì thắng (hòa thì cùng thắng)
  function actEnd() {
    const t = game.turn || {};
    if (!isAct(game) || game.phase !== 'act') return;
    actFinishing = t.n;
    clearTimeout(actAutoTm);
    actAutoTm = undefined;
    clearTimeout(actPickTm);
    const pos = game.pos || {},
      who = (game.ring || []).filter((id) => !isBlk(id)),
      top = Math.max(0, ...who.map((id) => pos[id] || 0));
    const champ = top > 0 ? who.filter((id) => (pos[id] || 0) === top) : null;
    beep(660, 0.3);
    return save({ phase: 'final', champ, ended: true, turn: t.state === 'done' ? t : { ...t, paused: null } });
  }
  // Hết giờ (Quan: Lilly gõ đúng "tornado" mà không được tính). Máy trọng tài vừa thức dậy / vừa nhận quyền có thể thấy đồng hồ
  // hết giờ trước khi lượt đoán (và lệnh "đoán đúng" của máy người vẽ) kịp về, nên lượt bị chấm "không ai đoán được".
  // Vì vậy trước khi chấm hết giờ, đọc lại lượt đoán / lệnh từ máy chủ; ai gõ đúng trước khi hết giờ (+ACT_LATE) vẫn được tính.
  const ACT_LATE = 2000;
  let actUpN: number | null = null;
  async function actTimeUp(n: number) {
    if (actUpN === n || actFinishing === n) return;
    actUpN = n;
    const wait = <T>(p: Promise<T | null>) =>
      Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), 5000))]).catch(() => null);
    const [g, cmd, w] = await Promise.all([
      wait(net.get<Guesses>(room, `act/t${n}/g`)),
      wait(net.get<Command & { at?: number }>(room, `act/t${n}/cmd`)),
      actWord ? null : wait(net.get<Card>(room, `act/t${n}/w`)),
    ]);
    const t = game.turn || {};
    if (!lead() || game.phase !== 'act' || t.n !== n || t.state !== 'draw' || t.paused || actFinishing === n) {
      actUpN = null;
      return;
    }
    if (w && w.c && !actWord) actWord = w;
    if (g)
      actGuesses = Object.entries(g)
        .map(([k, m]) => ({ ...m, k }))
        .sort((a, b) => (a.at || 0) - (b.at || 0));
    const end = (t.endsAt || 0) + ACT_LATE,
      ok = (id?: string) => id && id !== t.drawer && canPlay(id);
    if (cmd && cmd.k === 'ok' && ok(cmd.by) && (cmd.at || 0) <= end) return actFinish(cmd.by);
    if (cmd && cmd.k === 'skip' && (cmd.at || 0) <= end) return actFinish(null, true);
    const cur = actCur(),
      hit = cur && actGuesses.find((m) => ok(m.by) && (m.at || 0) <= end && actMatch(m.text, actForms(cur).join('|')));
    actFinish(hit ? hit.by : null);
  }
  // đồng hồ: hết giờ, gợi ý dần
  const tickTm = setInterval(() => {
    if (!lead()) return;
    if (isChain(game) && game.phase === 'chain' && !game.paused && !game.up && (game.endsAt || 0) - net.now() <= 0) {
      beep(440, 0.6);
      save({ up: true, upAt: net.now() });
    }
    chainCheck();
    actAuto();
    const t = game.turn || {};
    if (!isAct(game) || game.phase !== 'act' || t.state !== 'draw' || t.paused) return;
    const left = (t.endsAt || 0) - net.now();
    if (game.hints && left > 0) {
      const st = actHintStage(game, t, net.now());
      if (st && st > (t.hint || 0)) actGiveHint(st);
    }
    if (left <= 0) actTimeUp(t.n!);
  }, 250);
  // 🚫 vừa chặn người đang vẽ / tả: lượt kết thúc ngay, không ai được điểm; đang chọn thẻ: thẻ vào chồng "Đã dùng", sang người kế tiếp.
  // Người đang giành quyền trả lời 🙋 bị chặn: huỷ lượt trả lời đó, đồng hồ chạy tiếp
  function blkCheck() {
    const t = game.turn || {};
    if (!lead() || !isAct(game) || game.phase !== 'act' || actFinishing === t.n) return;
    if (isBlk(t.drawer) && t.state === 'draw') return actFinish(null, false, false, true);
    if (isBlk(t.drawer) && t.state === 'card') {
      actFinishing = t.n;
      clearTimeout(actPickTm);
      if (actWord) actToPile(t.n!, actWord.k || 0, 'skip', actWord.c, { by: t.drawer });
      return save({
        turn: { ...t, state: 'done', blk: true, winner: null, word: null, doneAt: net.now() - ACT_NEXT_MS + 4000 },
      });
    }
    if (t.state === 'draw' && t.buzz && isBlk(t.buzz.by)) {
      const now = net.now();
      save({ turn: { ...t, buzz: null, paused: null, remain: null, endsAt: now + (t.remain || 0), bzLast: now } });
    }
  }
  const blkUn = watchBlocked(room, () => {
    blkCheck();
    chainCheck();
  });
  subs.push(
    net.on<{ id: string }>(room, 'judge', (v) => {
      judge = v;
      changed();
    }),
  );
  subs.push(
    net.on<Partial<Seen>>(room, 'actSeen', (v) => {
      seen = { p: (v && v.p) || [], u: (v && v.u) || [] };
    }),
  );
  subs.push(
    net.on<Players>(room, 'players', (v) => {
      players = v || {};
      chainCheck();
    }),
  );
  subs.push(
    net.on<RefereeGame>(room, 'game', (v) => {
      game = v || {};
      if (game.phase === 'lobby') deck = null;
      actSync();
      chSync();
      actAuto();
      chainCheck();
      archive();
      actBuzzCheck();
      blkCheck();
    }),
  );
  const beatTm = o.watch ? null : setInterval(beat, JUDGE_BEAT);
  if (!o.watch) beat(); // khán giả: chỉ xem, không nhận làm trọng tài
  return R;
}
export const setCurRef = (value: typeof curRef) => {
  curRef = value;
};
