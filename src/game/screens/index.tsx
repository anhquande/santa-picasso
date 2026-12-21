// The moved screens. show() in src/app/core.ts says which screen is on; its component exists only while it is
// shown, so its timers and listeners stop with it.
import { useSyncExternalStore, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { ErrorBoundary } from '../../ui/ErrorMessage';
import { setConnected, showHome } from '../home/home-store';
import { AdminScreen } from './AdminScreen';
import { AlbumScreen } from './AlbumScreen';
import { HelpScreen } from './HelpScreen';
import { HomeScreen } from './HomeScreen';
import { getPlay, playerLabel } from '../play/play-store';
import { PlayScreen } from './PlayScreen';
import { resetSettings, SettingsScreen } from './SettingsScreen';
import { StoryScreen } from './StoryScreen';
import { setWaiting, WaitScreen } from './WaitScreen';

const SCREENS: Record<string, ComponentType> = {
  admin: AdminScreen,
  album: AlbumScreen,
  guide: PlayScreen,
  help: HelpScreen,
  home: HomeScreen,
  hostStory: StoryScreen,
  player: PlayScreen,
  settings: SettingsScreen,
  wait: WaitScreen,
};

const TELEPHONE = ['wait', 'player', 'guide', 'hostStory'];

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
  setWaiting,
  playerLabel,
};

export function Screens() {
  const id = useSyncExternalStore(subscribe, () => current);
  // A player of Telephone goes through several screens, which are drawn by one component.
  const telephone = getPlay()?.kind === 'telephone' && TELEPHONE.includes(id);
  const Screen = telephone ? PlayScreen : SCREENS[id];
  if (!Screen) return null;
  return (
    <ErrorBoundary key={telephone ? 'telephone' : id}>
      <Screen />
    </ErrorBoundary>
  );
}
