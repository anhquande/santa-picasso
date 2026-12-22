// 📱 A player's device is broken: choose who gets a QR code for another one
import { Dialog } from '../../ui/Dialog';
import { openLayer } from '../../ui/layers';
import { useRoom } from '../../ui/room-store';
import { type Players } from '../ProfileForm';
import { useT } from '../texts';
import { playersIn, type HostGame, type HostTeams } from './game';
import { readmitPlayer, readmitTeam } from './links';
import { DEVICE_ID } from '../session/device';
import { teamName, teamsOf } from '../rules/teams';
import { chAv, chColor, chName } from '../rules/people';
import { isSolo } from '../rules/kinds';

export const openReadmit = (room: string) =>
  openLayer('readmit', (close) => <ReadmitDialog room={room} onClose={() => close(true)} />);

type Row = { id: string; color: string; avatar?: string; name: string; online: boolean; onChoose: () => void };

function ReadmitDialog({ room, onClose }: { room: string; onClose: () => void }) {
  const t = useT();
  const game = useRoom<HostGame>(room, 'game') || {};
  const players = useRoom<Players>(room, 'players') || {};
  const teams = useRoom<HostTeams>(room, 'teams') || {};
  const solo: boolean = isSolo(game);

  let rows: Row[];
  if (solo) {
    const running = game.phase && game.phase !== 'lobby' && game.ring;
    const ids = running || playersIn(players).map(({ id }) => id);
    rows = ids
      .filter((id) => id !== DEVICE_ID && players[id] && !players[id].host)
      .map((id) => {
        const { av, name = chName(game, id), online } = players[id];
        return {
          id,
          color: chColor(game, id),
          avatar: av || chAv(game, id),
          name,
          online: !!online,
          onChoose: () => readmitPlayer(room, id, { av, name }),
        };
      });
  } else
    rows = (teamsOf(game) as string[]).map((team) => ({
      id: team,
      color: `var(--${team})`,
      name: teamName(teams, team),
      online: !!teams[team]?.online,
      onChoose: () => readmitTeam(room, teams, team),
    }));

  return (
    <Dialog easyClose={false} labelledBy="rjHead" onClose={onClose}>
      <div className="modalBox rjBox">
        <h2 id="rjHead">{t('rjHead')}</h2>
        <p id="rjHint" className="rjHint">
          {t(solo ? 'rjHintSolo' : 'rjHintTeam')}
        </p>
        <div id="rjList" className="rjList">
          {!rows.length && <p className="chEmpty">{t('rjNone')}</p>}
          {rows.map(({ id, color, avatar, name, online, onChoose }) => (
            <button
              key={id}
              type="button"
              className={`rjRow${online ? ' on' : ''}`}
              style={{ '--c': color } as React.CSSProperties}
              onClick={() => {
                onClose();
                onChoose();
              }}
            >
              <i />
              {avatar && <span className="rjAv">{avatar}</span>}
              <b>{name}</b>
              <small>{t(online ? 'rjOn' : 'rjOff')}</small>
              <span className="rjGo">📱</span>
            </button>
          ))}
        </div>
        <button id="rjClose" type="button" className="big secondary" onClick={onClose}>
          {t('fbClose')}
        </button>
      </div>
    </Dialog>
  );
}
