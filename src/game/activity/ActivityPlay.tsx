// Activity on every device: the players, the host (who may play too) and spectators. The component stays while the
// screen changes: show() is called here.
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { leaveRoom, useLeaveGuard } from '../play/hooks';
import { type Who } from '../play/layout';
import { getPlay, labelOf } from '../play/play-store';
import { type Players } from '../ProfileForm';
import { WaitRoom } from '../screens/WaitScreen';
import { useT } from '../texts';
import { BigBoard, type Role } from './BigBoard';
import { guessesOf, type ActivityLive } from './game';
import { GuessTurn } from './GuessTurn';
import { MyTurn } from './MyTurn';
import { useDescription } from './useDescription';
import { followGame } from '../session/slots';
import { curRoom, hostingRoom } from '../session/room';
import { DEVICE_ID } from '../session/device';
import { chColor } from '../rules/people';
import { ACT_MIN, isAct } from '../rules/kinds';
import { show } from '../page';
import { setGameRole } from '../dialogs/GameInfoDialog';

export function ActivityPlay() {
  const play = getPlay();
  const player = play?.kind === 'activity' ? play : null;
  const room: string = player?.room || curRoom;
  const role: Role = player ? 'player' : hostingRoom === room ? 'host' : 'watch';

  const loadedGame = useRoom<ActivityLive>(room, 'game');
  const game = loadedGame || {};
  const { phase, gameId = '', ring = [] } = game;
  const players = useRoom<Players>(room, 'players') || {};
  const blocked = useRoom<Record<string, unknown>>(room, 'blocked');
  const active = isAct(game) && phase === 'act';
  const turn = (active && game.turn) || {};
  const { n, state, mode, drawer } = turn;
  const key = `${gameId}:${n}`;
  const stored = useRoom<Parameters<typeof guessesOf>[0]>(room, n ? `act/t${n}/g` : null);
  const guesses = useMemo(() => guessesOf(stored), [stored]);
  const description = useDescription({
    room,
    turn: n && mode === 'voice' ? `act/t${n}` : null,
    id: key,
    listen: role !== 'watch' && drawer !== DEVICE_ID,
    quiet: !!turn.buzz,
  });

  const inGame = role !== 'watch' && ring.includes(DEVICE_ID);
  const benched = role === 'player' && (!!blocked?.[DEVICE_ID] || !!turn.out?.includes(DEVICE_ID));
  const mine = inGame && !benched && drawer === DEVICE_ID;
  const [drawn, setDrawn] = useState(''); // the turn whose picture has been sent
  const myTurn =
    mine && (state === 'card' || state === 'draw' || (state === 'done' && mode !== 'voice' && drawn !== key));
  const guessing = role === 'player' && inGame && !benched && !mine && state === 'draw';
  const waiting = role === 'player' && (!phase || phase === 'lobby');

  const screen = waiting
    ? 'wait'
    : guessing || (myTurn && mode === 'voice' && state === 'draw')
      ? 'guide'
      : myTurn
        ? 'player'
        : 'hostAct';
  const ready = !!loadedGame && isAct(game) && (waiting || phase === 'act' || phase === 'final');
  useLayoutEffect(() => {
    if (ready && document.body.dataset.screen !== screen) show(screen);
  }, [ready, screen]);

  const { name = player?.name || '', av: avatar = player?.avatar || null } = players[DEVICE_ID] || {};
  const who: Who = {
    name: labelOf({ name, avatar }),
    style: inGame ? { color: chColor(game, DEVICE_ID) } : undefined,
  };

  let view = null;
  if (ready && waiting)
    view = <WaitRoom {...{ room, game, players, name, avatar }} me={DEVICE_ID} min={ACT_MIN} onBack={leaveRoom} />;
  else if (ready && myTurn)
    view = (
      <MyTurn
        key={key}
        {...{ room, game, turn, guesses, who, description }}
        embedded={role === 'host'}
        onDrawn={() => setDrawn(key)}
      />
    );
  else if (ready && guessing) view = <GuessTurn key={key} {...{ room, game, turn, guesses, who, description }} />;
  else if (ready) view = <BigBoard {...{ room, role, game, turn, guesses, blocked, description }} />;
  return (
    <>
      {player && <PlayerRules room={room} game={loadedGame} playing={active && ring.includes(DEVICE_ID)} />}
      {view}
    </>
  );
}

type RulesProps = { room: string; game: ActivityLive | null | undefined; playing: boolean };

// Asks before a player leaves, and follows the host to another game
function PlayerRules({ room, game, playing }: RulesProps) {
  const t = useT();
  useLeaveGuard(playing ? t('leaveChain') : null);
  useEffect(() => {
    if (game && !followGame(room, 'act', game)) setGameRole(game, 'solo');
  }, [room, game]);
  return null;
}
