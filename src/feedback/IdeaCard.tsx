import { useLang } from '../ui/useLang';
import { useIdeaActions } from './IdeaActions';
import { formatDate, hasVoted, statusLabel, typeLabel, votesOf, type Idea } from './ideas';
import { useT } from './texts';

export function VoteButton({ idea }: { idea: Idea }) {
  const t = useT();
  const { vote } = useIdeaActions();
  const voted = hasVoted(idea);
  return (
    <button
      type="button"
      className={`vote${voted ? ' on' : ''}`}
      title={t(voted ? 'voted' : 'vote')}
      aria-pressed={voted}
      onClick={(event) => {
        event.stopPropagation(); // the card around the button would open the idea
        vote(idea);
      }}
    >
      <span className="vI">👍</span>
      <b>{votesOf(idea)}</b>
    </button>
  );
}

export function IdeaCard({ idea, compact = false }: { idea: Idea; compact?: boolean }) {
  const t = useT();
  const lang = useLang();
  const { open } = useIdeaActions();
  const body = (idea.body || '').trim();
  return (
    <article
      className={`item ty-${idea.type}${compact ? ' compact' : ''}`}
      tabIndex={0}
      onClick={() => open(idea.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target === event.currentTarget) open(idea.id);
      }}
    >
      <VoteButton idea={idea} />
      <div className="iMain">
        <div className="iTop">
          <span className="iType">{typeLabel(t, idea.type)}</span>
          {!compact && <span className={`badge st-${idea.status}`}>{statusLabel(t, idea.status)}</span>}
        </div>
        <h3>{idea.title}</h3>
        {body && !compact && <p className="iBody">{body.length > 160 ? `${body.slice(0, 160)}…` : body}</p>}
        <div className="iMeta">
          {formatDate(idea.t, lang)}
          {idea.name && ` · ${t('by', { name: idea.name })}`}
          {idea.reply && ' · 💌'}
        </div>
      </div>
    </article>
  );
}
