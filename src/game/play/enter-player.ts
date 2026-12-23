// Telephone and Activity: this device becomes a player with a name and an avatar
import { type Player } from '../ProfileForm';
import { leaveRoom } from './hooks';
import { startPlay, startReferee, type PlayerPlay } from './play-store';
import { answerPing, checkName, guardSlot, myGen, savePid, watchSlot } from '../session/slots';
import { enterRoom } from '../session/room';
import { DEVICE_ID, uniqueTabId } from '../session/device';
import { net } from '../session/connection';
import { assertOpen } from '../session/closed';
import { AVATARS } from '../rules/people';
import { navPush, navSet } from '../navigation';
import { wakeLock } from '../browser';
import { I18N } from '../../i18n';

const MAX_NAME = 20;

async function enterAsPlayer(room: string, wantedName: string, wantedAvatar: string | null) {
  if (!(await net.get(room, 'game'))) throw new Error(I18N.t('roomNotFound', { room }));
  await assertOpen(room);
  await uniqueTabId();
  await guardSlot(room, DEVICE_ID);
  const path = `players/${DEVICE_ID}`;
  const before: Player = (await net.get(room, path)) || {};
  const name = (wantedName || before.name || '').trim().slice(0, MAX_NAME) || '?';
  await checkName(room, DEVICE_ID, name, before);
  const avatar = [wantedAvatar, before.av].find((one) => one && AVATARS.includes(one)) || null;
  await net.update(room, path, { name, at: before.at || net.now(), av: avatar, editing: null });
  localStorage.setItem('santa-name', name);
  if (avatar) localStorage.setItem('santa-av', avatar);

  (history.state?.scr === 'chain' ? navSet : navPush)('chain', `?join=${room}`);
  const stopPresence = net.presence(room, `${path}/online`);
  watchSlot(room, DEVICE_ID, stopPresence);
  answerPing(room, DEVICE_ID);
  savePid(room, DEVICE_ID, myGen(room));
  document.body.classList.add('chainP');
  wakeLock();
  enterRoom(room);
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
