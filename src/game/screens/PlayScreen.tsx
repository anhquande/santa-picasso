import { ActivityPlay } from '../activity/ActivityPlay';
import { getPlay } from '../play/play-store';
import { TeamDrawer } from '../play/TeamDrawer';
import { TeamGuide } from '../play/TeamGuide';
import { TelephonePlay } from '../telephone/TelephonePlay';

// What this device plays: the drawing board, the guide's screen, ...
export function PlayScreen() {
  const play = getPlay();
  if (!play || play.kind === 'activity') return <ActivityPlay />; // without a play: the host or a spectator
  if (play.kind === 'telephone') return <TelephonePlay {...play} />;
  return play.kind === 'draw' ? <TeamDrawer {...play} /> : <TeamGuide {...play} />;
}
