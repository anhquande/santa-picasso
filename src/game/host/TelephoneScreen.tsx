// Telephone on the big screen: how far the players are, but not what they write or draw
import { Fragment } from 'react';
import { useRoom } from '../../ui/room-store';
import { type Story } from '../album/saved-games';
import { type Players } from '../ProfileForm';
import { useT } from '../texts';
import { Countdown, togglePause } from './Countdown';
import { type Blocked, type HostGame } from './game';
import { saveGame } from './host-store';
import { net } from '../session/connection';
import { chStory, entHas } from '../rules/telephone';
import { chAv, chColor, chName, hostTagT } from '../rules/people';

type Props = { room: string; watch: boolean; game: HostGame; players: Players; blocked: Blocked };

const STATUS = { done: '✅', blk: '🚫', off: '📴', busy: '✍️' };

export function TelephoneScreen({ room, watch, game, players, blocked }: Props) {
  const t = useT();
  const { ring = [], step = 0, paused, up } = game;
  const stories = useRoom<Record<string, Story>>(room, 'chain');
  const steps = game.steps || ring.length;
  const entries = ring.map((_, seat) => stories?.[`s${chStory(game, seat, step)}`]?.[`e${step}`]);
  const isDone = (entry: (typeof entries)[number]) => !!(entry as { done?: boolean } | undefined)?.done;
  const statusOf = (id: string, seat: number) => {
    if (isDone(entries[seat])) return 'done';
    if (blocked?.[id] || game.out?.includes(id)) return 'blk';
    if (!players[id]?.online) return 'off';
    return entHas(entries[seat]) ? 'busy' : 'wait';
  };
  return (
    <section id="hostChain" className="screen">
      <div className="chProg">
        <div className="chStepN">{t('chStepN', { s: step + 1, n: steps })}</div>
        <h1 className="chStepLbl">{t(step === 0 ? 'chStepIdea' : step % 2 ? 'chStepDraw' : 'chStepDesc')}</h1>
        <div className="chDots">
          {Array.from({ length: steps }, (_, index) => (
            <Fragment key={index}>
              {index > 0 && <span className="chArrow">➜</span>}
              <span className={`chDot${index < step ? ' past' : index === step ? ' on' : ''}`}>
                {index === 0 ? '💭' : index % 2 ? '✏️' : '💬'}
              </span>
            </Fragment>
          ))}
        </div>
      </div>
      <Countdown id="chTimer" game={game} silent={watch} />
      <div className="chGrid">
        {ring.map((id, seat) => {
          const status = statusOf(id, seat);
          return (
            <div key={id} className={`chCard ${status}`} style={{ '--c': chColor(game, id) } as React.CSSProperties}>
              <span className="chAv">{chAv(game, id)}</span>
              <b>{chName(game, id) + hostTagT(game, id)}</b>
              <span className="chSt">{status === 'wait' ? (step % 2 ? '✏️' : '💬') : STATUS[status]}</span>
            </div>
          );
        })}
      </div>
      <div className="chCount">
        {t('chCountDone', { k: entries.filter(isDone).length, n: entries.length })}
        {up && ` · ${t('timeUp')}`}
      </div>
      {!watch && (
        <div className="hostBtns">
          <button
            id="chPause"
            type="button"
            className={`big${paused ? ' green' : ''}`}
            onClick={() => {
              if (!up) void saveGame(togglePause(game));
            }}
          >
            {t(paused ? 'resume' : 'pause')}
          </button>
          <button
            id="chSkip"
            type="button"
            className="ghost"
            onClick={() => void saveGame({ endsAt: net.now(), paused: false })}
          >
            {t('chSkip')}
          </button>
        </div>
      )}
    </section>
  );
}
