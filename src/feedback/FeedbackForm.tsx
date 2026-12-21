import { useEffect, useRef, useState } from 'react';
import { getLang } from '../ui/useLang';
import { IdeaCard } from './IdeaCard';
import {
  ICON,
  isType,
  similarIdeas,
  STATUSES,
  statusLabel,
  TYPES,
  VOTER,
  type Idea,
  type IdeasNet,
  type IdeaType,
  type NewIdea,
  type Status,
} from './ideas';
import { useT, type TextKey } from './texts';

const SEND_GAP = 30_000; // ms between two ideas of one browser

type Props = {
  active: boolean; // the tab is shown; the form keeps its text while it is hidden
  ideas: Idea[];
  net: IdeasNet | null;
  moderator: boolean;
  onSent: (id: string) => void;
};

export function FeedbackForm({ active, ideas, net, moderator, onSent }: Props) {
  const t = useT();
  const [type, setType] = useState<IdeaType | ''>(() => {
    const wanted = new URLSearchParams(location.search).get('type');
    return isType(wanted) ? wanted : '';
  });
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [name, setName] = useState(() => localStorage.getItem('santa-name') || '');
  const [status, setStatus] = useState<Status>('submitted');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<TextKey | ''>('');
  const typesRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const similar = similarIdeas(ideas, title);

  useEffect(() => {
    if (active && !type) typesRef.current?.querySelector('button')?.focus();
  }, [active]); // only when the tab opens, not when the type is reset after sending

  const send = async () => {
    const cleanTitle = title.trim().replace(/\s+/g, ' ');
    if (!type) return setMessage('fNeedType');
    if (cleanTitle.length < 3) {
      setMessage('fNeedTitle');
      titleRef.current?.focus();
      return;
    }
    const lastSent = Number(localStorage.getItem('santa-idea-at')) || 0;
    if (!moderator && Date.now() - lastSent < SEND_GAP) return setMessage('fWait');
    if (!net) return setMessage('fErr');
    setSending(true);
    try {
      const idea: NewIdea = { type, title: cleanTitle, by: VOTER, lang: getLang(), status: 'submitted' };
      if (body.trim()) idea.body = body.trim();
      if (name.trim()) idea.name = name.trim();
      const id = await net.addIdea(idea);
      if (moderator && status !== 'submitted') await net.updateIdea(id, { status });
      localStorage.setItem('santa-idea-at', String(Date.now()));
      setType('');
      setTitle('');
      setBody('');
      setMessage('fSent');
      onSent(id);
    } catch (error) {
      setMessage('fErr');
      console.warn(error);
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      id="form"
      className="form"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <p className="lbl">{t('fType')}</p>
      <div ref={typesRef} id="typePick" className="typePick">
        {TYPES.map((choice) => (
          <button
            key={choice}
            type="button"
            className={`tp tp-${choice}${type === choice ? ' on' : ''}`}
            aria-pressed={type === choice}
            onClick={() => {
              setType(choice);
              setMessage('');
              titleRef.current?.focus();
            }}
          >
            <span className="tpI">{ICON[choice]}</span>
            <b>{t(`t_${choice}`)}</b>
            <small>{t(`h_${choice}`)}</small>
          </button>
        ))}
      </div>
      <label className="lbl" htmlFor="fTitle">
        {t('fTitle')}
      </label>
      <input
        ref={titleRef}
        id="fTitle"
        maxLength={120}
        placeholder={t('fTitlePh')}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      {similar.length > 0 && (
        <div className="similar">
          <p>{t('similar')}</p>
          {similar.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} compact />
          ))}
        </div>
      )}
      <label className="lbl" htmlFor="fBody">
        {t('fBody')}
      </label>
      <textarea
        id="fBody"
        maxLength={3000}
        rows={6}
        placeholder={t(type === 'bug' ? 'fBodyPhBug' : 'fBodyPh')}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <label className="lbl" htmlFor="fName">
        {t('fName')}
      </label>
      <input
        id="fName"
        maxLength={40}
        placeholder={t('fNamePh')}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {moderator && (
        <div>
          <label className="lbl" htmlFor="fStatus">
            {t('modStatus')}
          </label>
          <select id="fStatus" value={status} onChange={(event) => setStatus(event.target.value as Status)}>
            {STATUSES.map((choice) => (
              <option key={choice} value={choice}>
                {statusLabel(t, choice)}
              </option>
            ))}
          </select>
        </div>
      )}
      <p className={`msg${message && (message === 'fSent' ? ' ok' : ' err')}`}>{message && t(message)}</p>
      <button type="submit" className="big" disabled={sending}>
        {t('fSend')}
      </button>
    </form>
  );
}
