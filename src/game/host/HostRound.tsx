// A round of Blind Draw on the page of the host: the picture for everybody, or in the online game the drawing board or
// the guide's screen of a host who plays. The picture is never on the page of a host who draws.
import { useLayoutEffect } from 'react';
import { TeamDrawer } from '../play/TeamDrawer';
import { TeamGuide } from '../play/TeamGuide';
import { DrawScreen, otherPicture } from './DrawScreen';
import { type Blocked, type HostGame, type HostTeams } from './game';
import { type Seat } from './host-seat';
import { saveGame } from './host-store';
import { HostTool, HostTools } from './HostTools';
import { useRoundEnd } from './useRoundEnd';
import { show } from '../page';
import { isOnline } from '../rules/teams';
import { net } from '../session/connection';

type Props = {
  room: string;
  watch: boolean;
  game: HostGame;
  teams?: HostTeams | null; // undefined while loading
  blocked: Blocked;
  seat: Seat | null;
};

export function HostRound({ seat, teams, ...view }: Props) {
  const { room, watch, game } = view;
  useRoundEnd(room, game, watch);
  const playing = isOnline(game) ? seat : null;
  const screen = !playing ? 'hostDraw' : playing.role === 'draw' ? 'player' : 'guide';
  const loading = teams === undefined; // the host may be the one who must not see the picture
  useLayoutEffect(() => {
    if (!loading && document.body.dataset.screen !== screen) show(screen);
  }, [loading, screen]);
  if (loading) return null;
  if (!playing) return <DrawScreen {...view} teams={teams || {}} />;

  const hostTools = (
    <HostTools game={game} id="btnPause">
      {game.phase === 'drawing' && (
        <>
          <HostTool
            id="btnStopEarly"
            text="stopEarly"
            onClick={() => void saveGame({ endsAt: net.now(), paused: false })}
          />
          <HostTool id="btnNewPic" text="newPic" onClick={() => void otherPicture(room, game)} />
        </>
      )}
    </HostTools>
  );
  const { team } = playing;
  return playing.role === 'draw' ? (
    <TeamDrawer kind="draw" {...{ room, team, hostTools }} stopPresence={nothing} />
  ) : (
    <TeamGuide kind="guide" {...{ room, team, hostTools }} stopPresence={nothing} />
  );
}

const nothing = () => {}; // useHostSeat looks after it
