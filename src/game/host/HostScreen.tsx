// The big screen, for the host and for spectators. The component stays while the game goes from screen to screen:
// show() is called here, or by the parts that have several screens of their own.
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { ActivityPlay } from '../activity/ActivityPlay';
import { type Players } from '../ProfileForm';
import { StoryScreen } from '../screens/StoryScreen';
import { useT } from '../texts';
import { Confetti } from './Confetti';
import { type Blocked, type HostGame, type HostTeams } from './game';
import { hostPlayer } from './host-player';
import { useHostSeat } from './host-seat';
import { HostRound } from './HostRound';
import { HostTelephone } from './HostTelephone';
import { getHost, setHostTitle, useCheers } from './host-store';
import { LobbyScreen } from './LobbyScreen';
import { ResultScreen } from './ResultScreen';
import { RevealScreen } from './RevealScreen';
import { useSettings } from './settings';
import { isAct, isChain, isSolo } from '../rules/kinds';
import { show } from '../page';
import { setGameRole } from '../dialogs/GameInfoDialog';
import { setLeaveGuard } from '../navigation';
import { Santa } from '../../santa';

export function HostScreen() {
  const game = useRoom<HostGame>(getHost()!.room, 'game');
  return game ? <Room game={game} /> : null;
}

const isRound = ({ phase }: HostGame) => phase === 'drawing' || phase === 'collect';

function screenOf(game: HostGame) {
  const { phase } = game;
  if (phase === 'lobby') return 'hostLobby';
  if (isAct(game)) return null; // ActivityPlay
  if (isChain(game)) return phase === 'chain' ? null : 'hostStory'; // HostTelephone
  if (isRound(game)) return null; // HostRound
  if (phase === 'reveal') return 'hostReveal';
  return phase ? 'hostResult' : null;
}

const CHEER = 30; // emojis

function Room({ game }: { game: HostGame }) {
  const { room, watch } = getHost()!;
  const t = useT();
  const loadedTeams = useRoom<HostTeams>(room, 'teams');
  const teams = loadedTeams || {};
  const loadedPlayers = useRoom<Players>(room, 'players');
  const players = loadedPlayers || {};
  const blocked = useRoom<Blocked & object>(room, 'blocked');
  const seat = useHostSeat(room, game, teams, watch);
  const settings = useSettings(game);
  const cheers = useCheers();
  const { phase, round, totalRounds, custom } = game;
  useMemo(() => Santa.learn(custom), [custom]); // pictures that only the host has

  const [updatePlayer] = useState(() => hostPlayer(room));
  useEffect(() => {
    if (!watch && loadedPlayers !== undefined) void updatePlayer(game, players);
  }, [game, loadedPlayers]);

  const running = !watch && !!phase && phase !== 'lobby' && phase !== 'final';
  const question = t('leaveConfirm');
  useEffect(() => {
    setLeaveGuard(() => !running || confirm(question));
  }, [running, question]);
  useEffect(() => setGameRole(game, watch ? 'watch' : 'host'), [game, watch]);

  const screen = screenOf(game);
  useLayoutEffect(() => {
    setHostTitle({ round: `${round || ''}/${totalRounds || ''}`, final: phase === 'final' });
    if (screen && document.body.dataset.screen !== screen) show(screen);
  }, [screen, round, totalRounds, phase]);

  const view = { room, watch, game, teams, blocked };
  return (
    <>
      {screen === 'hostLobby' && <LobbyScreen {...view} {...settings} players={players} />}
      {!isSolo(game) && isRound(game) && <HostRound {...view} teams={loadedTeams} seat={seat} />}
      {screen === 'hostReveal' && <RevealScreen {...view} />}
      {screen === 'hostResult' && <ResultScreen key={`${phase}:${round}`} {...view} />}
      {isChain(game) && phase === 'chain' && <HostTelephone {...view} players={players} />}
      {screen === 'hostStory' && <StoryScreen />}
      {isAct(game) && !screen && phase && <ActivityPlay />}
      {cheers > 0 && <Confetti key={cheers} count={CHEER} />}
    </>
  );
}
