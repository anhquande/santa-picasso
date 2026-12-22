// Starts the game page: texts, screens, database, then the screen the address asks for.
import { createRoot } from 'react-dom/client';
import { CustomPics } from '../custom';
import { I18N } from '../i18n';
import { Net } from '../net';
import { Santa } from '../santa';
import { Layers } from '../ui/layers';
import { Badges } from './Badges';
import { setConnected } from './home/home-store';
import { watchHistory } from './navigation';
import { openAddress } from './open-address';
import { keepTitle } from './page';
import { Screens } from './screens';
import { net, setNet } from './session/connection';
import { startDevice } from './session/device';
import { SideMenu } from './SideMenu';

async function start() {
  await I18N.start();
  startDevice();
  createRoot(document.getElementById('ui')!).render(
    <>
      <Badges />
      <SideMenu />
      <Screens />
      <Layers />
    </>,
  );
  keepTitle();
  await Santa.loadCustom(); // the host's own pictures (assets/custom/manifest.json)
  try {
    setNet(await Net.create());
  } catch (error) {
    alert(I18N.t('fbError') + (error as Error).message);
    return;
  }
  // Online the host's pictures are in the database
  if (net.mode === 'firebase') Santa.picLoader = (path: string) => net.read(path);
  await CustomPics.useCloud(net);
  window.santa = { net, I18N }; // for the tests and the browser console
  watchHistory();
  setConnected();
  await openAddress();
}

declare global {
  interface Window {
    santa?: unknown;
  }
}

void start();
