import { useEffect, useState } from 'react';
import { Dialog } from '../../ui/Dialog';
import { useT, useText, type Text } from '../texts';
import { qrSvg } from '../qr';
import { copyText } from '../browser';

export type QrLink = { title: Text; hint: Text; url: string; invitation?: () => string }; // with copy and share buttons

const svgUrl = (url: string) => `data:image/svg+xml,${encodeURIComponent(qrSvg(url))}`;

export function QrDialog({ title, hint, url, invitation, onClose }: QrLink & { onClose: () => void }) {
  const t = useT();
  const [copied, setCopied] = useState<{ ok: boolean } | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Dialog easyClose={false} labelledBy="qrModalTitle" onClose={onClose}>
      <div className="modalBox">
        <h2 id="qrModalTitle">{useText(title)}</h2>
        <p id="qrModalHint">{useText(hint)}</p>
        <div id="qrModalCode">
          <img src={svgUrl(url)} alt="" />
        </div>
        <a id="qrModalLink" target="_blank" href={url}>
          {url}
        </a>
        {invitation && (
          <div id="qrModalActs" className="hostBtns">
            <button
              id="qrCopy"
              type="button"
              className="big green"
              onClick={async () => setCopied({ ok: await copyText(invitation()) })}
            >
              {t('copyInvite')}
            </button>
            {'share' in navigator && (
              <button
                id="qrShare"
                type="button"
                className="big secondary"
                onClick={() => navigator.share({ title: 'Santa Picasso', text: invitation() }).catch(() => {})}
              >
                {t('shareInvite')}
              </button>
            )}
          </div>
        )}
        <p id="qrCopied" className="copied">
          {copied && t(copied.ok ? 'copied' : 'copyFail')}
        </p>
        <button id="qrModalClose" type="button" className="big green" onClick={onClose}>
          OK 👍
        </button>
      </div>
    </Dialog>
  );
}
