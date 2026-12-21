import { useEffect, useRef, useState } from 'react';

type Step = { status: string; icon: string; label: string; className: string };
type HistoryEntry = { date: string; label: string };
type ModeratorControls = {
  statusLabel: string;
  replyLabel: string;
  saveLabel: string;
  deleteLabel: string;
  confirmDelete: string;
  statuses: { value: string; label: string }[];
};
type Detail = {
  id: string;
  typeLabel: string;
  type: string;
  status: string;
  statusLabel: string;
  title: string;
  date: string;
  author: string;
  voteCount: string;
  votes: number;
  voted: boolean;
  voteTitle: string;
  body: string;
  rejected: boolean;
  rejectedMessage: string;
  progressLabel: string;
  steps: Step[];
  statusDescription: string;
  reply: string;
  replyTitle: string;
  history: HistoryEntry[];
  historyTitle: string;
  shareLabel: string;
  copiedLabel: string;
  closeLabel: string;
  moderator?: ModeratorControls;
};

export function FeedbackIdeaDialog() {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [status, setStatus] = useState('submitted');
  const [reply, setReply] = useState('');
  const [message, setMessage] = useState<{ text: string; ok: boolean }>({ text: '', ok: false });
  const [copied, setCopied] = useState(false);
  const currentId = useRef('');

  useEffect(() => {
    const onOpen = (event: Event) => {
      const next = (event as CustomEvent<Detail>).detail;
      if (currentId.current !== next.id) {
        currentId.current = next.id;
        setStatus(next.status);
        setReply(next.reply);
        setMessage({ text: '', ok: false });
        setCopied(false);
      }
      setDetail(next);
    };
    const onClose = () => {
      currentId.current = '';
      setDetail(null);
    };
    const onSaveResult = (event: Event) => {
      const result = (event as CustomEvent<{ ok: boolean; message: string }>).detail;
      setMessage({ text: result.message, ok: result.ok });
    };

    window.addEventListener('feedback-detail-open', onOpen);
    window.addEventListener('feedback-detail-close', onClose);
    window.addEventListener('feedback-detail-save-result', onSaveResult);
    return () => {
      window.removeEventListener('feedback-detail-open', onOpen);
      window.removeEventListener('feedback-detail-close', onClose);
      window.removeEventListener('feedback-detail-save-result', onSaveResult);
    };
  }, []);

  if (!detail) return null;

  const close = () => window.dispatchEvent(new CustomEvent('feedback-detail-close-request'));
  const share = async () => {
    const link = `${location.origin}${location.pathname}?id=${encodeURIComponent(detail.id)}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = link;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      textArea.remove();
    }
    setCopied(true);
  };

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="modalBox">
        <button className="xBtn" aria-label={detail.closeLabel} onClick={close}>
          ✖
        </button>
        <div className="dTop">
          <span className="iType">{detail.typeLabel}</span>
          <span className={`badge st-${detail.status}`}>{detail.statusLabel}</span>
        </div>
        <div className="dHead">
          <button
            className={`vote${detail.voted ? ' on' : ''}`}
            data-vote={detail.id}
            title={detail.voteTitle}
            aria-pressed={detail.voted}
          >
            <span className="vI">👍</span>
            <b>{detail.votes}</b>
          </button>
          <div>
            <h2>{detail.title}</h2>
            <div className="iMeta">
              {detail.date} · {detail.author} · {detail.voteCount}
            </div>
          </div>
        </div>
        {detail.body && <div className="dBody">{detail.body}</div>}
        <h3>{detail.progressLabel}</h3>
        {detail.rejected ? (
          <p className="rejNote">🚫 {detail.rejectedMessage}</p>
        ) : (
          <>
            <ol className="steps">
              {detail.steps.map((step) => (
                <li key={step.status} className={step.className}>
                  <span className="sI">{step.icon}</span>
                  <span className="sL">{step.label}</span>
                </li>
              ))}
            </ol>
            <p className="stDesc">{detail.statusDescription}</p>
          </>
        )}
        {detail.reply && (
          <div className="reply">
            <b>{detail.replyTitle}</b>
            <p>{detail.reply}</p>
          </div>
        )}
        {detail.history.length > 0 && (
          <details className="hist">
            <summary>{detail.historyTitle}</summary>
            <ul>
              {detail.history.map((entry, index) => (
                <li key={`${entry.date}-${index}`}>
                  {entry.date} · {entry.label}
                </li>
              ))}
            </ul>
          </details>
        )}
        {detail.moderator && (
          <div className="modBox">
            <label className="lbl" htmlFor="mStatus">
              {detail.moderator.statusLabel}
            </label>
            <select id="mStatus" value={status} onChange={(event) => setStatus(event.target.value)}>
              {detail.moderator.statuses.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <label className="lbl" htmlFor="mReply">
              {detail.moderator.replyLabel}
            </label>
            <textarea
              id="mReply"
              maxLength={1000}
              rows={3}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
            />
            <p className={`msg${message.text ? (message.ok ? ' ok' : ' err') : ''}`}>{message.text}</p>
            <div className="btnRow">
              <button
                className="big"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('feedback-detail-moderator-save', { detail: { id: detail.id, status, reply } }),
                  )
                }
              >
                {detail.moderator.saveLabel}
              </button>
              <button
                className="big danger"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('feedback-detail-moderator-delete', { detail: { id: detail.id } }),
                  )
                }
              >
                {detail.moderator.deleteLabel}
              </button>
            </div>
          </div>
        )}
        <div className="btnRow">
          <button className="big ghost" onClick={() => void share()}>
            {copied ? detail.copiedLabel : detail.shareLabel}
          </button>
          <button className="big" onClick={close}>
            {detail.closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
