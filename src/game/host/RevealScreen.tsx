// Blind Draw: one drawing after the other, and applause for it
import { useState, type ReactNode } from 'react';
import { useRoom } from '../../ui/room-store';
import { SantaPicture } from '../SantaPicture';
import { useT, type Translate } from '../texts';
import { kept, loudness, measure, resultOf, type Live, type Message, type Progress } from './applause';
import { Audience } from './Audience';
import { ClapRain } from './ClapRain';
import { pictureOf } from './DrawScreen';
import { type HostGame, type HostTeams } from './game';
import { saveGame } from './host-store';
import { net } from '../session/connection';
import { revealSeq, teamName, teamsOf, topTeams, zeroScores } from '../rules/teams';
import { imgSrc } from '../browser';

type Props = { room: string; watch: boolean; game: HostGame; teams: HostTeams };

export function RevealScreen({ room, watch, game, teams }: Props) {
  const t = useT();
  const { round = 1, totalRounds, revealTeam: team = '' } = game;
  const drawing = imgSrc(useRoom<string>(room, `drawings/${round}/${team}`));
  const [micFailed, setMicFailed] = useState(kept.micFailed);
  const key = `${round}:${team}`;
  return (
    <section id="hostReveal" className="screen">
      <div className="hostWrap">
        <div className="hostMain">
          <div className="revealBar">
            <span id="revTeam" className={`t${team}`}>
              {teamName(teams, team)}
            </span>
            <span className="roundPill">
              <span>{t('round')}</span>{' '}
              <span className="rNum">
                {round}/{totalRounds}
              </span>
            </span>
          </div>
          <div className="revealLayout">
            <div className="drawingBox">
              {drawing ? (
                <img id="revImg" src={drawing} alt="" />
              ) : (
                <div id="revMissing" className="missing">
                  {t('noDrawing')}
                </div>
              )}
            </div>
            <div className="side">
              <div className="refBox">
                <div className="refLbl">{t('model')}</div>
                <SantaPicture id={pictureOf(game)} />
              </div>
              {watch ? (
                <>
                  <LiveApplause key={key} room={room} game={game} team={team} />
                  {game.fans !== false && <Audience room={room} game={game} />}
                </>
              ) : (
                <Judge
                  key={key}
                  {...{ room, game, teams, team, micFailed }}
                  onMicFailed={() => {
                    kept.micFailed = true;
                    setMicFailed(true);
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const say = (t: Translate, { key, params }: Message) => t(key, params);

function MeterView({
  claps,
  above = 0,
  go,
  children,
}: {
  claps: number;
  above?: number;
  go?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="meter">
      <div className="clapNum">
        <span id="clapNum">{claps}</span> 👏
      </div>
      <div className="bar">
        <div id="barFill" style={{ width: `${loudness(above)}%` }} />
      </div>
      <div id="meterMsg" className={`meterMsg${go ? ' go' : ''}`}>
        {children}
      </div>
    </div>
  );
}

// A spectator sees the measurement of the host.
function LiveApplause({ room, game, team }: { room: string; game: HostGame; team: string }) {
  const t = useT();
  const stored = useRoom<Live>(room, 'live');
  const live = stored?.r === game.round && stored?.t === team ? stored : null;
  const result = resultOf(game, team);
  const fans = Math.max(0, live?.f || 0);
  const claps = live ? live.claps || 0 : result?.claps || 0;
  return (
    <>
      <MeterView claps={claps} above={live?.above}>
        {live ? say(t, { key: live.k, params: live.p || undefined }) : t(result ? 'measured' : 'watchWaitClap')}
      </MeterView>
      <ClapRain room={live ? Math.max(0, claps - fans) : 0} fans={fans} />
    </>
  );
}

type JudgeProps = {
  room: string;
  game: HostGame;
  teams: HostTeams;
  team: string;
  micFailed: boolean;
  onMicFailed: () => void;
};

function Judge({ room, game, teams, team, micFailed, onMicFailed }: JudgeProps) {
  const t = useT();
  const { round = 1 } = game;
  const result = resultOf(game, team);
  const [measuring, setMeasuring] = useState(false);
  const [again, setAgain] = useState(false);
  const [now, setNow] = useState<Progress>({});
  const [typed, setTyped] = useState(() => (result ? String(result.claps) : ''));
  const done = !!result && !again;
  const claps = now.claps === undefined ? result?.claps || 0 : now.claps + (now.fans || 0);

  const start = async () => {
    setMeasuring(true);
    try {
      const total = await measure(room, game, (change) =>
        setNow((before) => ({ ...before, countdown: undefined, ...change })),
      );
      setTyped(String(total));
      setAgain(false);
    } catch (error) {
      setNow({ message: { key: 'micErr', params: { err: (error as Error).message } } });
      onMicFailed();
    }
    setMeasuring(false);
  };
  const saveTyped = async () => {
    const number = parseInt(typed);
    if (Number.isNaN(number)) return;
    setNow({});
    await net.set(room, `game/results/${round}/${team}`, { claps: number });
    setAgain(false);
  };

  const open = (revealSeq(game, round) as string[]).filter((other) => other !== team && !resultOf(game, other));
  return (
    <>
      <MeterView claps={claps} above={now.above} go={!!now.countdown}>
        {now.countdown || say(t, now.message || { key: result ? 'measured' : 'pressMeasure' })}
      </MeterView>
      {!done && (
        <button id="btnMeasure" type="button" className="big" disabled={measuring} onClick={() => void start()}>
          {t('measure')}
        </button>
      )}
      <div className="manual">
        {done && (
          <button
            id="btnRemeasure"
            type="button"
            className="ghost"
            onClick={() => {
              setAgain(true);
              void start();
            }}
          >
            {t('remeasure')}
          </button>
        )}
        {micFailed && (
          <>
            {' '}
            <span>{t('manual')}</span>{' '}
            <input
              id="manualClaps"
              type="number"
              min={0}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />{' '}
            <button id="btnManual" type="button" className="ghost" onClick={() => void saveTyped()}>
              {t('save')}
            </button>
          </>
        )}
      </div>
      {result && (
        <button
          id="btnNextTeam"
          type="button"
          className="big green"
          disabled={measuring}
          onClick={() => void (open.length ? saveGame({ revealTeam: open[0] }) : endRound(room, game))}
        >
          {open.length ? t('nextTeam', { team: teamName(teams, open[0]) }) : t('seeRound')}
        </button>
      )}
      <ClapRain room={now.claps || 0} fans={now.fans || 0} />
    </>
  );
}

// The loudest applause wins the round; several teams with the same number win together, but not all of them.
async function endRound(room: string, game: HostGame) {
  const { round = 1, totalRounds = 1 } = game;
  const letters: string[] = teamsOf(game);
  const winners: string[] = topTeams(letters, (team: string) => resultOf(game, team)?.claps || 0);
  const scores: Record<string, number> = { ...zeroScores(letters.length), ...game.scores };
  for (const team of winners) scores[team] = (scores[team] || 0) + 1;
  await net.set(room, `game/results/${round}/winner`, winners.join('') || 'draw');
  await saveGame({ phase: round >= totalRounds ? 'final' : 'roundEnd', scores, revealTeam: null });
}
