// Small messages over every screen: test mode, no connection, blocked by the host
import { useEffect, useState } from 'react';
import { useHome } from './home/home-store';
import { useBlockedMe } from './session/blocked';
import { net } from './session/connection';
import { useT } from './texts';

export function Badges() {
  const t = useT();
  const { connected } = useHome();
  const blocked = useBlockedMe();
  return (
    <>
      {connected && net.mode === 'local' && (
        <div id="modeBanner" className="banner">
          {t('localMode')}
        </div>
      )}
      {connected && <ConnectionBadge />}
      {blocked && (
        <div id="blkBadge" className="blkBadge">
          {t('plStBlocked')}
        </div>
      )}
    </>
  );
}

const LOST_AFTER = 2000; // ms
const FIRST_TIME = 6000; // connecting for the first time takes longer

// What was written without a connection is sent when it is back.
function ConnectionBadge() {
  const t = useT();
  const [lost, setLost] = useState(false);
  useEffect(() => {
    let wait = FIRST_TIME;
    let timer: ReturnType<typeof setTimeout>;
    net.onConnection((online: boolean) => {
      clearTimeout(timer);
      if (online) {
        wait = LOST_AFTER;
        setLost(false);
      } else timer = setTimeout(() => setLost(true), wait);
    });
  }, []);
  return lost ? (
    <div id="netBadge" className="netBadge">
      {t('offline')}
    </div>
  ) : null;
}
