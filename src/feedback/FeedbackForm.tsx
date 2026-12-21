import { useEffect, useRef, useState } from 'react';
import { IdeaCardView, type IdeaCard } from './FeedbackIdeaList';

type Choice = { value: string; label: string; icon?: string; hint?: string };
type FormLabels = {
  type: string;
  title: string;
  titlePlaceholder: string;
  body: string;
  bodyPlaceholder: string;
  bodyBugPlaceholder: string;
  name: string;
  namePlaceholder: string;
  send: string;
  moderatorStatus: string;
  similar: string;
};
type FormResult = { message: string; ok?: boolean; reset?: boolean; focusTitle?: boolean };

const DEFAULT_LABELS: FormLabels = {
  type: '1️⃣ What is it about?',
  title: '2️⃣ Title',
  titlePlaceholder: 'Write a short title',
  body: '3️⃣ Tell us more',
  bodyPlaceholder: 'Describe your idea',
  bodyBugPlaceholder: 'What happened?',
  name: '4️⃣ Your name (optional)',
  namePlaceholder: 'Your name',
  send: '📨 Send',
  moderatorStatus: 'Status',
  similar: 'Maybe someone already said it? Vote for it instead:',
};

export function FeedbackForm({ onReady }: { onReady: () => void }) {
  const [type, setType] = useState(new URLSearchParams(location.search).get('type') || '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [name, setName] = useState(() => localStorage.getItem('santa-name') || '');
  const [status, setStatus] = useState('submitted');
  const [moderator, setModerator] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean }>({ text: '', ok: false });
  const [labels, setLabels] = useState(DEFAULT_LABELS);
  const [types, setTypes] = useState<Choice[]>([]);
  const [statuses, setStatuses] = useState<Choice[]>([]);
  const [similar, setSimilar] = useState<IdeaCard[]>([]);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onLanguageChange = (event: Event) => {
      const detail = (event as CustomEvent<any>).detail;
      setTypes(detail.typeChoices);
      setStatuses(detail.filterLabels.statuses);
      setLabels({
        type: detail.formLabels.type,
        title: detail.formLabels.title,
        titlePlaceholder: detail.formLabels.titlePlaceholder,
        body: detail.formLabels.body,
        bodyPlaceholder: detail.formLabels.bodyPlaceholder,
        bodyBugPlaceholder: detail.formLabels.bodyBugPlaceholder,
        name: detail.formLabels.name,
        namePlaceholder: detail.formLabels.namePlaceholder,
        send: detail.formLabels.send,
        moderatorStatus: detail.formLabels.moderatorStatus,
        similar: detail.formLabels.similar,
      });
    };
    const onTypeChange = (event: Event) => setType((event as CustomEvent<string>).detail);
    const onModeratorChange = (event: Event) => setModerator((event as CustomEvent<boolean>).detail);
    const onSimilar = (event: Event) => setSimilar((event as CustomEvent<IdeaCard[]>).detail);
    const onResult = (event: Event) => {
      const result = (event as CustomEvent<FormResult>).detail;
      setSending(false);
      setMessage({ text: result.message, ok: !!result.ok });
      if (result.reset) {
        setTitle('');
        setBody('');
        setType('');
        setSimilar([]);
      }
      if (result.focusTitle) titleRef.current?.focus();
    };

    window.addEventListener('feedback-language-change', onLanguageChange);
    window.addEventListener('feedback-new-type-change', onTypeChange);
    window.addEventListener('feedback-moderator-change', onModeratorChange);
    window.addEventListener('feedback-form-similar-update', onSimilar);
    window.addEventListener('feedback-form-result', onResult);
    onReady();
    return () => {
      window.removeEventListener('feedback-language-change', onLanguageChange);
      window.removeEventListener('feedback-new-type-change', onTypeChange);
      window.removeEventListener('feedback-moderator-change', onModeratorChange);
      window.removeEventListener('feedback-form-similar-update', onSimilar);
      window.removeEventListener('feedback-form-result', onResult);
    };
  }, [onReady]);

  const chooseType = (value: string) => {
    setType(value);
    setMessage({ text: '', ok: false });
    window.dispatchEvent(new CustomEvent<string>('feedback-new-type-request', { detail: value }));
  };

  return (
    <form
      id="form"
      className="form"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        setSending(true);
        window.dispatchEvent(
          new CustomEvent('feedback-form-submit', {
            detail: { type, title, body, name, status },
          }),
        );
      }}
    >
      <p className="lbl">{labels.type}</p>
      <div id="typePick" className="typePick">
        {types.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className={`tp tp-${choice.value}${type === choice.value ? ' on' : ''}`}
            aria-pressed={type === choice.value}
            onClick={() => chooseType(choice.value)}
          >
            <span className="tpI">{choice.icon}</span>
            <b>{choice.label}</b>
            <small>{choice.hint}</small>
          </button>
        ))}
      </div>
      <label className="lbl" htmlFor="fTitle">
        {labels.title}
      </label>
      <input
        ref={titleRef}
        id="fTitle"
        maxLength={120}
        placeholder={labels.titlePlaceholder}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          window.dispatchEvent(new CustomEvent<string>('feedback-form-title-change', { detail: event.target.value }));
        }}
      />
      {similar.length > 0 && (
        <div className="similar">
          <p>{labels.similar}</p>
          {similar.map((idea) => (
            <IdeaCardView key={idea.id} idea={idea} compact />
          ))}
        </div>
      )}
      <label className="lbl" htmlFor="fBody">
        {labels.body}
      </label>
      <textarea
        id="fBody"
        maxLength={3000}
        rows={6}
        placeholder={type === 'bug' ? labels.bodyBugPlaceholder : labels.bodyPlaceholder}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <label className="lbl" htmlFor="fName">
        {labels.name}
      </label>
      <input
        id="fName"
        maxLength={40}
        placeholder={labels.namePlaceholder}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {moderator && (
        <div>
          <label className="lbl" htmlFor="fStatus">
            {labels.moderatorStatus}
          </label>
          <select id="fStatus" value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <p className={`msg${message.text ? (message.ok ? ' ok' : ' err') : ''}`}>{message.text}</p>
      <button type="submit" className="big" disabled={sending}>
        {labels.send}
      </button>
    </form>
  );
}
