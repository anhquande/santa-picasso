// The moved screens. show() in src/app/core.ts says which screen is on; its component exists only while it is
// shown, so its timers and listeners stop with it.
import { useSyncExternalStore, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { ErrorBoundary } from '../../ui/ErrorMessage';
import { setConnected, showHome } from '../home/home-store';
import { HostScreen } from '../host/HostScreen';
import { getHost, getHostTitle } from '../host/host-store';
import { openRoom } from '../host/open-room';
import { AdminScreen } from './AdminScreen';
import { AlbumScreen } from './AlbumScreen';
import { HelpScreen } from './HelpScreen';
import { HomeScreen } from './HomeScreen';
import { getPlay, playerLabel } from '../play/play-store';
import { PlayScreen } from './PlayScreen';
import { resetSettings, SettingsScreen } from './SettingsScreen';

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

let current = '';
const readers = new Set<() => void>();
function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}

export const screenActions = {
  setScreen(id: string) {
    current = id;
    flushSync(() => readers.forEach((reader) => reader()));
  },
  resetSettings,
  setConnected,
  showHome,
  playerLabel,
  openRoom,
  getHost,
  getHostTitle,
};

export function Screens() {
  const id = useSyncExternalStore(subscribe, () => current);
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
