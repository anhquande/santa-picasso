// A running game of Telephone on the page of the host: the own task when the host plays, else the progress of all
import { useLayoutEffect } from 'react';
import { type Players } from '../ProfileForm';
import { DescribeStep } from '../telephone/DescribeStep';
import { DrawStep } from '../telephone/DrawStep';
import { type LiveTelephone } from '../telephone/game';
import { useMyStep } from '../telephone/useMyStep';
import { type Blocked, type HostGame } from './game';
import { saveGame } from './host-store';
import { HostTool, HostTools } from './HostTools';
import { TelephoneScreen } from './TelephoneScreen';
import { show } from '../page';
import { chAvName, chColor } from '../rules/people';
import { net } from '../session/connection';
import { DEVICE_ID } from '../session/device';

type Props = { room: string; watch: boolean; game: HostGame; players: Players; blocked: Blocked };

export function HostTelephone(props: Props) {
  const { room, watch } = props;
  const game = props.game as HostGame & LiveTelephone;
  const { step, story, done, setFinished } = useMyStep(room, game, !watch);
  const mine = step && story !== undefined && !done ? step : null;
  const screen = !mine ? 'hostChain' : mine.kind === 'desc' ? 'guide' : 'player';
  useLayoutEffect(() => {
    if (document.body.dataset.screen !== screen) show(screen);
  }, [screen]);
  if (!mine || story === undefined) return <TelephoneScreen {...props} />;

  const view = {
    room,
    game,
    story,
    step: mine,
    who: { name: chAvName(game, DEVICE_ID), style: { color: chColor(game, DEVICE_ID) } },
    onDone: () => setFinished(mine.key),
    hostTools: (
      <HostTools game={game} id="chPause">
        <HostTool id="chSkip" text="chSkip" onClick={() => void saveGame({ endsAt: net.now(), paused: false })} />
      </HostTools>
    ),
  };
  return mine.kind === 'desc' ? (
    <DescribeStep key={mine.key} {...view} />
  ) : (
    <DrawStep key={mine.key} {...view} cover={null} counting />
  );
}
