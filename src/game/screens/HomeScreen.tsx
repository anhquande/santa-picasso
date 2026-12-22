// Home page: create a room or join one by its code
import { useEffect, useState } from 'react';
import { dialogs } from '../dialogs';
import { GameChooser } from '../home/GameChooser';
import { showHome, useHome } from '../home/home-store';
import { JoinForm } from '../home/JoinForm';
import { RoomEntrance } from '../home/RoomEntrance';
import { type Profile } from '../ProfileForm';
import { RecentRooms } from '../room/RecentRooms';
import { useRoomCode } from '../room/room-code';
import { openRoom } from '../host/open-room';
import { useT } from '../texts';
import { forgetHost, readLast } from '../session/recent-rooms';
import { loadProfile } from '../session/device';
import { net } from '../session/connection';
import { isClosed } from '../session/closed';
import { teamsOf } from '../rules/teams';
import { navPush } from '../navigation';
import { Santa } from '../../santa';

export function HomeScreen() {
  const t = useT();
  const { view, connected } = useHome();
  const joining = view.name === 'room' || view.name === 'link';
  return (
    <section id="home" className={`screen${joining ? ' joining' : ''}${view.name === 'games' ? ' picking' : ''}`}>
      <div className="logoRow">
        <Logo />
        <h1 className="logoTitle">{t('appTitle')}</h1>
      </div>
      <p className="sub">{t('tagline')}</p>
      <div className="cards">
        {view.name === 'main' && <StartCard key={String(connected)} connected={connected} />}
        {view.name === 'games' && <GameChooser />}
        {view.name === 'room' && (
          <div className="card fromLink" id="joinCard">
            <RoomEntrance key={view.room} room={view.room} message={view.message} />
          </div>
        )}
        {view.name === 'link' && (
          <div className={`card${view.link.team ? ' fromLink' : ''}`} id="joinCard">
            <JoinForm link={view.link} />
          </div>
        )}
      </div>
    </section>
  );
}

function Logo() {
  const [svg] = useState<string>(() => Santa.logo());
  return (
    <div
      id="logoSvg"
      className="logoSvg"
      ref={(element) => {
        if (element && !element.firstChild) element.innerHTML = svg;
      }}
    />
  );
}

function StartCard({ connected }: { connected: boolean }) {
  const t = useT();
  const code = useRoomCode((room) => {
    navPush('chooser', `?join=${room}`);
    showHome({ name: 'room', room });
  });
  return (
    <div className="card homeCard" id="hostCard">
      {connected && <ResumeRoom />}
      <button
        id="btnCreate"
        type="button"
        className="big createBtn"
        onClick={() => {
          if (!connected) return;
          navPush('games');
          showHome({ name: 'games' });
        }}
      >
        <span className="cbIco">🎨</span>
        <span className="cbTxt">
          <b>{t('homeCreate')}</b>
          <small>{t('homeCreateSub')}</small>
        </span>
      </button>
      <div className="orLine">
        <span>{t('homeOr')}</span>
      </div>
      <div className="codeJoin">
        <label htmlFor="inCode" className="codeLbl">
          {t('homeJoinLbl')}
        </label>
        <div className="codeRow">
          <input {...code.input} id="inCode" placeholder={t('roomPh')} />
          <button
            id="btnCodeJoin"
            type="button"
            className="green"
            disabled={code.busy}
            onClick={() => connected && void code.submit()}
          >
            {t('homeJoinBtn')}
          </button>
        </div>
        <p id="codeErr" className="err">
          {code.error}
        </p>
        {connected && <RecentRooms id="recentBox" onPick={(room) => void code.submit(room)} />}
      </div>
      {connected && <Me />}
      <a className="ideasLink" href="feedback.html" target="_blank" rel="noopener">
        {t('ideasLink')}
      </a>
    </div>
  );
}

// "You are 🐧 Minh · ✏️ Change"
function Me() {
  const t = useT();
  const [me, setMe] = useState<Profile | null>(loadProfile);
  if (!me) return null;
  return (
    <div id="meLine" className="meLine">
      <span>{t('meIs', { who: (me.av ? `${me.av} ` : '') + me.name })}</span>{' '}
      <button
        type="button"
        className="linkBtn"
        id="btnMe"
        onClick={async () => {
          const saved = await dialogs.profile(me);
          if (saved) setMe(saved);
        }}
      >
        {t('meEdit')}
      </button>
    </div>
  );
}

type Game = { phase?: string; round?: number; totalRounds?: number; teamCount?: number };
type Teams = Record<string, { online?: boolean }>;

// The host's device offers the last room again.
function ResumeRoom() {
  const t = useT();
  const [last, setLast] = useState<{ room: string; game: Game; teams: Teams } | null>(null);
  useEffect(() => {
    const room: string | undefined = readLast()?.room;
    if (!room) return;
    let active = true;
    void (async () => {
      const [game, teams] = await Promise.all([net.get<Game>(room, 'game'), net.get<Teams>(room, 'teams')]);
      if (!game || (await isClosed(room))) forgetHost(room);
      else if (active) setLast({ room, game, teams: teams || {} });
    })().catch(() => {}); // not readable now: not offered
    return () => {
      active = false;
    };
  }, []);
  if (!last) return null;
  const { room, game, teams } = last;
  const letters: string[] = teamsOf(game);
  return (
    <div id="resumeBox" className="resumeBox">
      <button id="btnResume" type="button" className="big green" onClick={() => void openRoom(room)}>
        {t('resumeRoom', { room })}
      </button>
      <div id="resumeInfo" className="resumeInfo">
        {game.phase === 'lobby'
          ? t('resumeLobby', { n: letters.filter((letter) => teams[letter]?.online).length, total: letters.length })
          : game.phase === 'final'
            ? t('resumeFinal')
            : t('resumeRound', { r: game.round || 1, total: game.totalRounds || '' })}
      </div>
    </div>
  );
}
