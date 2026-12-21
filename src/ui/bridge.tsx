// The only way from the old scripts in src/app/ to the React parts of the game page: window.UI, one typed function
// per dialog and one for the screens (specs/019-react-migration/contracts/ui.md). Goes when the last old caller is gone.
import { createRoot } from 'react-dom/client';
import { dialogs } from '../game/dialogs';
import { Screens, screenActions } from '../game/screens';
import { Layers } from './layers';

const bridge = { ...dialogs, ...screenActions };
export type Bridge = typeof bridge; // the type of the global UI in types/globals.d.ts

export function startBridge() {
  window.UI = bridge;
  createRoot(document.getElementById('ui')!).render(
    <>
      <Screens />
      <Layers />
    </>,
  );
}
