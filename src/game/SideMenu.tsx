// The buttons at the side of the page. The styles show each one only on the screens where it belongs.
import { type ReactNode } from 'react';
import { LanguageSwitch } from '../ui/LanguageSwitch';
import { askAdmin } from './admin';
import { dialogs } from './dialogs';
import { getHost, getMeter } from './host/host-store';
import { showWatchLink } from './host/links';
import { closeRoom } from './host/open-room';
import { openPlayers } from './host/PlayersDialog';
import { openReadmit } from './host/ReadmitDialog';
import { navPush } from './navigation';
import { show, useScreen } from './page';
import { leaveRoom } from './play/hooks';
import { resetSettings } from './screens/SettingsScreen';
import { useT, type TextKey } from './texts';

const OWN_BAR = ['player', 'guide', 'wait']; // screens with the languages in their own top bar

function open(screen: string) {
  navPush(screen);
  show(screen);
}

export function SideMenu() {
  const t = useT();
  const screen = useScreen();
  const { room = '', watch = false } = getHost() || {};
  const inRoom = screen.startsWith('host') || OWN_BAR.includes(screen);

  const openSettings = () => {
    if (screen !== 'home') return;
    resetSettings();
    open('settings');
  };
  // In a room: how to play this game. At home and in the settings: the help page.
  const openHelp = () => {
    if (inRoom && dialogs.getRoomInfo()) void dialogs.gameInfo();
    else if (screen === 'home' || screen === 'settings') open('help');
  };
  const openAdmin = () => {
    if (screen === 'admin') return;
    if (screen === 'home') void askAdmin();
    else window.open(`${location.href.split('?')[0]}?admin=1`, '_blank'); // the game goes on in this tab
  };

  return (
    <aside id="appSide" className="appSide">
      <button id="btnHome" type="button" className="homeNavBtn" title={t('homeTitle')} onClick={leaveRoom}>
        <span className="arw">⬅</span> <span>{t('homeBtn')}</span>
      </button>
      <button
        id="sideWatch"
        type="button"
        className="watchBtn sideWatch"
        title={t('watchBtn')}
        onClick={() => showWatchLink(room)}
      >
        <span className="eye">👀</span>
        <span>{t('watchShort')}</span>
      </button>
      <div className="sideTop">
        {watch && (
          <div id="watchBadge" className="watchBadge" title={t('watchBadge')}>
            <span className="eye">👀</span>
            <span>{t('watchShort')}</span>
          </div>
        )}
      </div>
      <div id="sideBottom" className="sideBottom">
        <MenuButton id="btnCloseRoom" look="closeNavBtn hostOnly" tip="closeRoomTip" onClick={() => closeRoom(room)}>
          🚪
        </MenuButton>
        <MenuButton
          id="btnNotice"
          look="ntNavBtn hostOnly"
          tip="ntNavTip"
          onClick={() => void dialogs.sendNotice(room)}
        >
          📣
        </MenuButton>
        <MenuButton id="btnPlayers" look="plNavBtn hostOnly" tip="plNavTip" onClick={() => void openPlayers(room)}>
          👥
        </MenuButton>
        <MenuButton id="btnRejoin" look="rjNavBtn hostOnly" tip="rjNavTip" onClick={() => void openReadmit(room)}>
          📱
        </MenuButton>
        <MenuButton
          id="btnMic"
          look="micNavBtn hostOnly"
          tip="micTest"
          onClick={() => void dialogs.micTest(getMeter())}
        >
          🎤
        </MenuButton>
        <MenuButton id="btnFeedback" look="gearBtn fbNavBtn" tip="fbTitle" onClick={() => void dialogs.feedback()}>
          💬
        </MenuButton>
        <MenuButton id="btnHelp" look="gearBtn helpBtn" tip="helpTitle" onClick={openHelp}>
          ❓
        </MenuButton>
        <MenuButton id="btnSettings" look="gearBtn" tip="settingsTitle" onClick={openSettings}>
          ⚙️
        </MenuButton>
        <MenuButton id="btnAdmin" look="adminBtn" tip="adminTitle" onClick={openAdmin}>
          🔐
        </MenuButton>
        {!OWN_BAR.includes(screen) && <LanguageSwitch />}
      </div>
    </aside>
  );
}

type ButtonProps = { id: string; look: string; tip: TextKey; onClick: () => void; children: ReactNode };

function MenuButton({ id, look, tip, onClick, children }: ButtonProps) {
  const t = useT();
  return (
    <button id={id} type="button" className={look} title={t(tip)} aria-label={t(tip)} onClick={onClick}>
      {children}
    </button>
  );
}
