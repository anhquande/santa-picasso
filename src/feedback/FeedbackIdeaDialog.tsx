import { useState } from 'react';
import { Dialog } from '../ui/Dialog';
import { useLang } from '../ui/useLang';
import { VoteButton } from './IdeaCard';
import {
  FLOW,
  formatDate,
  ICON,
  STATUSES,
  statusLabel,
  typeLabel,
  votesOf,
  type Idea,
  type IdeaPatch,
  type IdeasNet,
  type Status,
} from './ideas';
import { useT } from './texts';

async function copyLink(id: string) {
  const link = `${location.origin}${location.pathname}?id=${encodeURIComponent(id)}`;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    // No clipboard access on plain http (offline mode)
    const textArea = document.createElement('textarea');
    textArea.value = link;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    textArea.remove();
  }
}

type Props = { idea: Idea; net: IdeasNet | null; moderator: boolean; onClose: () => void };

export function FeedbackIdeaDialog({ idea, net, moderator, onClose }: Props) {
  const t = useT();
  const lang = useLang();
  const [copied, setCopied] = useState(false);
  const votes = votesOf(idea);
  const step = FLOW.findIndex((status) => status === idea.status);
  const changes = Object.values(idea.hist || {}).sort((a, b) => a.at - b.at);

  return (
    <Dialog onClose={onClose}>
      <div className="modalBox">
        <button type="button" className="xBtn" aria-label={t('close')} onClick={onClose}>
          ✖
        </button>
        <div className="dTop">
          <span className="iType">{typeLabel(t, idea.type)}</span>
          <span className={`badge st-${idea.status}`}>{statusLabel(t, idea.status)}</span>
        </div>
        <div className="dHead">
          <VoteButton idea={idea} />
          <div>
            <h2>{idea.title}</h2>
            <div className="iMeta">
              {formatDate(idea.t, lang)} · {t('by', { name: idea.name || t('anon') })} ·{' '}
              {votes === 1 ? t('votes1') : t('votes', { n: votes })}
            </div>
          </div>
        </div>
        {idea.body && <div className="dBody">{idea.body}</div>}
        <h3>{t('progress')}</h3>
        {idea.status === 'rejected' ? (
          <p className="rejNote">🚫 {t('rejected')}</p>
        ) : (
          <>
            <ol className="steps">
              {FLOW.map((status, index) => (
                <li key={status} className={index < step ? 'past' : index === step ? 'now' : ''}>
                  <span className="sI">{ICON[status]}</span>
                  <span className="sL">{t(`s_${status}`)}</span>
                </li>
              ))}
            </ol>
            <p className="stDesc">{t(`d_${idea.status}`)}</p>
          </>
        )}
        {idea.reply && (
          <div className="reply">
            <b>{t('reply')}</b>
            <p>{idea.reply}</p>
          </div>
        )}
        {changes.length > 0 && (
          <details className="hist">
            <summary>{t('hist')}</summary>
            <ul>
              {[{ s: 'submitted' as Status, at: idea.t }, ...changes].map(({ s, at }, index) => (
                <li key={index}>
                  {formatDate(at, lang)} · {statusLabel(t, s)}
                </li>
              ))}
            </ul>
          </details>
        )}
        {moderator && net && <ModeratorBox idea={idea} net={net} onDeleted={onClose} />}
        <div className="btnRow">
          <button
            type="button"
            className="big ghost"
            onClick={() => void copyLink(idea.id).then(() => setCopied(true))}
          >
            {t(copied ? 'copied' : 'share')}
          </button>
          <button type="button" className="big" onClick={onClose}>
            {t('close')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

function ModeratorBox({ idea, net, onDeleted }: { idea: Idea; net: IdeasNet; onDeleted: () => void }) {
  const t = useT();
  const [status, setStatus] = useState(idea.status);
  const [reply, setReply] = useState(idea.reply || '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>, onDone: () => void) => {
    setError('');
    setSaved(false);
    try {
      await action();
      onDone();
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  const save = () => {
    const patch: IdeaPatch = { reply: reply.trim() };
    if (status !== idea.status) patch.status = status;
    void run(
      () => net.updateIdea(idea.id, patch),
      () => setSaved(true),
    );
  };
  const remove = () => {
    if (confirm(t('modDelQ'))) void run(() => net.removeIdea(idea.id), onDeleted);
  };

  return (
    <div className="modBox">
      <label className="lbl" htmlFor="mStatus">
        {t('modStatus')}
      </label>
      <select id="mStatus" value={status} onChange={(event) => setStatus(event.target.value as Status)}>
        {STATUSES.map((choice) => (
          <option key={choice} value={choice}>
            {statusLabel(t, choice)}
          </option>
        ))}
      </select>
      <label className="lbl" htmlFor="mReply">
        {t('modReply')}
      </label>
      <textarea
        id="mReply"
        maxLength={1000}
        rows={3}
        value={reply}
        onChange={(event) => setReply(event.target.value)}
      />
      <p className={`msg${error ? ' err' : saved ? ' ok' : ''}`}>{error || (saved && t('modSaved'))}</p>
      <div className="btnRow">
        <button type="button" className="big" onClick={save}>
          {t('modSave')}
        </button>
        <button type="button" className="big danger" onClick={remove}>
          {t('modDel')}
        </button>
      </div>
    </div>
  );
}
