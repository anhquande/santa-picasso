// Blind Draw: the picture that the teams draw, the clock, and who has handed in
import { useEffect } from 'react';
import { useRoom } from '../../ui/room-store';
import { beep } from '../beep';
import { dialogs } from '../dialogs';
import { useTimeUp } from '../play/hooks';
import { SantaPicture, type PictureId } from '../SantaPicture';
import { useT } from '../texts';
import { Countdown, togglePause } from './Countdown';
import { hasDrawer, type Blocked, type HostGame, type HostTeams } from './game';
import { saveGame } from './host-store';
import { readmitTeam } from './links';
import { net } from '../session/connection';
import { isOnline, revealSeq, teamName, teamsOf } from '../rules/teams';
import { imgSrc } from '../browser';
import { Santa } from '../../santa';
import { I18N } from '../../i18n';

type Props = { room: string; watch: boolean; game: HostGame; teams: HostTeams; blocked: Blocked };
type Drawings = Record<string, string> | null;

const LONG_NAME = 60; // letters
const ALL_IN = 800; // ms until the applause when every team has handed in,
const SOME_MISSING = 8000; // or when a device does not answer

export const pictureOf = ({ order = [], round = 1 }: HostGame) => order[(round - 1) % order.length];

export function DrawScreen({ room, watch, game, teams, blocked }: Props) {
  const t = useT();
  const { phase, round = 1, totalRounds, restartId } = game;
  const drawing = phase === 'drawing';
  const letters: string[] = teamsOf(game);
  const online: boolean = isOnline(game);
  const drawings = useRoom<Drawings>(room, `drawings/${round}`);
  const live = useRoom<Record<string, { r: number; img: string }>>(room, online ? 'stream' : null);
  const picture = pictureOf(game);
  const name: string = Santa.name(picture);

  useTimeUp(game.endsAt, drawing && !game.paused && !watch, () => {
    beep(440, 0.6);
    void saveGame({ phase: 'collect', collectAt: net.now() });
  });
  const complete = letters.every((team) => drawings?.[team]);
  useEffect(() => {
    if (drawing || watch) return;
    const next = () => void saveGame({ phase: 'reveal', revealTeam: revealSeq(game, round)[0] });
    const timer = setTimeout(next, complete ? ALL_IN : SOME_MISSING);
    return () => clearTimeout(timer);
  }, [drawing, watch, round, complete]);
  useEffect(() => () => dialogs.cancelConfirm(), [drawing, round, restartId]); // "another picture?"

  const layout = ['drawLayout', letters.length > 2 && 'many', Santa.isWide(picture) && 'wide'].filter(Boolean);
  return (
    <section id="hostDraw" className="screen">
      <div className={layout.join(' ')}>
        <div className="model">
          <SantaPicture id={picture} />
        </div>
        <div className="side">
          <div className="roundLbl">
            <span>{t('round')}</span>{' '}
            <span className="rNum">
              {round}/{totalRounds}
            </span>
          </div>
          <div id="poseName" className={`poseName${name.length > LONG_NAME ? ' long' : ''}`}>
            {name}
          </div>
          <Countdown id="timer" game={game} silent={watch}>
            {drawing ? undefined : t('timeUp')}
          </Countdown>
          <div className="teamStatus small">
            {letters.map((team) => {
              const picture = drawing && live?.[team]?.r === round && imgSrc(live[team].img);
              return (
                <div key={team} className="stRow">
                  {picture && <img id={`lv${team}`} className="liveThumb" src={picture} alt="" />}
                  <TeamStatus {...{ team, teams, blocked }} done={!!drawings?.[team]} />
                  {!watch && (
                    <button type="button" className="qrBtn" onClick={() => readmitTeam(room, teams, team)}>
                      {t('rejoinBtn')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {drawing && !watch && <HostButtons room={room} game={game} />}
        </div>
      </div>
    </section>
  );
}

type StatusProps = { team: string; teams: HostTeams; blocked: Blocked; done: boolean };

function TeamStatus({ team, teams, blocked, done }: StatusProps) {
  const t = useT();
  const name: string = teamName(teams, team);
  const here = hasDrawer(teams[team], blocked);
  const id = `d${team}`;
  if (here && !done)
    return (
      <div id={id} className="st on">
        <span>{name}</span>
        <span className="drawAnim" title={t('drawingNow')}>
          <svg viewBox="0 0 120 34">
            <path d="M4,24 C18,4 30,30 44,14 S70,4 80,22 S104,30 116,10" />
          </svg>
          <span className="pencil">✏️</span>
        </span>
      </div>
    );
  const status = done ? 'submitted' : teams[team]?.online ? 'plStBlocked' : 'disconnected';
  return (
    <div id={id} className={`st${done ? ' done' : ''}`}>
      {name}: {t(status)}
    </div>
  );
}

function HostButtons({ room, game }: { room: string; game: HostGame }) {
  const t = useT();
  const { paused } = game;
  return (
    <>
      <div className="hostBtns">
        <button
          id="btnPause"
          type="button"
          className={`big${paused ? ' green' : ''}`}
          onClick={() => void saveGame(togglePause(game))}
        >
          {t(paused ? 'resume' : 'pause')}
        </button>
        <button
          id="btnStopEarly"
          type="button"
          className="ghost"
          onClick={() => void saveGame({ endsAt: net.now(), paused: false })}
        >
          {t('stopEarly')}
        </button>
      </div>
      <button id="btnNewPic" type="button" className="newPicBtn" onClick={() => void otherPicture(room, game)}>
        {t('newPic')}
      </button>
    </>
  );
}

// The round starts again with another picture, if possible one that has not been drawn.
async function otherPicture(room: string, { order = [], round = 1, duration = 0 }: HostGame) {
  const yes = await dialogs.confirm({
    title: () => I18N.t('newPicTitle'),
    text: () => I18N.t('newPicText'),
    yes: () => I18N.t('newPicYes'),
  });
  if (!yes) return;
  const next: PictureId[] = [...order];
  const now = (round - 1) % next.length;
  const later = next.length - round;
  const other =
    later > 0
      ? round + Math.floor(Math.random() * later)
      : (now + 1 + Math.floor(Math.random() * (next.length - 1))) % next.length;
  [next[now], next[other]] = [next[other], next[now]];
  try {
    await net.set(room, `drawings/${round}`, null);
    await saveGame({
      order: next,
      endsAt: net.now() + duration * 1000,
      paused: false,
      remain: null,
      restartId: Date.now(),
    });
  } catch (error) {
    alert((error as Error).message);
  }
}
