import { rememberRoom } from './recent-rooms';
import { watchNotice } from './notice';
import { watchClosed } from './closed';
import { watchBlockedMe } from './blocked';

// The room this device plays in, and the room it hosts
export let curRoom = '';
export function enterRoom(room: string) {
  curRoom = room;
  rememberRoom(room);
  watchClosed(room);
  watchNotice(room);
  watchBlockedMe(room);
}
export let hostingRoom = '';
export const setHostingRoom = (value: typeof hostingRoom) => {
  hostingRoom = value;
};
export const setCurRoom = (value: typeof curRoom) => {
  curRoom = value;
};
