// Telephone: the stories at the end. Every device (big screen, players, spectators) plays them by itself, like a chat:
// "... is typing", the message, time to read it, the next step, the next story.
import { useEffect, useRef, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { openAlbum } from '../album/open-album';
import { type Message, type Story, type StoryStep, type TelephoneGame } from '../album/saved-games';
import { OtherGameButton } from '../host/OtherGameButton';
import { getPlay, useLeads } from '../play/play-store';
import { StoryLog } from '../StoryLog';
import { pauseVoices, playVoices } from '../story-voice';
import { type LiveTelephone } from '../telephone/game';
import { useT } from '../texts';
import { curRoom, hostingRoom } from '../session/room';
import { entMsgs, stDwell, stTypeMs } from '../rules/telephone';
import { curRef } from '../rules/referee';
import { chColor, chName } from '../rules/people';
import { SITE_URL } from '../browser';

const NEXT_STORY = 3000; // ms

// steps: how many are on screen; typing: the next one is on its way; over: the last story has ended
type Place = { story: number; steps: number; typing: boolean; over: boolean };
const startOf = (story: number): Place => ({ story, steps: 0, typing: true, over: false });

export function StoryScreen() {
  const game = useRoom<LiveTelephone>(curRoom, 'game');
  if (!game?.ring) return null;
  return <Stories key={game.gameId} game={game as LiveTelephone & TelephoneGame} />;
}

function Stories({ game }: { game: LiveTelephone & TelephoneGame }) {
  const t = useT();
  const { ring, phase, archive } = game;
  const [place, setPlace] = useState(() => startOf(0));
  const [paused, setPaused] = useState(false);
  const { story: index, steps, typing, over } = place;
  const story = useRoom<Story>(curRoom, `chain/s${index}`);
  const total = game.steps || ring.length;
  const isPlayer = !!getPlay();
  const leads = useLeads();
  const mayRestart = isPlayer ? leads : hostingRoom === curRoom;

  // ---- the clock of the show ----
  const loaded = story !== undefined;
  const latest = useRef(story);
  useEffect(() => {
    latest.current = story;
  });
  useEffect(() => {
    if (paused || over || !loaded) return;
    const entry = (step: number): StoryStep | undefined => latest.current?.[`e${step}`];
    let wait: number;
    let next: Place;
    if (typing) {
      wait = stTypeMs(entry(steps), steps);
      next = { ...place, steps: steps + 1, typing: false };
    } else {
      wait = stDwell(entry(steps - 1));
      if (steps < total) next = { ...place, typing: true };
      else if (index < ring.length - 1) {
        wait += NEXT_STORY;
        next = startOf(index + 1);
      } else next = { ...place, over: true };
    }
    const timer = setTimeout(() => setPlace(next), wait);
    return () => clearTimeout(timer);
  }, [place, paused, over, loaded, typing, steps, total, index, ring.length]);

  // The voice messages of a step play when it arrives.
  useEffect(() => {
    if (!steps || typing) return;
    const messages: Message[] = entMsgs(latest.current?.[`e${steps - 1}`]);
    playVoices(messages);
  }, [index, steps, typing]);
  useEffect(() => pauseVoices, []);

  // ---- scrolling ----
  const log = useRef<HTMLDivElement>(null);
  const toEnd = () => log.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  useEffect(() => {
    if (!steps && typing) {
      log.current!.scrollTop = 0;
      return;
    }
    const timer = setTimeout(toEnd, 60);
    return () => clearTimeout(timer);
  }, [index, steps, typing]);

  const togglePause = () => {
    if (over) {
      setPaused(false);
      setPlace(startOf(0));
      return;
    }
    if (!paused) pauseVoices();
    setPaused(!paused);
  };
  return (
    <section id="hostStory" className="screen">
      <div className="stBar">
        <h1 id="stTitle" className="stTitle">
          {over && `${t('stEnd', { n: ring.length })} · `}
          {t('stTitle', { i: index + 1, n: ring.length, name: chName(game, ring[index]) })}
        </h1>
        <div id="stTabs" className="stTabs">
          {ring.map((id, tab) => (
            <button
              key={id}
              type="button"
              className={`stTab${tab === index ? ' on' : ''}`}
              style={{ '--c': chColor(game, id) } as React.CSSProperties}
              onClick={() => setPlace(startOf(tab))}
            >
              {tab + 1}
            </button>
          ))}
        </div>
      </div>
      <div id="stLog" className="stLog" ref={log}>
        {!loaded && !typing ? (
          '⏳'
        ) : (
          <StoryLog
            key={index}
            game={game}
            story={story || {}}
            index={index}
            shown={steps}
            fresh={steps - 1}
            typing={typing}
            onGrow={toEnd}
          />
        )}
      </div>
      <div className="hostBtns stBtns">
        <button id="stPause" type="button" className={`big secondary${paused ? ' paused' : ''}`} onClick={togglePause}>
          {t(over ? 'stReplay' : paused ? 'stResume' : 'stPause')}
        </button>
        {steps < total && (
          <button
            id="stAll"
            type="button"
            className="ghost"
            onClick={() => setPlace({ ...place, steps: total, typing: false })}
          >
            {t('stAll')}
          </button>
        )}
        {phase === 'final' && mayRestart && (
          <button id="stAgain" type="button" className="big" onClick={() => curRef?.again()}>
            {t('playAgain')}
          </button>
        )}
        {phase === 'final' && !isPlayer && mayRestart && <OtherGameButton room={curRoom} play="chain" />}
        {phase === 'final' && archive && (
          <button id="stAlbum" type="button" className="big secondary" onClick={() => openAlbum(curRoom, archive)}>
            {t('albumBtn')}
          </button>
        )}
        {phase === 'final' && !mayRestart && (
          <a id="stOwn" className="ghost" target="_blank" rel="noopener" href={`${SITE_URL}?ref=final`}>
            {t('hostOwn')}
          </a>
        )}
      </div>
    </section>
  );
}
