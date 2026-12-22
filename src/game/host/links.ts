// Links into the room, and QR codes for a player whose device has to be replaced
import { type Player } from '../ProfileForm';
import { dialogs } from '../dialogs';
import { type HostGame, type HostTeams } from './game';
import { net } from '../session/connection';
import { isOnline, teamName, teamsOf } from '../rules/teams';
import { isSolo } from '../rules/kinds';
import { Net } from '../../net';
import { I18N } from '../../i18n';

export const roomUrl = (room: string): string => Net.shareUrl(`join=${room}`);
export const drawerUrl = (room: string, team: string): string => Net.shareUrl(`room=${room}&team=${team}`);
export const guideUrl = (room: string, team: string): string => Net.shareUrl(`room=${room}&team=${team}&role=guide`);

function teamInvitation(room: string, game: HostGame, teams: HostTeams, team: string) {
  const name: string = teamName(teams, team);
  if (!isOnline(game)) return `${name}: ${drawerUrl(room, team)}`;
  const { t } = I18N;
  return `${name}\n${t('drawerLbl')}: ${drawerUrl(room, team)}\n${t('guideLbl')}: ${guideUrl(room, team)}`;
}

// The text to send to people who are not in the room, for everybody or for one team
export function invitation(room: string, game: HostGame, teams: HostTeams, team?: string) {
  const { t } = I18N;
  const url = roomUrl(room);
  if (isSolo(game)) return [t('inviteHeadRoom', { room }), t('inviteSolo', { url, code: room })].join('\n\n');
  const online: boolean = isOnline(game);
  const letters: string[] = team ? [team] : teamsOf(game);
  return [
    t(online ? 'inviteHead' : 'inviteHeadRoom', { room }),
    ...(team ? [] : [t(online ? 'inviteAll' : 'inviteAllHall', { url })]),
    ...letters.map((letter) => teamInvitation(room, game, teams, letter)),
  ].join('\n\n');
}

export function showInvitation(room: string, game: HostGame, teams: HostTeams) {
  const hint = isSolo(game) ? 'inviteHintSolo' : isOnline(game) ? 'inviteHint' : 'inviteHintHall';
  void dialogs.qr({
    title: () => I18N.t('inviteTitle'),
    hint: () => I18N.t(hint, { room }),
    url: roomUrl(room),
    invitation: () => invitation(room, game, teams),
  });
}

export function showWatchLink(room: string) {
  void dialogs.qr({
    title: () => I18N.t('watchTitle'),
    hint: () => I18N.t('watchHint'),
    url: Net.shareUrl(`watch=${room}`),
  });
}

const newToken = () => Math.random().toString(36).slice(2, 10);

// Only the device that opens this link may take the place of the one that draws for the team now.
export function readmitTeam(room: string, teams: HostTeams, team: string) {
  const token = newToken();
  void net.set(room, `teams/${team}/swap`, token);
  void dialogs.qr({
    title: () => I18N.t('rejoinTitle', { team: teamName(teams, team) }),
    hint: () => I18N.t('rejoinHint'),
    url: `${drawerUrl(room, team)}&auto=1&swap=${token}`,
  });
}

// The new device gets the name, the avatar, the points and the turn of the player.
export function readmitPlayer(room: string, id: string, { name, av }: Player) {
  const token = newToken();
  void net.update(room, `players/${id}`, { swap: token });
  void dialogs.qr({
    title: () => I18N.t('rjPTitle', { name: (av ? `${av} ` : '') + name }),
    hint: () => I18N.t('rjPHint'),
    url: Net.shareUrl(`join=${room}&as=${encodeURIComponent(id)}&swap=${token}`),
  });
}
