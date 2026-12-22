// Opens a room on this device as the host or as a spectator
import { beep } from '../beep';
import { dialogs } from '../dialogs';
import { leaveRoom } from '../play/hooks';
import { cheer, getMeter, saveGame, setHost } from './host-store';
import { HOST_PLAYS } from './host-player';
import { type HostGame } from './game';
import { type GameKind } from './games';
import { emptyRoom } from './start';
import { showWatchLink } from './links';
import { openPlayers } from './PlayersDialog';
import { openReadmit } from './ReadmitDialog';
import { setCurRoom, setHostingRoom } from '../session/room';
import { forgetHost, rememberHost } from '../session/recent-rooms';
import { watchNotice } from '../session/notice';
import { hostPinOk, pinHash, savePin } from '../session/host-pin';
import { net } from '../session/connection';
import { deadLink, roomGone, roomShut, watchClosed } from '../session/closed';
import { keptOf } from '../rules/kinds';
import { ALL_TEAMS, nTeams, zeroScores } from '../rules/teams';
import { referee, setCurRef } from '../rules/referee';
import { show } from '../page';
import { navPush, navSet } from '../navigation';
import { REF, genCode } from '../browser';
import { cleanupRooms } from '../admin';
import { I18N } from '../../i18n';

const CLEAN_UP_AFTER = 3000; // ms
const SAVING = 10_000; // ms

const didNotPlay = () => {
  try {
    return localStorage.getItem(HOST_PLAYS) === '0';
  } catch {
    return false;
  }
};

export async function createRoom(kind: GameKind, pin: string) {
  const room: string = genCode();
  const hash: string = pinHash(room, pin);
  const teams: string[] = ALL_TEAMS;
  const names = [...Array(I18N.teamNameCount()).keys()].sort(() => Math.random() - 0.5);
  await net.set(room, '', {
    created: net.now(),
    pin: hash,
    game: {
      phase: 'lobby',
      teamCount: 2,
      scores: zeroScores(2),
      ...(kind === 'hall' ? {} : { play: kind }),
      ...(didNotPlay() ? { hostPlay: false } : {}),
    },
    teams: Object.fromEntries(teams.map((team, index) => [team, { nameIdx: names[index % names.length] }])),
    ...(REF ? { ref: REF } : {}),
  });
  savePin(room, hash, pin);
  await enter(room, false);
  setTimeout(() => cleanupRooms().catch(() => {}), CLEAN_UP_AFTER); // old rooms that nobody has kept
}

export async function openRoom(room: string, watch = false) {
  if (await roomGone(room)) {
    if (!watch) forgetHost(room);
    deadLink(room);
    return false;
  }
  if (!watch && !(await hostPinOk(room))) return false;
  await enter(room, watch);
  return true;
}

// Another game in the lobby
export const chooseGame = (kind: GameKind) =>
  saveGame({
    play: kind === 'hall' ? null : kind,
    ...(kind === 'activity' || kind === 'chain' ? { hostPlay: didNotPlay() ? false : null } : {}),
  });

// The finished game goes into the album first. Without a connection nobody waits for ever.
const gameSaved = (room: string) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, SAVING);
    const stop = net.on<string>(room, 'game/archive', (id) => {
      if (!id) return;
      clearTimeout(timer);
      resolve();
      setTimeout(() => stop()); // "stop" is not there yet when the value is known at once
    });
  });

// Another game after the end of one, in the same room: the devices of the players follow by themselves
// (followGame in session/slots.ts).
export async function switchGame(room: string, kind: GameKind) {
  const read = () => net.get<HostGame>(room, 'game');
  const { phase } = (await read()) || {};
  if (phase === 'lobby') return chooseGame(kind);
  if (phase !== 'final') return; // a game is running
  await gameSaved(room);
  const game = await read();
  if (game?.phase !== 'final') return;
  await emptyRoom(room, ['drawings', 'stream', 'chat', 'chain', 'act']);
  const { hostPlay: _, ...kept } = keptOf(game);
  const teamCount = nTeams(game);
  await net.set(room, 'game', {
    phase: 'lobby',
    teamCount,
    scores: zeroScores(teamCount),
    ...kept,
    ...(kind === 'hall' ? {} : { play: kind }),
    ...(didNotPlay() ? { hostPlay: false } : {}),
  });
}

// From the list of games on the home page
export async function playInRoom(room: string, kind: GameKind) {
  if (await openRoom(room)) await switchGame(room, kind);
}

async function enter(room: string, watch: boolean) {
  const query = watch ? 'watch' : 'host';
  const here = history.state?.scr === 'host' || new URLSearchParams(location.search).get(query);
  (here ? navSet : navPush)('host', `?${query}=${room}`);
  if (watch) {
    document.body.classList.add('spectator');
    watchNotice(room);
  } else {
    rememberHost(room);
    net.presence(room, 'host/online');
    net.set(room, 'seen', net.now()).catch(() => {});
    setHostingRoom(room);
  }
  setCurRoom(room);
  watchClosed(room, !watch);
  setCurRef(referee(room, { host: !watch, watch, fx: { beep: watch ? () => {} : beep, cheer } }));
  setHost({ room, watch });
  // The page before stays until the game is here. HostScreen then goes on to the screen of the game.
  await new Promise<void>((resolve) => net.on(room, 'game', () => resolve()));
  show('hostLobby');
}

// 🚪
export function closeRoom(room: string) {
  if (roomShut || !confirm(I18N.t('closeRoomQ', { room }))) return;
  net.update(room, '', { closed: { at: net.now() }, judge: null }).catch((error: Error) => alert(error.message));
}
