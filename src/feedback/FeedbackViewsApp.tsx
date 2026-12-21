import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IdeaCardView, type IdeaCard } from './FeedbackIdeaList';
import { FeedbackModeratorDialog } from './FeedbackModeratorDialog';
import { FeedbackIdeaDialog } from './FeedbackIdeaDialog';

type ShippedIdea = { id: string; title: string; date: string };
type RoadmapColumn = {
  status: string;
  icon: string;
  title: string;
  hint: string;
  items: IdeaCard[];
};
type ViewsUpdate = {
  shipped: ShippedIdea[];
  columns: RoadmapColumn[];
  rejected: IdeaCard[];
  mapEmpty: string;
};

const EMPTY: ViewsUpdate = { shipped: [], columns: [], rejected: [], mapEmpty: '' };

function renderPortal(id: string, content: ReactNode) {
  const target = document.getElementById(id);
  return target ? createPortal(content, target, id) : null;
}

export function FeedbackViewsApp({ onReady }: { onReady: () => void }) {
  const [views, setViews] = useState(EMPTY);

  useEffect(() => {
    const onViewsUpdate = (event: Event) => setViews((event as CustomEvent<ViewsUpdate>).detail);
    window.addEventListener('feedback-ideas-views-update', onViewsUpdate);
    onReady();
    return () => window.removeEventListener('feedback-ideas-views-update', onViewsUpdate);
  }, [onReady]);

  return (
    <>
      {renderPortal(
        'shipList',
        views.shipped.map((idea) => (
          <button key={idea.id} className="ship" data-open={idea.id}>
            <span>✅</span>
            <b>{idea.title}</b>
            <small>{idea.date}</small>
          </button>
        )),
      )}
      {renderPortal(
        'board',
        views.columns.map((column) => (
          <div key={column.status} className={`col st-${column.status}`}>
            <div className="colHead">
              <span className="colI">{column.icon}</span>
              <b>{column.title}</b>
              <span className="colN">{column.items.length}</span>
              <small>{column.hint}</small>
            </div>
            <div className="colBody">
              {column.items.length ? (
                column.items.map((idea) => <IdeaCardView key={idea.id} idea={idea} compact />)
              ) : (
                <p className="empty sm">{views.mapEmpty}</p>
              )}
            </div>
          </div>
        )),
      )}
      {renderPortal(
        'rejList',
        views.rejected.map((idea) => <IdeaCardView key={idea.id} idea={idea} compact />),
      )}
      {renderPortal('feedback-moderator-portal', <FeedbackModeratorDialog />)}
      {renderPortal('feedback-detail-portal', <FeedbackIdeaDialog />)}
    </>
  );
}
