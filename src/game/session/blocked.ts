import { type Maybe } from '../maybe';
import { useSyncExternalStore } from 'react';
import { hostingRoom } from './room';
import { ntDing } from './notice';
import { DEVICE_ID } from './device';
import { net } from './connection';
import { dialogs } from '../dialogs';

/* ---- 🚫 Chặn / bỏ chặn người chơi (Quan, FEAT-07) ----
   Chỉ máy chủ phòng (máy C, không phải khán giả) ghi rooms/<room>/blocked/<id> = {at, name}; bỏ chặn = xoá. Nằm ngoài game nên giữ qua
   tải lại trang, mất mạng / vào lại và "Chơi lại". Người bị chặn vẫn ở trong phòng và xem như khán giả; điểm và lịch sử giữ nguyên.
   Trọng tài bỏ qua họ (không vẽ / tả, không đoán, không ghi điểm). Bỏ chặn: chơi lại từ lượt / bước sau (turn.out / game.out = ai đang bị chặn
   lúc lượt / bước bắt đầu). BLK = bản sao trên máy này; watchBlocked(room, cb) báo mọi thay đổi. */
type BlockedList = Record<string, { at?: number; name?: string }>;
let BLK: BlockedList = {};
let blkRoom = '';
let blkOff: (() => void) | null = null;
const blkCbs = new Set<() => void>();
export const isBlk = (id: Maybe<string>) => !!(id && BLK[id]);
export function watchBlocked(room: string, cb: () => void) {
  blkCbs.add(cb);
  if (blkRoom === room) {
    cb();
    return () => void blkCbs.delete(cb);
  }
  if (blkOff) blkOff();
  blkRoom = room;
  BLK = {};
  blkOff = net.on(room, 'blocked', (v: BlockedList | null) => {
    BLK = v || {};
    blkCbs.forEach((f) => {
      try {
        f();
      } catch (e) {
        console.warn('blocked', e);
      }
    });
  });
  return () => void blkCbs.delete(cb);
}

// Máy người chơi: báo "bạn đã thành khán giả" / "bạn được chơi lại" (mỗi lần đổi một lần; tải lại trang khi vẫn bị chặn thì nhắc lại một lần)
let blkMeRoom = '';
let blockedMe = false;
const readers = new Set<() => void>();
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}
export const useBlockedMe = () => useSyncExternalStore(subscribe, () => blockedMe);

export function watchBlockedMe(room: string) {
  if (!room || blkMeRoom === room || room === hostingRoom) return;
  blkMeRoom = room;
  const key = 'santa-blk:' + room,
    get = () => {
      try {
        return sessionStorage.getItem(key) || '';
      } catch (e) {
        return '';
      }
    };
  const put = (v: string) => {
    try {
      v ? sessionStorage.setItem(key, v) : sessionStorage.removeItem(key);
    } catch (e) {}
  };
  const pop = (on: boolean) => {
    dialogs.showBlocked(on);
    ntDing();
  };
  watchBlocked(room, () => {
    const me = DEVICE_ID,
      b = BLK[me],
      seen = get();
    blockedMe = !!b;
    readers.forEach((reader) => reader());
    if (b) {
      const at = String(b.at || 1);
      if (seen !== at) {
        put(at);
        pop(true);
      }
    } else if (seen) {
      put('');
      pop(false);
    }
  });
}
