// Activity and Telephone: the host plays too, as rooms/<room>/players/<this device>. Off in the lobby with game.hostPlay = false.
import { dialogs } from '../dialogs';
import { freeAvatar, type Player, type Players } from '../ProfileForm';
import { type HostGame } from './game';
import { DEVICE_ID, loadProfile, uniqueTabId } from '../session/device';
import { net } from '../session/connection';
import { nameKey, nameTaken } from '../rules/people';
import { isSolo } from '../rules/kinds';
import { I18N } from '../../i18n';

export const HOST_PLAYS = 'santa-host-play'; // '0': did not play the last time

const MAX_NAME = 20;

export async function editHostPlayer(room: string, players: Players) {
  const me = players[DEVICE_ID];
  if (!me) return;
  // "Host" is no name of a person: the field is empty then
  const placeholder = !loadProfile() && nameKey(me.name).startsWith(nameKey(I18N.t('actHostName')));
  const saved = await dialogs.profile({
    name: placeholder ? '' : me.name,
    av: me.av,
    host: { players, knownName: me.name },
  });
  if (saved) await net.update(room, `players/${DEVICE_ID}`, { name: saved.name, av: saved.av });
}

function freeName(players: Players, wanted: string) {
  const name = wanted.slice(0, MAX_NAME);
  if (!nameTaken(players, name, DEVICE_ID)) return name;
  const base = name.slice(0, MAX_NAME - 3);
  let number = 2;
  while (nameTaken(players, `${base} ${number}`, DEVICE_ID)) number++;
  return `${base} ${number}`;
}

// Gives a function for every change of the game or the players: it enters or leaves the game for the host.
export function hostPlayer(room: string) {
  let stopPresence: (() => void) | null = null;
  let busy = false;
  let ownId = false; // two tabs of the browser are two players
  let latest: Players = {};
  let latestGame: HostGame = {};

  const enter = async (inLobby: boolean) => {
    if (!ownId) await uniqueTabId();
    ownId = true;
    const path = `players/${DEVICE_ID}`;
    const me: Player | undefined = latest[DEVICE_ID];
    if (!me?.name) {
      const profile: { name: string; av: string | null } | null = loadProfile();
      const name = freeName(latest, profile?.name || I18N.t('actHostName'));
      await net.update(room, path, { name, at: net.now(), av: freeAvatar(latest, profile?.av), host: true });
      if (!profile && inLobby) setTimeout(() => void editHostPlayer(room, latest), 300);
    } else if (!me.host) await net.update(room, path, { host: true });
    stopPresence = net.presence(room, `${path}/online`);
  };

  const update = async (game: HostGame, players: Players) => {
    latest = players;
    latestGame = game;
    if (busy || !game.phase) return;
    const inLobby = game.phase === 'lobby';
    const plays = isSolo(game) && (inLobby ? game.hostPlay !== false : !!game.ring?.includes(DEVICE_ID));
    if (plays && !stopPresence) {
      busy = true;
      try {
        await enter(inLobby);
      } finally {
        busy = false;
      }
      if (latestGame !== game) await update(latestGame, latest); // another game was chosen in the meantime
    } else if (!plays && stopPresence && inLobby) {
      stopPresence();
      stopPresence = null;
      await net.set(room, `players/${DEVICE_ID}`, null).catch(() => {});
    }
  };
  return update;
}
