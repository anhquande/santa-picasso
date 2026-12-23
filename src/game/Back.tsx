// The way back on every screen of the game page. Whoever waits or plays in a room has to hold it (Quan).
import { BackButton } from '../ui/BackButton';
import { useHome } from './home/home-store';
import { getHost } from './host/host-store';
import { navBack, setLeaveGuard } from './navigation';
import { useScreen } from './page';
import { rememberLeaving } from './play/hooks';
import { useT } from './texts';

const PLAYER_SCREENS = ['player', 'guide', 'wait'];

export function Back() {
  const t = useT();
  const screen = useScreen();
  const { view } = useHome();
  if (screen === 'home' && view.name === 'main') return null;

  const host = getHost();
  const inRoom = screen.startsWith('host') || PLAYER_SCREENS.includes(screen);
  const hold = inRoom && !host?.watch;
  const leave = () => {
    if (inRoom) {
      setLeaveGuard(null); // holding the button was the question
      if (!host) rememberLeaving();
    }
    navBack();
  };
  // key: another screen ends the hold
  return <BackButton key={screen} label={t(hold ? 'holdBack' : 'backTitle')} hold={hold} onBack={leave} />;
}
