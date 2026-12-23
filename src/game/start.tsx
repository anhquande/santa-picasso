// Starts the game page: texts, screens, database, then the screen the address asks for.
import { createRoot } from 'react-dom/client';
import { CustomPics } from '../custom';
import { I18N } from '../i18n';
import { Net, type RoomNet } from '../net';
import { Santa } from '../santa';
import { Layers } from '../ui/layers';
import { Back } from './Back';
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
      <Back />
      <SideMenu />
      <Screens />
      <Layers />
    </>,
  );
  keepTitle();
  await Santa.loadCustom(); // the host's own pictures (assets/custom/manifest.json)
  let connected: RoomNet;
  try {
    connected = await Net.create();
    setNet(connected);
  } catch (error) {
    alert(I18N.t('fbError') + (error as Error).message);
    return;
  }
  // Online the host's pictures are in the database
  if (connected.mode === 'firebase') Santa.picLoader = (path: string) => connected.read(path);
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
