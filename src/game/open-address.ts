// Opens the screen for the address of the page: ?join= ?room=&team= ?host= ?watch= ?album= ?admin=
import { I18N } from '../i18n';
import { askAdmin } from './admin';
import { params } from './browser';
import { showHome } from './home/home-store';
import { openRoom } from './host/open-room';
import { show } from './page';
import { ALL_TEAMS } from './rules/teams';
import { deadLink, roomGone } from './session/closed';
import { claimSlot, noAuto, readNoAuto } from './session/slots';

const codeOf = (name: string) => (params.get(name) || '').toUpperCase();

export async function openAddress() {
  readNoAuto();
  if (params.get('admin')) return askAdmin();
  if (params.get('album')) return show('album');
  if (params.get('join')) return join(codeOf('join').replace(/[^A-Z0-9]/g, ''));
  if (params.get('watch')) return openRoom(codeOf('watch'), true);
  if (params.get('host')) return openRoom(codeOf('host'));
  if (params.get('room')) return joinTeam(codeOf('room'));
  if (history.state?.scr === 'games') showHome({ name: 'games' });
}

async function join(room: string) {
  const id = params.get('as');
  const token = params.get('swap');
  if (!id || !token) {
    const replaced = takeReplaced() === room; // another device has taken this place
    return showHome({ name: 'room', room, message: replaced ? I18N.t('rjReplaced') : '' });
  }
  // The QR code "📱 Rejoin" of one player: take the place back, then go in like after loading the page again
  takeReplaced();
  const query = location.search.replace(/[?&](as|swap)=[^&]*/g, '').replace(/^&/, '?');
  history.replaceState(history.state, '', query || location.pathname);
  let message = '';
  try {
    if (!(await claimSlot(room, id, token))) message = I18N.t('rjUsed');
  } catch (error) {
    ({ message } = error as Error);
  }
  showHome({ name: 'room', room, message });
}

function takeReplaced() {
  try {
    const room = sessionStorage.getItem('santa-replaced');
    sessionStorage.removeItem('santa-replaced');
    return room;
  } catch {
    return null;
  }
}

async function joinTeam(room: string) {
  const team = params.get('team') || '';
  const known = ALL_TEAMS.includes(team);
  const link = {
    room,
    ...(known ? { team } : {}),
    guide: params.get('role') === 'guide',
    swap: params.get('swap'), // from the QR code "Rejoin" of the host
  };
  showHome({ name: 'link', link });
  if (!known) return;
  if (await roomGone(room)) deadLink(room);
  // By QR code or link: goes in by itself, after a while or at once (&auto=1), but not when the player has just left
  else if (!noAuto) showHome({ name: 'link', link: { ...link, start: params.get('auto') ? 'now' : 'soon' } });
}
