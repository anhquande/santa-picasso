// Telephone and Activity: this device becomes a player with a name and an avatar
import { type Player } from '../ProfileForm';
import { leaveRoom } from './hooks';
import { startPlay, startReferee, type PlayerPlay } from './play-store';

const MAX_NAME = 20;

async function enterAsPlayer(room: string, wantedName: string, wantedAvatar: string | null) {
  if (!(await net.get(room, 'game'))) throw new Error(t_('roomNotFound', { room }));
  await assertOpen(room);
  await uniqueTabId();
  await guardSlot(room, DEVICE_ID);
  const path = `players/${DEVICE_ID}`;
  const before: Player = (await net.get(room, path)) || {};
  const name = (wantedName || before.name || '').trim().slice(0, MAX_NAME) || '?';
  await checkName(room, DEVICE_ID, name, before);
  const avatar = [wantedAvatar, before.av].find((one) => one && AVATARS.includes(one)) || null;
  await net.update(room, path, { name, at: before.at || net.now(), av: avatar });
  localStorage.setItem('santa-name', name);
  if (avatar) localStorage.setItem('santa-av', avatar);

  (history.state?.scr === 'chain' ? navSet : navPush)('chain', `?join=${room}`);
  const stopPresence = net.presence(room, `${path}/online`);
  watchSlot(room, DEVICE_ID, () => stopPresence);
  answerPing(room, DEVICE_ID);
  savePid(room, DEVICE_ID, myGen(room));
  document.body.classList.add('chainP');
  document.getElementById('btnHome')!.onclick = leaveRoom;
  wakeLock();
  setRoomChip(room);
  startReferee(room);
  return { name, avatar };
}

export async function enterGame(
  kind: PlayerPlay['kind'],
  room: string,
  wantedName: string,
  wantedAvatar: string | null,
) {
  startPlay({ kind, room, ...(await enterAsPlayer(room, wantedName, wantedAvatar)) });
}
