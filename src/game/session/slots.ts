import { type Maybe } from '../maybe';
import { type Player, type Players } from '../ProfileForm';
import { DEVICE_ID, newId, setDeviceId, setSlotClaimed } from './device';
import { net, netKind } from './connection';
import { nameKey, nameTaken, nameTakenMsg } from '../rules/people';
import { playKind } from '../rules/kinds';
import { setLeaveGuard } from '../navigation';
import { I18N } from '../../i18n';

// The player has just left a room with ⬅: do not join it again by itself.
export let noAuto = false;
export function readNoAuto() {
  try {
    noAuto = !!sessionStorage.getItem('santa-noauto');
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
}

// Kiểm tra lại trên dữ liệu mới nhất ngay trước khi ghi (máy đã vào với tên này rồi thì cho vào lại)
export async function checkName(room: string, me: string, name: string, old: Player) {
  if (old.name && nameKey(old.name) === nameKey(name)) return;
  const players = await net.get<Players>(room, 'players');
  if (nameTaken(players, name, me)) throw new Error(nameTakenMsg(players, name, me));
}

// 📱 Vào lại bằng máy khác (Quan): máy C tạo mã một lần players/<id>/swap; máy mới mở ?join=&as=<id>&swap=<mã> thì nhận mã máy cũ
// (DEVICE_ID) và ghi players/<id>/gen = mã. Máy nào giữ mã máy đó mà gen khác gen của tab mình thì đã bị thay: không vào, tự rời phòng.
type Slot = Player & { swap?: string; gen?: string };
const genKey = (room: string) => 'santa-gen:' + room;
export const myGen = (room: string) => {
  try {
    return sessionStorage.getItem(genKey(room)) || '';
  } catch (e) {
    return '';
  }
};
export async function claimSlot(room: string, pid: string, tok: string) {
  const p = await net.get<Slot>(room, `players/${pid}`);
  if (!p || !p.name || p.swap !== tok) return false;
  await net.update(room, `players/${pid}`, { swap: null, gen: tok });
  setDeviceId(pid);
  setSlotClaimed(true);
  noAuto = false;
  try {
    sessionStorage.setItem('santa-device', pid);
    sessionStorage.setItem(genKey(room), tok);
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  savePid(room, pid, tok);
  return true;
}

// Nhớ mã người chơi theo phòng trong localStorage (BUG-02, playtest 20.12): đóng tab / trình duyệt xoá tab / mở lại link trong tab mới
// thì sessionStorage mất, máy có mã mới và không vào lại được chỗ cũ. Mở lại ?join=<phòng> trên cùng trình duyệt thì lấy lại mã cũ.
type SavedId = { id: string; gen: string; t: number };
const PIDS = 'santa-pids';
const pidKey = (room: string) => netKind() + ':' + room;
const readPids = (): Record<string, SavedId> => {
  try {
    const o = JSON.parse(localStorage.getItem(PIDS)!);
    return o && typeof o === 'object' ? o : {};
  } catch (e) {
    return {};
  }
};
export const savedPid = (room: string) => readPids()[pidKey(room)] || null;
export function savePid(room: string, id: string, gen: string) {
  try {
    const o = readPids();
    o[pidKey(room)] = { id, gen: gen || '', t: Date.now() };
    const keep = Object.entries(o)
      .sort((a, b) => (b[1].t || 0) - (a[1].t || 0))
      .slice(0, 12);
    localStorage.setItem(PIDS, JSON.stringify(Object.fromEntries(keep)));
  } catch (e) {}
}
function forgetPid(room: string, id: string) {
  try {
    const o = readPids();
    if (o[pidKey(room)] && o[pidKey(room)].id === id) {
      delete o[pidKey(room)];
      localStorage.setItem(PIDS, JSON.stringify(o));
    }
  } catch (e) {}
}

// Dùng mã người chơi đã lưu (chỉ khi máy hiện tại chưa có trong phòng mà mã cũ thì còn)
export function adoptPid(room: string, sv: SavedId) {
  setDeviceId(sv.id);
  try {
    sessionStorage.setItem('santa-device', sv.id);
    if (sv.gen) sessionStorage.setItem(genKey(room), sv.gen);
    else sessionStorage.removeItem(genKey(room));
  } catch (e) {}
}

// ↩️ "Đó là mình" (BUG-02): tên đã có người giữ nhưng máy đó không còn chạy (mất mạng, hết pin, tab bị đóng, máy khác…).
// Hỏi máy cũ: ghi players/<id>/ping = mã; máy còn chạy trả lời players/<id>/pong = mã ngay (answerPing). Không ai trả lời sau
// PING_MS thì nhận chỗ đó như mã 📱 của người dẫn (gen mới: máy cũ nếu sống lại sẽ tự rời phòng). Không cần chờ Firebase báo offline.
const PING_MS = 3500;
export async function reclaimSlot(room: string, pid: string) {
  const p = await net.get<Slot>(room, `players/${pid}`);
  if (!p || !p.name || p.host) throw new Error(I18N.t('rjUsed'));
  const tok = newId();
  const alive = await new Promise<boolean>((ok) => {
    let off: (() => void) | null = null,
      done = false;
    const end = (v: boolean) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      if (off) off();
      ok(v);
    };
    const tm = setTimeout(() => end(false), PING_MS);
    off = net.on(room, `players/${pid}/pong`, (v) => {
      if (v === tok) end(true);
    });
    net.set(room, `players/${pid}/ping`, { k: tok, at: net.now() }).catch(() => end(false));
  });
  if (alive) {
    net.set(room, `players/${pid}/ping`, null).catch(() => {});
    throw new Error(I18N.t('rjLive', { name: p.name }));
  }
  await net.update(room, `players/${pid}`, { gen: tok, ping: null, pong: null, swap: null });
  setDeviceId(pid);
  setSlotClaimed(true);
  try {
    sessionStorage.setItem('santa-device', pid);
    sessionStorage.setItem(genKey(room), tok);
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  savePid(room, pid, tok);
  return p;
}

// Máy đang chơi: trả lời ngay khi một máy khác hỏi "máy này còn chạy không?"
export const answerPing = (room: string, me: string) =>
  net.on<{ k?: string }>(room, `players/${me}/ping`, (v) => {
    if (v && v.k && DEVICE_ID === me) net.set(room, `players/${me}/pong`, v.k).catch(() => {});
  });

// Loads the page again at the entrance of the room
function joinAgain(room: string) {
  const mode = location.search
    .slice(1)
    .split('&')
    .filter((pair) => /^(mode|lan)=/.test(pair));
  location.replace(`${location.pathname}?${[`join=${room}`, ...mode].join('&')}`);
}

// Máy này đã được thay: lấy mã máy mới, quay về trang vào phòng và báo cho người dùng
function replacedOut(room: string, stop: () => void) {
  stop(); // bỏ onDisconnect, để máy mới không bị báo là offline
  forgetPid(room, DEVICE_ID);
  setDeviceId(newId());
  try {
    sessionStorage.setItem('santa-device', DEVICE_ID);
    sessionStorage.removeItem(genKey(room));
    sessionStorage.setItem('santa-noauto', '1');
    sessionStorage.setItem('santa-replaced', room);
  } catch (e) {}
  setLeaveGuard(null);
  joinAgain(room);
}
let following = false;
export function followGame(
  room: string,
  kind: ReturnType<typeof playKind>,
  g: Maybe<{ phase?: string; play?: string | null }>,
) {
  if (!g || !g.phase || playKind(g) === kind) return false;
  if (following) return true;
  following = true;
  setLeaveGuard(null);
  try {
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  joinAgain(room);
  return true;
}

// Gọi khi vào phòng (Tam sao / Activity): đã bị thay thì không cho vào; trả về hàm theo dõi để máy cũ sống lại cũng tự rời đi
export async function guardSlot(room: string, me: string) {
  const g = await net.get<string>(room, `players/${me}/gen`);
  if (g && g !== myGen(room)) {
    forgetPid(room, DEVICE_ID);
    setDeviceId(newId());
    try {
      sessionStorage.setItem('santa-device', DEVICE_ID);
    } catch (e) {}
    throw new Error(I18N.t('rjReplaced'));
  }
}
export const watchSlot = (room: string, me: string, stop: () => void) =>
  net.on(room, `players/${me}/gen`, (g) => {
    if (g && g !== myGen(room)) replacedOut(room, stop);
  });
