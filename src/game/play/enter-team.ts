// Blind Draw: this device becomes the drawer or a guide of a team
import { type RoomTeam } from './game';
import { startPlay } from './play-store';
import { enterRoom } from '../session/room';
import { DEVICE_ID, loadProfile, uniqueTabId } from '../session/device';
import { net } from '../session/connection';
import { assertOpen } from '../session/closed';
import { nTeams, teamsOf } from '../rules/teams';
import { navPush, navSet } from '../navigation';
import { wakeLock } from '../browser';
import { I18N } from '../../i18n';

// Another device draws for the team
export class TeamBusyError extends Error {}

async function checkRoom(room: string, team: string) {
  const game = await net.get(room, 'game');
  if (!game) throw new Error(I18N.t('roomNotFound', { room }));
  if (!teamsOf(game).includes(team)) throw new Error(I18N.t('teamNotInRoom', { n: nTeams(game) }));
  await assertOpen(room);
  await uniqueTabId();
}

const open = (screen: string, address: string) => (history.state?.scr === screen ? navSet : navPush)(screen, address);

// "swap" is the one-time code of the host that lets this device replace the one that draws now.
export async function enterAsDrawer(room: string, team: string, swap?: string | null) {
  await checkRoom(room, team);
  const [stored, blocked] = await Promise.all([
    net.get(room, `teams/${team}`) as Promise<RoomTeam | null>,
    net.get(room, 'blocked').catch(() => null) as Promise<Record<string, unknown> | null>,
  ]);
  const { device, online, swap: code } = stored || {};
  const isBlocked = (id: string) => !!blocked?.[id];
  const swapping = !!swap && swap === code;
  if (device !== DEVICE_ID) {
    // A blocked player may only watch from their own place; a place held by a blocked player counts as free.
    if (isBlocked(DEVICE_ID)) throw new Error(I18N.t('blkJoin'));
    if (!swapping && online && device && !isBlocked(device)) throw new TeamBusyError(I18N.t('teamBusy'));
  }
  if (swapping) await net.set(room, `teams/${team}/swap`, null);
  await net.set(room, `teams/${team}/device`, DEVICE_ID);
  const profile = loadProfile();
  net.set(room, `teams/${team}/who`, profile && { name: profile.name, av: profile.av || null }).catch(() => {});
  open('player', `?room=${room}&team=${team}`);
  const stopPresence = net.presence(room, `teams/${team}/online`);
  wakeLock();
  enterRoom(room);
  startPlay({ kind: 'draw', room, team, stopPresence });
}

export async function enterAsGuide(room: string, team: string) {
  await checkRoom(room, team);
  open('guide', `?room=${room}&team=${team}&role=guide`);
  const stopPresence = net.presence(room, `teams/${team}/guides/${DEVICE_ID}`);
  const profile = loadProfile();
  if (profile)
    net.set(room, `teams/${team}/gwho/${DEVICE_ID}`, { name: profile.name, av: profile.av || null }).catch(() => {});
  wakeLock();
  enterRoom(room);
  startPlay({ kind: 'guide', room, team, stopPresence });
}
