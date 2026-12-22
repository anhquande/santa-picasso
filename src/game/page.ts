// Which screen of the game page is shown. show() draws it at once; the component exists only while its screen is on.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { I18N, type TextKey } from '../i18n';
import { getHost, getHostTitle } from './host/host-store';
import { playerLabel } from './play/play-store';

let current = 'home';
const readers = new Set<() => void>();
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}
export const getScreen = () => current;
export const useScreen = () => useSyncExternalStore(subscribe, getScreen);

export function show(id: string) {
  current = id;
  document.body.dataset.screen = id; // for the styles
  flushSync(() => readers.forEach((reader) => reader()));
  setTitle();
}

// ---- the title of the browser tab ----
const TITLES: Record<string, TextKey> = {
  hostAct: 'ttlAct',
  hostChain: 'ttlChain',
  hostStory: 'ttlStory',
  hostLobby: 'ttlLobby',
  hostDraw: 'ttlDraw',
  hostReveal: 'ttlReveal',
  hostResult: 'ttlResult',
  settings: 'ttlSettings',
  help: 'ttlHelp',
  player: 'ttlPlayer',
  guide: 'ttlGuide',
  admin: 'ttlAdmin',
  album: 'ttlAlbum',
};

function setTitle() {
  const host = getHostTitle();
  const textOf = (id: string) => document.getElementById(id)?.textContent || '';
  const { classList } = document.body;
  // Telephone and Activity: everybody has a device and a name
  const player = classList.contains('chainP') && ['player', 'guide', 'wait'].includes(current);
  const team = textOf(current === 'guide' ? 'gTeam' : 'pTeam');
  let key: TextKey | undefined = TITLES[current];
  if (current === 'hostResult' && host.final) key = 'ttlFinal';
  if (player) key = 'ttlChainP';
  const title = I18N.t(key || 'title', {
    room: current === 'album' ? new URLSearchParams(location.search).get('album') : getHost()?.room || '',
    r: host.round,
    team: player ? playerLabel() || textOf('pTeam') : team,
  });
  const full = (classList.contains('spectator') ? '👀 ' : '') + title;
  if (document.title !== full) document.title = full;
}

export function keepTitle() {
  setTitle();
  setInterval(setTitle, 1000); // the names in it can change at any time
  window.addEventListener('langchange', setTitle);
}
