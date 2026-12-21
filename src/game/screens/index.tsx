// The moved screens. show() in src/app/core.ts says which screen is on; its component lives in the <section> with the
// same id in index.html and exists only while it is shown, so its timers and listeners stop with it.
import { useSyncExternalStore, type ComponentType } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { ErrorBoundary } from '../../ui/ErrorMessage';
import { AdminScreen } from './AdminScreen';
import { AlbumScreen } from './AlbumScreen';
import { HelpScreen } from './HelpScreen';
import { resetSettings, SettingsScreen } from './SettingsScreen';

const SCREENS: Record<string, ComponentType> = {
  admin: AdminScreen,
  album: AlbumScreen,
  help: HelpScreen,
  settings: SettingsScreen,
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
};

export function Screens() {
  const id = useSyncExternalStore(subscribe, () => current);
  const Screen = SCREENS[id];
  if (!Screen) return null;
  return createPortal(
    <ErrorBoundary>
      <Screen />
    </ErrorBoundary>,
    document.getElementById(id)!,
    id,
  );
}
