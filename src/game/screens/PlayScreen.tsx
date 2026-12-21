import { getPlay } from '../play/play-store';
import { TeamDrawer } from '../play/TeamDrawer';
import { TeamGuide } from '../play/TeamGuide';
import { TelephonePlay } from '../telephone/TelephonePlay';

// The drawing board and the guide's screen
export function PlayScreen() {
  const play = getPlay();
  if (!play) return null; // Activity still uses the old screens
  if (play.kind === 'telephone') return <TelephonePlay {...play} />;
  return play.kind === 'draw' ? <TeamDrawer {...play} /> : <TeamGuide {...play} />;
}
