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
export async function checkName(room: any, me: any, name: any, old: any) {
  if (old.name && nameKey(old.name) === nameKey(name)) return;
  const players: any = await net.get(room, 'players');
  if (nameTaken(players, name, me)) throw new Error(nameTakenMsg(players, name, me));
}

// 📱 Vào lại bằng máy khác (Quan): máy C tạo mã một lần players/<id>/swap; máy mới mở ?join=&as=<id>&swap=<mã> thì nhận mã máy cũ
// (DEVICE_ID) và ghi players/<id>/gen = mã. Máy nào giữ mã máy đó mà gen khác gen của tab mình thì đã bị thay: không vào, tự rời phòng.
const genKey = (room: any) => 'santa-gen:' + room;
export const myGen = (room: any) => {
  try {
    return sessionStorage.getItem(genKey(room)) || '';
  } catch (e) {
    return '';
  }
};
export async function claimSlot(room: any, pid: any, tok: any) {
  const p: any = await net.get(room, `players/${pid}`);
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
const PIDS = 'santa-pids';
const pidKey = (room: any) => netKind() + ':' + room;
const readPids = () => {
  try {
    const o = JSON.parse(localStorage.getItem(PIDS)!);
    return o && typeof o === 'object' ? o : {};
  } catch (e) {
    return {};
  }
};
export const savedPid = (room: any) => readPids()[pidKey(room)] || null;
export function savePid(room: any, id: any, gen: any) {
  try {
    const o = readPids();
    o[pidKey(room)] = { id, gen: gen || '', t: Date.now() };
    const keep = Object.entries(o)
      .sort((a, b) => ((b[1] as any).t || 0) - ((a[1] as any).t || 0))
      .slice(0, 12);
    localStorage.setItem(PIDS, JSON.stringify(Object.fromEntries(keep)));
  } catch (e) {}
}
function forgetPid(room: any, id: any) {
  try {
    const o = readPids();
    if (o[pidKey(room)] && o[pidKey(room)].id === id) {
      delete o[pidKey(room)];
      localStorage.setItem(PIDS, JSON.stringify(o));
    }
  } catch (e) {}
}

// Dùng mã người chơi đã lưu (chỉ khi máy hiện tại chưa có trong phòng mà mã cũ thì còn)
export function adoptPid(room: any, sv: any) {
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
export async function reclaimSlot(room: any, pid: any) {
  const p: any = await net.get(room, `players/${pid}`);
  if (!p || !p.name || p.host) throw new Error(I18N.t('rjUsed'));
  const tok = newId();
  const alive: any = await new Promise((ok) => {
    let off: any = null,
      done = false;
    const end: any = (v: any) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      if (off) off();
      ok(v);
    };
    const tm = setTimeout(() => end(false), PING_MS);
    off = net.on(room, `players/${pid}/pong`, (v: any) => {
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
export const answerPing: any = (room: any, me: any) =>
  net.on(room, `players/${me}/ping`, (v: any) => {
    if (v && v.k && DEVICE_ID === me) net.set(room, `players/${me}/pong`, v.k).catch(() => {});
  });

// Máy này đã được thay: lấy mã máy mới, quay về trang vào phòng và báo cho người dùng
function replacedOut(room: any, stop: any) {
  if (stop) stop(); // bỏ onDisconnect, để máy mới không bị báo là offline
  forgetPid(room, DEVICE_ID);
  setDeviceId(newId());
  try {
    sessionStorage.setItem('santa-device', DEVICE_ID);
    sessionStorage.removeItem(genKey(room));
    sessionStorage.setItem('santa-noauto', '1');
    sessionStorage.setItem('santa-replaced', room);
  } catch (e) {}
  setLeaveGuard(null);
  location.replace(
    location.pathname +
      `?join=${room}` +
      location.search
        .replace(/^\?/, '&')
        .split('&')
        .filter((kv) => /^(mode|lan)=/.test(kv))
        .map((kv) => '&' + kv)
        .join(''),
  );
}
let following = false;
export function followGame(room: any, kind: any, g: any) {
  if (!g || !g.phase || playKind(g) === kind) return false;
  if (following) return true;
  following = true;
  setLeaveGuard(null);
  try {
    sessionStorage.removeItem('santa-noauto');
  } catch (e) {}
  location.replace(
    location.pathname +
      `?join=${room}` +
      location.search
        .replace(/^\?/, '&')
        .split('&')
        .filter((kv) => /^(mode|lan)=/.test(kv))
        .map((kv) => '&' + kv)
        .join(''),
  );
  return true;
}

// Gọi khi vào phòng (Tam sao / Activity): đã bị thay thì không cho vào; trả về hàm theo dõi để máy cũ sống lại cũng tự rời đi
export async function guardSlot(room: any, me: any) {
  const g: any = await net.get(room, `players/${me}/gen`);
  if (g && g !== myGen(room)) {
    forgetPid(room, DEVICE_ID);
    setDeviceId(newId());
    try {
      sessionStorage.setItem('santa-device', DEVICE_ID);
    } catch (e) {}
    throw new Error(I18N.t('rjReplaced'));
  }
}
export const watchSlot: any = (room: any, me: any, stop: any) =>
  net.on(room, `players/${me}/gen`, (g: any) => {
    if (g && g !== myGen(room)) replacedOut(room, stop());
  });
