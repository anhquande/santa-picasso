// 👥 Everybody in the room, with a button to block or unblock
import { Dialog } from '../../ui/Dialog';
import { openLayer } from '../../ui/layers';
import { useRoom } from '../../ui/room-store';
import { type Player, type Players } from '../ProfileForm';
import { useT, type TextKey } from '../texts';
import { setBlocked } from './blocking';
import { playersIn, shortName, type Blocked, type HostGame, type HostTeams } from './game';
import { DEVICE_ID } from '../session/device';
import { teamName, teamsOf } from '../rules/teams';
import { chAv, chColor } from '../rules/people';
import { isSolo } from '../rules/kinds';

export const openPlayers = (room: string) =>
  openLayer('players', (close) => <PlayersDialog room={room} onClose={() => close(true)} />);

type Row = {
  id: string;
  color: string;
  icon: string;
  name: string;
  team?: string; // "✏️ name of the team"
  online: boolean;
  status: TextKey;
  player: Player; // kept with the block
};

function PlayersDialog({ room, onClose }: { room: string; onClose: () => void }) {
  const t = useT();
  const game = useRoom<HostGame>(room, 'game') || {};
  const players = useRoom<Players>(room, 'players');
  const teams = useRoom<HostTeams>(room, 'teams') || {};
  const blocked = useRoom<Blocked & object>(room, 'blocked');
  const rows = isSolo(game) ? soloRows(game, players, blocked) : teamRows(game, teams, blocked, t('guideLbl'));
  return (
    <Dialog labelledBy="plHead" onClose={onClose}>
      <div className="modalBox rjBox plBox">
        <h2 id="plHead">{t('plHead')}</h2>
        <p className="rjHint">{t('plHint')}</p>
        <div id="plList" className="rjList">
          {!rows.length && <p className="chEmpty">{t('plNone')}</p>}
          {rows.map(({ id, color, icon, name, team, online, status, player }) => {
            const out = !!blocked?.[id];
            return (
              <div
                key={id}
                className={`plRow${online ? ' on' : ''}${out ? ' blk' : ''}`}
                style={{ '--c': color } as React.CSSProperties}
              >
                <i />
                <span className="rjAv">{icon}</span>
                <b>
                  {name}
                  {team && (
                    <>
                      {' '}
                      <small className="plTeam">{team}</small>
                    </>
                  )}
                </b>
                <small className={`plSt ${status}`}>{t(status)}</small>
                <button
                  type="button"
                  className={`plBtn${out ? ' un' : ''}`}
                  onClick={() => void setBlocked(room, id, player, !out)}
                >
                  {t(out ? 'plUnblock' : 'plBlock')}
                </button>
              </div>
            );
          })}
        </div>
        <button id="plClose" type="button" className="big secondary" onClick={onClose}>
          {t('fbClose')}
        </button>
      </div>
    </Dialog>
  );
}

function soloStatus(game: HostGame, blocked: Blocked, id: string): TextKey {
  if (blocked?.[id]) return 'plStBlocked';
  if (!game.phase || game.phase === 'lobby' || game.phase === 'final') return 'plStPlayer';
  if (!game.ring?.includes(id)) return 'plStSpect';
  return (game.turn?.out || game.out)?.includes(id) ? 'plStNext' : 'plStPlayer';
}

const soloRows = (game: HostGame, players: Players | null | undefined, blocked: Blocked): Row[] =>
  playersIn(players)
    .filter(({ id, host }) => !host && id !== DEVICE_ID)
    .map((player) => ({
      id: player.id,
      color: chColor(game, player.id),
      icon: player.av || chAv(game, player.id),
      name: player.name,
      online: !!player.online,
      status: soloStatus(game, blocked, player.id),
      player,
    }));

// The devices of every team. A blocked one that has left its team is still in the list, to unblock it.
function teamRows(game: HostGame, teams: HostTeams, blocked: Blocked, guideName: string): Row[] {
  const rows = new Map<string, Row>();
  const add = (id: string, icon: string, team: string | null, player: Player | undefined, name: string, on: boolean) =>
    rows.set(id, {
      id,
      color: team ? `var(--${team})` : '#999',
      icon: player?.av || icon,
      name: shortName(player) || name,
      team: team ? `${icon} ${teamName(teams, team)}` : undefined,
      online: on,
      status: blocked?.[id] ? 'plStBlocked' : 'plStPlayer',
      player: { name: player?.name || (team ? teamName(teams, team) : name), av: player?.av },
    });
  for (const letter of teamsOf(game) as string[]) {
    const { device, who, online, guides, gwho } = teams[letter] || {};
    if (device) add(device, '✏️', letter, who, teamName(teams, letter), !!online);
    for (const [id, connected] of Object.entries(guides || {}))
      if (!rows.has(id) && (connected === true || blocked?.[id]))
        add(id, '🗣️', letter, gwho?.[id], guideName, connected === true);
  }
  for (const [id, player] of Object.entries(blocked || {}))
    if (!rows.has(id)) add(id, '✏️', null, player === true ? undefined : player, '?', false);
  rows.delete(DEVICE_ID); // the host plays too
  return [...rows.values()];
}
