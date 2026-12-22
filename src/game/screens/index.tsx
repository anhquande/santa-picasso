// The screens of the game page. show() says which one is on (src/game/page.ts); its component exists only while
// it is shown, so its timers and listeners stop with it.
import { type ComponentType } from 'react';
import { ErrorBoundary } from '../../ui/ErrorMessage';
import { HostScreen } from '../host/HostScreen';
import { getHost } from '../host/host-store';
import { useScreen } from '../page';
import { AdminScreen } from './AdminScreen';
import { AlbumScreen } from './AlbumScreen';
import { HelpScreen } from './HelpScreen';
import { HomeScreen } from './HomeScreen';
import { getPlay } from '../play/play-store';
import { PlayScreen } from './PlayScreen';
import { SettingsScreen } from './SettingsScreen';

const SCREENS: Record<string, ComponentType> = {
  admin: AdminScreen,
  album: AlbumScreen,
  guide: PlayScreen,
  help: HelpScreen,
  home: HomeScreen,
  player: PlayScreen,
  settings: SettingsScreen,
  wait: PlayScreen,
};

// These games go through several screens, which are drawn by one component.
const SEVERAL: Record<string, string[]> = {
  telephone: ['wait', 'player', 'guide', 'hostStory'],
  activity: ['wait', 'player', 'guide', 'hostAct'],
};

export function Screens() {
  const id = useScreen();
  const kind = getHost() ? 'host' : getPlay()?.kind || '';
  const several = kind === 'host' || !!SEVERAL[kind]?.includes(id);
  const Screen = kind === 'host' ? HostScreen : several ? PlayScreen : SCREENS[id];
  if (!Screen) return null;
  return (
    <ErrorBoundary key={several ? kind : id}>
      <Screen />
    </ErrorBoundary>
  );
}
