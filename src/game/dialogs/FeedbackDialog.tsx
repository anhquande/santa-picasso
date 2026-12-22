// 💬 Feedback after a game: stars, play again?, a few lines -> feedback/<key> (read on the admin page)
import { useState } from 'react';
import { Dialog } from '../../ui/Dialog';
import { getLang } from '../../ui/useLang';
import { useT } from '../texts';
import { net } from '../session/connection';
import { getScreen } from '../page';
import { REF, isMobile } from '../browser';

const STARS = [1, 2, 3, 4, 5];
const AGAIN = { yes: 'fbYes', maybe: 'fbMaybe', no: 'fbNo' } as const;
type Again = keyof typeof AGAIN;

// The room in the address, whatever screen it opened
function roomInAddress() {
  const query = new URLSearchParams(location.search);
  const code = ['host', 'room', 'join', 'watch', 'album'].map((name) => query.get(name)).find(Boolean) || '';
  return code
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [stars, setStars] = useState(0);
  const [again, setAgain] = useState<Again | ''>('');
  const [text, setText] = useState('');
  const [state, setState] = useState<'' | 'empty' | 'sending' | 'sent' | { error: string }>('');

  const send = async () => {
    const words = text.trim();
    if (!stars && !again && !words) return setState('empty');
    const room = roomInAddress();
    setState('sending');
    try {
      await net.addFeedback({
        t: Date.now(),
        lang: getLang(),
        scr: getScreen(),
        ...(stars && { stars }),
        ...(again && { again }),
        ...(words && { text: words }),
        ...(room && { room }),
        ...(REF && { ref: REF }),
        mob: isMobile(),
      });
      setState('sent');
      setTimeout(onClose, 1600);
    } catch (error) {
      setState({ error: (error as Error).message });
    }
  };
  const failed = typeof state === 'object';

  return (
    <Dialog easyClose={false} labelledBy="fbHead" onClose={onClose}>
      <div className="modalBox fbBox">
        <h2 id="fbHead">{t('fbTitle')}</h2>
        <p className="fbQ">{t('fbStarsQ')}</p>
        <div id="fbStars" className="fbStars">
          {STARS.map((star) => (
            <button key={star} type="button" className={star <= stars ? 'on' : ''} onClick={() => setStars(star)}>
              ★
            </button>
          ))}
        </div>
        <p className="fbQ">{t('fbAgainQ')}</p>
        <div id="fbAgain" className="fbChoice">
          {(Object.keys(AGAIN) as Again[]).map((choice) => (
            <button
              key={choice}
              type="button"
              className={choice === again ? 'on' : ''}
              onClick={() => setAgain(choice)}
            >
              {t(AGAIN[choice])}
            </button>
          ))}
        </div>
        <textarea
          id="fbText"
          maxLength={1500}
          rows={4}
          placeholder={t('fbPh')}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <p id="fbMsg" className={`fbMsg${state === 'sent' ? ' ok' : state === 'empty' || failed ? ' bad' : ''}`}>
          {state === 'empty' && t('fbEmpty')}
          {state === 'sent' && t('fbThanks')}
          {failed && `${t('fbErr')} (${state.error})`}
        </p>
        <a className="ideasLink fbIdeas" href="feedback.html" target="_blank" rel="noopener">
          {t('ideasMore')}
        </a>
        <div className="hostBtns">
          <button
            id="fbSend"
            type="button"
            className="big"
            disabled={state === 'sending' || state === 'sent'}
            onClick={() => void send()}
          >
            {t('fbSend')}
          </button>
          <button id="fbClose" type="button" className="big secondary" onClick={onClose}>
            {t('fbClose')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
