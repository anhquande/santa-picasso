// Messages over the whole screen: a notice from the host, "you are blocked" and "you may play again"
import { useT } from '../texts';

export function NoticeMessage({ text, onClose }: { text: string; onClose: () => void }) {
  const t = useT();
  return (
    <div id="ntShow" className="ntShow" role="alert">
      <div className="ntCard">
        <div className="ntTitle">{t('ntFrom')}</div>
        <div id="ntMsg" className="ntMsg">
          {text}
        </div>
        <button id="ntOk" type="button" className="big" onClick={onClose}>
          OK 👍
        </button>
      </div>
    </div>
  );
}

export function BlockedMessage({ blocked, onClose }: { blocked: boolean; onClose: () => void }) {
  const t = useT();
  return (
    <div id="blkShow" className={`ntShow blkShow${blocked ? ' on' : ''}`} role="alert">
      <div className="ntCard">
        <div id="blkTitle" className="ntTitle">
          {t(blocked ? 'blkTitle' : 'unblkTitle')}
        </div>
        <div id="blkMsg" className="ntMsg blkMsg">
          {t(blocked ? 'blkMsg' : 'unblkMsg')}
        </div>
        <button id="blkOk" type="button" className="big" onClick={onClose}>
          OK 👍
        </button>
      </div>
    </div>
  );
}
