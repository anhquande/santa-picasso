// The room before the game: who is there, how to join, the settings
import { useEffect, useState } from 'react';
import { ModeIcon } from '../play/parts';
import { type Players } from '../ProfileForm';
import { useT } from '../texts';
import { guidesOf, hasDrawer, playersIn, type Blocked, type HostGame, type HostTeams } from './game';
import { GameSettings } from './GameSettings';
import { showInvitation } from './links';
import { PlayerList } from './PlayerList';
import { type SettingsProps } from './settings';
import { startGame } from './start';
import { TeamCards } from './TeamCards';
import { myPin } from '../session/host-pin';
import { isOnline, teamsOf } from '../rules/teams';
import { editorsIn } from '../rules/people';
import { ACT_MIN, CH_MIN, isAct, isSolo } from '../rules/kinds';

type Props = SettingsProps & {
  room: string;
  watch: boolean;
  game: HostGame;
  teams: HostTeams;
  players: Players;
  blocked: Blocked;
};

export function LobbyScreen({ room, watch, game, teams, players, blocked, ...settingsProps }: Props) {
  const t = useT();
  const { settings } = settingsProps;
  const solo: boolean = isSolo(game);
  const online: boolean = isOnline(game);
  const everybody = playersIn(players);
  const ready = everybody.filter(({ id, online: here }) => here && !blocked?.[id]).length;
  const min: number = isAct(game) ? ACT_MIN : CH_MIN;
  const editors = solo ? editorsIn(players, (id) => !!blocked?.[id]) : [];
  const mayStart = solo
    ? !editors.length && ready >= min && (!isAct(game) || settings.draw || settings.describe)
    : (teamsOf(game) as string[]).every(
        (team) => hasDrawer(teams[team], blocked) && (!online || guidesOf(teams[team], blocked).length > 0),
      );
  const look = ['screen', online && 'online', solo && 'solo'].filter(Boolean).join(' ');
  return (
    <section id="hostLobby" className={look}>
      <h1>
        <span>{t('roomCodeLbl')}</span>{' '}
        <span id="roomCode" className="code">
          {room}
        </span>
        <ModeIcon />
        {!watch && <PinChip room={room} />}
      </h1>
      <div className="lobbyMain">
        {solo ? (
          <PlayerList {...{ room, watch, blocked, ready, min }} players={everybody} />
        ) : (
          <TeamCards {...{ room, watch, game, teams, blocked }} />
        )}
        <div className="lobbySide">
          {!watch && (
            <>
              <GameSettings {...{ room, game, players }} {...settingsProps} />
              {editors.length > 0 && (
                <p id="lobbyEdit" className="lobbyEdit">
                  {t('waitEdit', { who: editors.join(', ') })}
                </p>
              )}
              <div className="lobbyBtns">
                <button
                  id="btnInvite"
                  type="button"
                  className="big secondary"
                  onClick={() => showInvitation(room, game, teams)}
                >
                  {t('inviteBtn')}
                </button>
                <button
                  id="btnStart"
                  type="button"
                  className="big"
                  disabled={!mayStart}
                  onClick={() => void startGame(game, settings)}
                >
                  {t('start')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

const PIN_SHOWN = 4000; // ms; everybody sees the big screen

// 🔒 The PIN again, on a device that knows it
function PinChip({ room }: { room: string }) {
  const t = useT();
  const pin: string | undefined = myPin(room)?.p;
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(false), PIN_SHOWN);
    return () => clearTimeout(timer);
  }, [shown]);
  if (!pin) return null;
  return (
    <button id="pinChip" type="button" className="pinChip" title={t('pinChipTip')} onClick={() => setShown(!shown)}>
      🔒{shown && ` ${pin}`}
    </button>
  );
}
