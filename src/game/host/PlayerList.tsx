// The lobby of Telephone and Activity: one QR code for all, and who is there
import { QrCode } from '../QrCode';
import { useT } from '../texts';
import { setBlocked } from './blocking';
import { type Blocked, type RoomPlayer } from './game';
import { roomUrl } from './links';
import { CopyButton } from './TeamCards';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { CH_COLORS } from '../rules/people';

type Props = { room: string; watch: boolean; players: RoomPlayer[]; blocked: Blocked; ready: number; min: number };

export function PlayerList({ room, watch, players, blocked, ready, min }: Props) {
  const t = useT();
  const url = roomUrl(room);
  return (
    <div id="chainBox" className="chainBox">
      <div className="chainJoin">
        <QrCode id="chainQr" url={url} />
        <a id="chainLink" target="_blank" href={url}>
          {url}
        </a>
        {!watch && <CopyButton id="chainCopy" label={t('chCopy')} text={() => url} />}
      </div>
      <div className="chainList">
        <div className="chainHead">
          <span>{t('chPlayers')}</span> <b id="chainN">{ready}</b>
        </div>
        <div id="chainPlayers" className="chainPlayers">
          {!players.length && <div className="chEmpty">{t('chNoPlayers')}</div>}
          {players.map((player, index) => (
            <PlayerChip
              key={player.id}
              {...{ room, watch, player }}
              blocked={!!blocked?.[player.id]}
              color={CH_COLORS[index % CH_COLORS.length]}
            />
          ))}
        </div>
        <div id="chainNeed" className={`chainNeed${ready >= min ? ' ok' : ''}`}>
          {ready >= min ? t('chReady', { n: ready }) : t('chNeed', { n: ready, min })}
        </div>
      </div>
    </div>
  );
}

type ChipProps = { room: string; watch: boolean; player: RoomPlayer; blocked: boolean; color: string };

function PlayerChip({ room, watch, player, blocked, color }: ChipProps) {
  const t = useT();
  const { id, name, av, online, host } = player;
  const me = id === DEVICE_ID && !watch;
  const look = ['chP', online && 'on', blocked && 'blk', me && 'me'].filter(Boolean).join(' ');
  return (
    <span
      className={look}
      style={{ '--c': color } as React.CSSProperties}
      title={blocked ? t('plStBlocked') : undefined}
    >
      <i />
      {av && <span className="chPAv">{av}</span>}
      {name}
      {host && (
        <>
          {' '}
          <small className="hostTag">({t('hostTag')})</small>
        </>
      )}
      {!watch && !host && !me && (
        <button
          type="button"
          className="chBlk"
          title={t(blocked ? 'plUnblock' : 'plBlock')}
          onClick={() => void setBlocked(room, id, player, !blocked)}
        >
          {blocked ? '✅' : '🚫'}
        </button>
      )}
      {!watch && !online && (
        <button
          type="button"
          className="chRm"
          title={t('chRemove')}
          onClick={() => void net.set(room, `players/${id}`, null)}
        >
          ✖
        </button>
      )}
    </span>
  );
}
