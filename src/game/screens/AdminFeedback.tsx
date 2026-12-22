// The feedback from the 💬 dialog, on the admin page
import { useEffect, useState } from 'react';
import { net } from '../session/connection';
import { useT } from '../texts';
import { useDate } from './use-date';

type Feedback = {
  k: string;
  t?: number;
  stars?: number;
  again?: 'yes' | 'maybe' | 'no';
  text?: string;
  lang?: string;
  scr?: string;
  room?: string;
  ref?: string;
  mob?: boolean;
};
const AGAIN = { yes: '👍', maybe: '🤔', no: '👎' };

// "loads" counts the refreshes of the page
export function FeedbackList({ loads }: { loads: number }) {
  const t = useT();
  const date = useDate();
  const [list, setList] = useState<Feedback[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const all: Feedback[] = await net.listFeedback();
      setList(all.sort((a, b) => (b.t || 0) - (a.t || 0)));
      setError('');
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  useEffect(() => {
    if (loads) void load();
  }, [loads]);

  if (error)
    return (
      <div id="admFeedback" className="admFeedback">
        {t('fbErr')} ({error})
      </div>
    );
  const stars = list.flatMap((item) => item.stars || []);
  const again = list.flatMap((item) => item.again || []);
  const average = stars.length ? (stars.reduce((sum, count) => sum + count, 0) / stars.length).toFixed(1) : '–';
  const yes = again.length
    ? `${Math.round((100 * again.filter((answer) => answer === 'yes').length) / again.length)}%`
    : '–';
  return (
    <div id="admFeedback" className="admFeedback">
      {loads > 0 && <p className="admFbSum">{t('fbSummary', { n: list.length, avg: average, yes })}</p>}
      {list.map((item) => (
        <div key={item.k} className="admFbItem">
          <div className="admFbHead">
            {item.stars ? '★'.repeat(item.stars) + '☆'.repeat(5 - item.stars) : ''} {item.again && AGAIN[item.again]}{' '}
            <span className="admFbMeta">
              {[
                date(item.t),
                item.lang || '',
                item.scr || '',
                ...(item.room ? [`🔑 ${item.room}`] : []),
                ...(item.ref ? [`ref=${item.ref}`] : []),
                ...(item.mob ? ['📱'] : []),
              ].join(' · ')}
            </span>
            <button
              type="button"
              className="jumpBtn admFbDel"
              title={t('fbDel')}
              onClick={async () => {
                if (!confirm(`${t('fbDel')}?`)) return;
                await net.removeFeedback(item.k).catch(() => {});
                await load();
              }}
            >
              🗑
            </button>
          </div>
          {item.text && <div className="admFbText">{item.text}</div>}
        </div>
      ))}
    </div>
  );
}
