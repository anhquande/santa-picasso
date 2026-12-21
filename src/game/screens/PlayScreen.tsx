import { getPlay } from '../play/play-store';
import { TeamDrawer } from '../play/TeamDrawer';
import { TeamGuide } from '../play/TeamGuide';

// The drawing board and the guide's screen
export function PlayScreen() {
  const play = getPlay();
  if (!play) return null; // Telephone and Activity still use the old screens
  return play.kind === 'draw' ? <TeamDrawer {...play} /> : <TeamGuide {...play} />;
}
