// The way into a room (?join=<room> or the code on the home page). A device without a name is asked for one.
// Telephone and Activity start right away with the known name; in the team games one picks a team and a role.
import { useEffect, useRef, useState } from 'react';
import { Rich } from '../../ui/Rich';
import { useRoom } from '../../ui/room-store';
import { type Team } from '../album/saved-games';
import { freeAvatar, ProfileForm, type Players, type Profile } from '../ProfileForm';
import { enterAsDrawer, enterAsGuide } from '../play/enter-team';
import { enterGame } from '../play/enter-player';
import { useT } from '../texts';
import { DeadRoom } from './DeadRoom';
import { adoptPid, noAuto, reclaimSlot, savedPid } from '../session/slots';
import { DEVICE_ID, loadProfile, saveProfile } from '../session/device';
import { guideCount, isOnline, teamName, teamsOf } from '../rules/teams';
import { nameTaken } from '../rules/people';
import { isAct, isSolo } from '../rules/kinds';

type Game = { play?: string; phase?: string; ring?: string[]; archive?: string; teamCount?: number };
type LiveTeam = Team & { online?: boolean; device?: string; guides?: Record<string, boolean> };
type Teams = Record<string, LiveTeam>;
type Blocked = Record<string, unknown>;

export function RoomEntrance({ room, message = '' }: { room: string; message?: string }) {
  const [error, setError] = useState(message);
  const game = useRoom<Game>(room, 'game');
  const closed = !!useRoom(room, 'closed');
  const gone = game === null || closed;
  return (
    <>
      <div id="chooser" className="chooser">
        {game === undefined ? (
          '⏳'
        ) : gone ? (
          <DeadRoom room={room} closed={closed} archive={game?.archive} />
        ) : isSolo(game) ? (
          <PlayerEntrance room={room} game={game} onError={setError} />
        ) : (
          <TeamEntrance room={room} game={game} onError={setError} />
        )}
      </div>
      <p id="joinErr" className="err">
        {error}
      </p>
    </>
  );
}

type Props = { room: string; game: Game; onError: (message: string) => void };

function PlayerEntrance({ room, game, onError }: Props) {
  const t = useT();
  const players = useRoom<Players>(room, 'players');
  const [profile] = useState<Profile | null>(loadProfile);
  const [form, setForm] = useState<{ name?: string; avatar?: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const loaded = players !== undefined;
  const people = players || {};

  const enter = (name: string, avatar: string | null) => {
    setBusy(true);
    onError('');
    enterGame(isAct(game) ? 'activity' : 'telephone', room, name, avatar).catch((problem: Error) => {
      onError(problem.message);
      setForm({ name, avatar });
      setBusy(false);
    });
  };

  const decided = useRef(false);
  useEffect(() => {
    if (!loaded || decided.current) return;
    decided.current = true;
    // A new tab of a browser that was in this room before: takes its old id again
    const saved = people[DEVICE_ID] ? null : savedPid(room);
    const old = saved ? people[saved.id] : null;
    if (saved && old?.name && !old.host) adoptPid(room, saved);
    const me = people[DEVICE_ID];
    if (!noAuto && me?.name) return enter(me.name, me.av || null);
    if (!noAuto && profile && !nameTaken(people, profile.name, DEVICE_ID))
      return enter(profile.name, freeAvatar(people, profile.av));
    setForm({ name: me?.name || profile?.name, avatar: me?.av || profile?.av });
  }, [loaded]);

  if (!form) return '⏳';
  const running = game.phase && game.phase !== 'lobby' && !game.ring?.includes(DEVICE_ID);
  return (
    <ProfileForm
      head={<Rich text={t(isAct(game) ? 'actJoinHead' : 'chJoinHead')} params={{ room }} />}
      button={t('chJoin')}
      name={form.name}
      avatar={form.avatar}
      players={people}
      knownName={people[DEVICE_ID]?.name}
      busy={busy}
      note={running && <p className="chNote">{t('chRunning')}</p>}
      onSubmit={enter}
      onReclaim={async (id) => {
        const player = await reclaimSlot(room, id);
        enter(player.name!, player.av || null);
      }}
    />
  );
}

function TeamEntrance({ room, game, onError }: Props) {
  const t = useT();
  const teams = useRoom<Teams>(room, 'teams') || {};
  const blocked = useRoom<Blocked>(room, 'blocked') || {};
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [editing, setEditing] = useState(!profile);
  const [busy, setBusy] = useState(false);
  const online: boolean = isOnline(game);

  if (editing || !profile)
    return (
      <ProfileForm
        head={<Rich text={t('profHead')} params={{ room }} />}
        button={t('profNext')}
        name={profile?.name}
        avatar={profile?.av}
        onSubmit={(name, avatar) => {
          saveProfile(name, avatar);
          setProfile({ name, av: avatar });
          setEditing(false);
        }}
      />
    );

  const enter = async (start: (room: string, team: string) => Promise<void>, team: string) => {
    setBusy(true);
    onError('');
    try {
      await start(room, team);
    } catch (problem) {
      onError((problem as Error).message);
      setBusy(false);
    }
  };
  return (
    <>
      <div className="meHello">
        {t('chHello', { who: (profile.av ? `${profile.av} ` : '') + profile.name })}{' '}
        <button type="button" className="linkBtn chMe" onClick={() => setEditing(true)}>
          {t('meEdit')}
        </button>
      </div>
      <div className="chHead">
        <Rich text={t(online ? 'chooseHead' : 'chooseHeadHall')} params={{ room }} />
      </div>
      {teamsOf(game).map((letter: string) => {
        const team = teams[letter] || {};
        const taken = team.online && !!team.device && team.device !== DEVICE_ID && !blocked[team.device];
        const guides: number = guideCount(team);
        return (
          <div key={letter} className="chRow">
            <span className={`chName t${letter}`}>{teamName(teams, letter)}</span>
            <span className="chBtns">
              <button
                type="button"
                className="chBtn"
                disabled={busy || taken}
                onClick={() => void enter(enterAsDrawer, letter)}
              >
                {t(taken ? 'chTaken' : 'roleDraw')}
              </button>
              {online && (
                <button
                  type="button"
                  className="chBtn guide"
                  disabled={busy}
                  onClick={() => void enter(enterAsGuide, letter)}
                >
                  {t('roleGuide')}
                  {guides > 0 && <small> ({guides})</small>}
                </button>
              )}
            </span>
          </div>
        );
      })}
    </>
  );
}
