import { useState } from 'react';
import { IdeaCard } from './IdeaCard';
import { FLOW, ICON, withStatus, type Idea } from './ideas';
import { useT } from './texts';

// One column per status, most votes first. Rejected ideas are hidden behind a button.
export function FeedbackRoadmap({ ideas }: { ideas: Idea[] }) {
  const t = useT();
  const [showRejected, setShowRejected] = useState(false);
  const rejected = withStatus(ideas, 'rejected');
  return (
    <>
      <div id="board" className="board">
        {FLOW.map((status) => {
          const items = withStatus(ideas, status);
          return (
            <div key={status} className={`col st-${status}`}>
              <div className="colHead">
                <span className="colI">{ICON[status]}</span>
                <b>{t(`s_${status}`)}</b>
                <span className="colN">{items.length}</span>
                <small>{t(`d_${status}`)}</small>
              </div>
              <div className="colBody">
                {items.map((idea) => (
                  <IdeaCard key={idea.id} idea={idea} compact />
                ))}
                {!items.length && <p className="empty sm">{t('mapEmpty')}</p>}
              </div>
            </div>
          );
        })}
      </div>
      {rejected.length > 0 && (
        <button id="rejToggle" type="button" className="linkBtn" onClick={() => setShowRejected(!showRejected)}>
          {showRejected ? t('rejHide') : t('rejShow', { n: rejected.length })}
        </button>
      )}
      {showRejected && rejected.length > 0 && (
        <div id="rejList" className="list rejList">
          {rejected.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} compact />
          ))}
        </div>
      )}
    </>
  );
}
