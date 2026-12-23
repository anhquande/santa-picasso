// Telephone on the device of a player: waiting, the steps of the game (describe or draw), then the stories.
// The component stays while the screen changes: show() is called here.
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { Rich } from '../../ui/Rich';
import { useRoom } from '../../ui/room-store';
import { type Story } from '../album/saved-games';
import { type Players } from '../ProfileForm';
import { leaveRoom, useLeaveGuard } from '../play/hooks';
import { type Who } from '../play/layout';
import { labelOf, type PlayerPlay } from '../play/play-store';
import { forgetStrokes } from '../play/strokes';
import { StoryScreen } from '../screens/StoryScreen';
import { WaitRoom } from '../screens/WaitScreen';
import { useT } from '../texts';
import { DescribeStep } from './DescribeStep';
import { DrawStep } from './DrawStep';
import { currentStep, strokesOf, type LiveTelephone } from './game';
import { followGame } from '../session/slots';
import { DEVICE_ID, purgeStale } from '../session/device';
import { chColor } from '../rules/people';
import { CH_MIN } from '../rules/kinds';
import { show } from '../page';
import { setGameRole } from '../dialogs/GameInfoDialog';

export function TelephonePlay(play: PlayerPlay) {
  const { room } = play;
  const t = useT();
  const loadedGame = useRoom<LiveTelephone>(room, 'game');
  const game = loadedGame || {};
  const { phase, ring = [] } = game;
  const players = useRoom<Players>(room, 'players') || {};
  const blocked = !!useRoom<Record<string, unknown>>(room, 'blocked')?.[DEVICE_ID];
  const benched = phase === 'chain' && ring.includes(DEVICE_ID) && (blocked || !!game.out?.includes(DEVICE_ID));
  const step = benched ? null : currentStep(room, game);
  const story = useRoom<Story>(room, step && `chain/s${step.story}`);
  const [finished, setFinished] = useState(''); // key of the last step that was handed in
  const done =
    !!step && (finished === step.key || !!(story?.[`e${step.number}`] as { done?: boolean } | undefined)?.done);

  const waiting = loadedGame !== undefined && (!phase || phase === 'lobby');
  const telling = phase === 'show' || phase === 'final';
  const ready = step && story !== undefined && !done;
  const screen = waiting ? 'wait' : telling ? 'hostStory' : ready && step.kind === 'desc' ? 'guide' : 'player';
  useLayoutEffect(() => {
    if (document.body.dataset.screen !== screen) show(screen);
  }, [screen]);

  useLeaveGuard(phase === 'chain' && ring.includes(DEVICE_ID) ? t('leaveChain') : null);
  useEffect(() => {
    if (loadedGame && !followGame(room, 'chain', loadedGame)) setGameRole(loadedGame, 'solo');
  }, [room, loadedGame]);
  useEffect(() => purgeStale('santa-chain:', strokesOf(room)), [room]);
  useEffect(() => {
    if (phase === 'lobby') forgetStrokes(strokesOf(room));
  }, [phase, room]);

  const { name = play.name, av: avatar = play.avatar } = players[DEVICE_ID] || {};
  const who: Who = { name: labelOf({ name, avatar }), style: step ? { color: chColor(game, DEVICE_ID) } : undefined };

  if (waiting)
    return <WaitRoom {...{ room, game, players, name, avatar }} me={DEVICE_ID} min={CH_MIN} onBack={leaveRoom} />;
  if (telling) return <StoryScreen />;
  if (ready && step.kind === 'desc')
    return <DescribeStep key={step.key} {...{ room, game, step, story, who }} onDone={() => setFinished(step.key)} />;

  let cover: ReactNode = null;
  if (benched) cover = <Rich text={t(blocked ? 'blkSpect' : 'blkNext')} />;
  else if (loadedGame && !step) cover = <Rich text={t('chSpectate')} />;
  else if (done) cover = <Rich text={t('chWaitOthers', { k: Math.max(1, game.done || 0), n: ring.length })} />;
  else if (!ready) cover = '⏳';
  return (
    <DrawStep
      {...{ room, game, who, cover }}
      story={story}
      step={ready ? step : null}
      counting={!!step}
      onDone={setFinished}
    />
  );
}
