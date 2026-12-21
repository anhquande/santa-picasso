import { useEffect, useState } from 'react';

export type IdeaCard = {
  id: string;
  type: string;
  status: string;
  title: string;
  body: string;
  statusLabel: string;
  typeLabel: string;
  date: string;
  author?: string;
  hasReply: boolean;
  votes: number;
  voted: boolean;
  voteTitle: string;
};

type ListUpdate = {
  items: IdeaCard[];
  emptyMessage: string;
};

const LOADING: ListUpdate = { items: [], emptyMessage: 'Loading…' };

export function IdeaCardView({ idea, compact = false }: { idea: IdeaCard; compact?: boolean }) {
  const body = idea.body.trim();
  return (
    <article className={`item ty-${idea.type}${compact ? ' compact' : ''}`} data-open={idea.id} tabIndex={0}>
      <button
        className={`vote${idea.voted ? ' on' : ''}`}
        data-vote={idea.id}
        title={idea.voteTitle}
        aria-pressed={idea.voted}
      >
        <span className="vI">👍</span>
        <b>{idea.votes}</b>
      </button>
      <div className="iMain">
        <div className="iTop">
          <span className="iType">{idea.typeLabel}</span>
          {!compact && <span className={`badge st-${idea.status}`}>{idea.statusLabel}</span>}
        </div>
        <h3>{idea.title}</h3>
        {body && !compact && <p className="iBody">{body.length > 160 ? `${body.slice(0, 160)}…` : body}</p>}
        <div className="iMeta">
          {idea.date}
          {idea.author && ` · ${idea.author}`}
          {idea.hasReply && ' · 💌'}
        </div>
      </div>
    </article>
  );
}

export function FeedbackIdeaList({ onReady }: { onReady: () => void }) {
  const [list, setList] = useState<ListUpdate>(LOADING);

  useEffect(() => {
    const onListUpdate = (event: Event) => setList((event as CustomEvent<ListUpdate>).detail);
    window.addEventListener('feedback-ideas-list-update', onListUpdate);
    onReady();
    return () => window.removeEventListener('feedback-ideas-list-update', onListUpdate);
  }, [onReady]);

  if (!list.items.length) return <p className="empty">{list.emptyMessage}</p>;
  return list.items.map((idea) => <IdeaCardView key={idea.id} idea={idea} />);
}
