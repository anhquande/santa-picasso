// Community ideas and roadmap (feedback.html, specs/012-community-feedback). Independent of the game: no room needed.
import { useEffect, useState } from 'react';
import { isAdmin, logOut } from '../ui/admin';
import { BackButton } from '../ui/BackButton';
import { useLang } from '../ui/useLang';
import { FeedbackFilters } from './FeedbackFilters';
import { FeedbackForm } from './FeedbackForm';
import { FeedbackHeaderControls } from './FeedbackHeaderControls';
import { FeedbackIdeaDialog } from './FeedbackIdeaDialog';
import { FeedbackModeratorDialog } from './FeedbackModeratorDialog';
import { FeedbackRoadmap } from './FeedbackRoadmap';
import { FeedbackTabs, isTab, type Tab } from './FeedbackTabs';
import { IdeaActions } from './IdeaActions';
import { IdeaCard } from './IdeaCard';
import { filterIdeas, formatDate, hasVoted, newestDone, NO_FILTERS, VOTER } from './ideas';
import { useT } from './texts';
import { useIdeas } from './useIdeas';

export function FeedbackPage() {
  const t = useT();
  const lang = useLang();
  const { net, ideas, loadError } = useIdeas();
  const [tab, setTab] = useState<Tab>(() => {
    const wanted = new URLSearchParams(location.search).get('tab');
    return isTab(wanted) ? wanted : 'list';
  });
  const [openId, setOpenId] = useState(() => new URLSearchParams(location.search).get('id') || '');
  const [filters, setFilters] = useState(NO_FILTERS);
  const [moderator, setModerator] = useState(isAdmin);
  const [loginOpen, setLoginOpen] = useState(false);
  const [voteFailed, setVoteFailed] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = 'Santa Picasso · ' + t('title').replace(/^\S+\s/, ''); // without the emoji
  }, [lang]);

  // The address always shows the tab and the open idea, so it can be shared.
  useEffect(() => {
    const url = new URL(location.href);
    if (tab === 'list') url.searchParams.delete('tab');
    else url.searchParams.set('tab', tab);
    if (openId) url.searchParams.set('id', openId);
    else url.searchParams.delete('id');
    if (url.href !== location.href) history.replaceState(null, '', url);
  }, [tab, openId]);

  const openIdea = ideas?.find((idea) => idea.id === openId);
  useEffect(() => {
    if (ideas && !openIdea) setOpenId(''); // deleted, or a wrong link
  }, [ideas, openIdea]);

  const actions = {
    open: setOpenId,
    // The database reports the change back at once, before the server has confirmed it.
    vote: (idea: Parameters<typeof hasVoted>[0]) => {
      setVoteFailed(false);
      net?.voteIdea(idea.id, VOTER, !hasVoted(idea)).catch(() => setVoteFailed(true));
    },
  };
  const onSent = (id: string) => {
    setFilters(NO_FILTERS);
    // Leaves time to read the thank-you message
    setTimeout(() => {
      setTab('list');
      setOpenId(id);
    }, 900);
  };

  const shown = ideas ? filterIdeas(ideas, filters) : [];
  const shipped = ideas ? newestDone(ideas) : [];
  const pane = (name: Tab) => `pane${tab === name ? '' : ' hidden'}`;

  return (
    <IdeaActions value={actions}>
      <div className="snow" aria-hidden="true" />
      <BackButton label={t('backGame')} onBack={() => location.assign('./')} />
      <header className="top">
        <FeedbackHeaderControls moderator={moderator} onLogin={() => setLoginOpen(true)} />
      </header>
      <main className="wrap">
        <h1>{t('title')}</h1>
        <p className="sub">{t('sub')}</p>
        {moderator && (
          <div id="modBar" className="modBar">
            <span>{t('modOn')}</span>
            <button
              id="modOut"
              type="button"
              className="linkBtn"
              onClick={() => {
                logOut();
                setModerator(false);
              }}
            >
              {t('modOff')}
            </button>
          </div>
        )}

        {shipped.length > 0 && (
          <section id="shipped" className="shipped">
            <div id="shipList" className="shipList">
              <h2>{t('shipped')}</h2>
              {shipped.map((idea) => (
                <button key={idea.id} type="button" className="ship" onClick={() => setOpenId(idea.id)}>
                  <span>✅</span>
                  <b>{idea.title}</b>
                  <small>{formatDate(idea.sAt || idea.t, lang)}</small>
                </button>
              ))}
            </div>
          </section>
        )}

        <FeedbackTabs active={tab} onSelect={setTab} />

        <section id="tabList" className={pane('list')}>
          <FeedbackFilters filters={filters} onChange={setFilters} />
          <p id="count" className="count">
            {ideas && (shown.length === 1 ? t('count1') : t('count', { n: shown.length }))}
          </p>
          <div className="list">
            {shown.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} />
            ))}
            {!shown.length && <p className="empty">{t(!ideas ? 'loading' : ideas.length ? 'noMatch' : 'empty')}</p>}
          </div>
        </section>

        <section id="tabMap" className={pane('map')}>
          {ideas && <FeedbackRoadmap ideas={ideas} />}
        </section>

        <section id="tabNew" className={pane('new')}>
          <FeedbackForm active={tab === 'new'} ideas={ideas || []} net={net} moderator={moderator} onSent={onSent} />
        </section>
        <p id="netErr" className="msg err">
          {loadError ? t('loadErr', { e: loadError }) : voteFailed && t('fErr')}
        </p>
      </main>

      {openIdea && (
        <FeedbackIdeaDialog
          key={openIdea.id}
          idea={openIdea}
          net={net}
          moderator={moderator}
          onClose={() => setOpenId('')}
        />
      )}
      {loginOpen && (
        <FeedbackModeratorDialog
          onLogin={() => {
            setModerator(true);
            setLoginOpen(false);
          }}
          onClose={() => setLoginOpen(false)}
        />
      )}
    </IdeaActions>
  );
}
