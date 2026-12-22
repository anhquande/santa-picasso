// The QR code or link of a team (?room=<room>&team=<team>&role=guide): a welcome, then the board or the guide's
// screen. Without a valid team in the address: a small form with team and role.
import { type TeamGame } from '../play/game';
import { useEffect, useState } from 'react';
import { Rich } from '../../ui/Rich';
import { type Team } from '../album/saved-games';
import { enterAsDrawer, enterAsGuide, TeamBusyError } from '../play/enter-team';
import { useT } from '../texts';
import { showHome } from './home-store';
import { net } from '../session/connection';
import { ALL_TEAMS, teamName } from '../rules/teams';
import { isSolo } from '../rules/kinds';
import { navBack } from '../navigation';

export type TeamLink = {
  room: string;
  team?: string;
  guide: boolean;
  swap?: string | null; // one-time code that lets this device replace the one of the team
  start?: 'now' | 'soon'; // "soon": after a countdown
};
const COUNTDOWN = 10; // seconds

export function JoinForm({ link }: { link: TeamLink }) {
  const t = useT();
  const fromLink = !!link.team;
  const [room, setRoom] = useState(link.room);
  const [team, setTeam] = useState(link.team || 'A');
  const [guide, setGuide] = useState(link.guide);
  const [teams, setTeams] = useState<Record<string, Team> | null>(null);
  const [error, setError] = useState('');
  const [busyTeam, setBusyTeam] = useState(false);
  const [left, setLeft] = useState<number | null>(null);

  const join = async () => {
    setLeft(null);
    const code = room.trim().toUpperCase();
    if (!code) return setError(t('enterRoom'));
    setBusyTeam(false);
    // Telephone and Activity have no teams: asks for the name instead
    if (isSolo(await net.get<TeamGame>(code, 'game').catch(() => null))) {
      history.replaceState(history.state, '', `?join=${code}`);
      return showHome({ name: 'room', room: code });
    }
    setError('');
    try {
      await (guide ? enterAsGuide(code, team) : enterAsDrawer(code, team, link.swap));
    } catch (problem) {
      if (problem instanceof TeamBusyError) setBusyTeam(true);
      else setError((problem as Error).message);
    }
  };

  useEffect(() => {
    if (!fromLink) return;
    let active = true;
    net.get<Record<string, Team>>(link.room, 'teams').then(
      (loaded) => active && setTeams(loaded),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [link.room, fromLink]);
  useEffect(() => {
    if (link.start === 'now') void join();
    if (link.start === 'soon') setLeft(COUNTDOWN);
  }, [link.start]);
  useEffect(() => {
    if (left === null) return;
    if (!left) {
      void join();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return (
    <>
      {fromLink ? (
        <>
          <div id="welcome" className="welcome">
            <Rich
              text={t(guide ? 'welcomeGuide' : 'welcome')}
              params={{ room, team: <span className={`t${team}`}>{teamName(teams, team)}</span> }}
            />
          </div>
          {left !== null && (
            <div id="autoJoin" className="autoJoin">
              <Rich text={t('autoJoin')} params={{ s: <b>{left}</b> }} />
            </div>
          )}
        </>
      ) : (
        <>
          <label className="manualJoin">
            <span>{t('roomCode')}</span>{' '}
            <input
              id="inRoom"
              maxLength={6}
              autoComplete="off"
              placeholder={t('roomPh')}
              value={room}
              onChange={(event) => setRoom(event.target.value)}
            />
          </label>
          <div className="teamPick manualJoin">
            {ALL_TEAMS.map((letter: string) => (
              <label key={letter}>
                <input type="radio" name="team" checked={team === letter} onChange={() => setTeam(letter)} />{' '}
                <span className={`t${letter}`}>
                  {t('team')} {letter}
                </span>
              </label>
            ))}
          </div>
          <div className="rolePick manualJoin">
            <label>
              <input type="radio" name="role" checked={!guide} onChange={() => setGuide(false)} />{' '}
              <span>{t('roleDraw')}</span>
            </label>
            <label>
              <input type="radio" name="role" checked={guide} onChange={() => setGuide(true)} />{' '}
              <span>{t('roleGuide')}</span>
            </label>
          </div>
        </>
      )}
      <button id="btnJoin" type="button" className="big green" onClick={() => void join()}>
        {t('join')}
      </button>
      <p id="joinErr" className="err">
        {error}
      </p>
      {busyTeam && (
        <div id="teamBusy" className="teamBusy">
          <p>{t('teamBusy')}</p>
        </div>
      )}
      {!fromLink && (
        <button id="btnBackHome" type="button" className="linkBtn manualJoin" onClick={() => navBack()}>
          {t('back')}
        </button>
      )}
    </>
  );
}
