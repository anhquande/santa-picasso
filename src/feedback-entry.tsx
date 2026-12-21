import { createRoot } from 'react-dom/client';
import { FeedbackTabs } from './feedback/FeedbackTabs';
import { FeedbackHeaderControls } from './feedback/FeedbackHeaderControls';
import { FeedbackIdeaList } from './feedback/FeedbackIdeaList';
import { FeedbackViewsApp } from './feedback/FeedbackViewsApp';
import { FeedbackFilters } from './feedback/FeedbackFilters';
import { FeedbackTypePicker } from './feedback/FeedbackTypePicker';

const tabsRoot = document.getElementById('feedback-tabs-root');
const headerRoot = document.getElementById('feedback-header-controls-root');
const listRoot = document.getElementById('feedback-list-root');
const viewsRoot = document.getElementById('feedback-views-root');
const filtersRoot = document.getElementById('feedback-filters-root');
const typePickerRoot = document.getElementById('typePick');
const moderatorRoot = document.getElementById('feedback-moderator-portal');
if (!tabsRoot || !headerRoot || !listRoot || !viewsRoot || !filtersRoot || !typePickerRoot || !moderatorRoot) {
  throw new Error('Missing React mount point for feedback controls');
}

const controlsReady = new Promise<void>((resolve) => {
  let readyCount = 0;
  const markReady = () => {
    readyCount += 1;
    if (readyCount === 6) resolve();
  };
  createRoot(tabsRoot).render(<FeedbackTabs onReady={markReady} />);
  createRoot(headerRoot).render(<FeedbackHeaderControls onReady={markReady} />);
  createRoot(listRoot).render(<FeedbackIdeaList onReady={markReady} />);
  createRoot(viewsRoot).render(<FeedbackViewsApp onReady={markReady} />);
  createRoot(filtersRoot).render(<FeedbackFilters onReady={markReady} />);
  createRoot(typePickerRoot).render(<FeedbackTypePicker onReady={markReady} />);
});

async function loadClassicScript(file: string) {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `/js/${file}.js`;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Unable to load ${script.src}`));
    document.body.appendChild(script);
  });
}

void (async () => {
  await controlsReady;
  for (const file of ['config', 'net', 'feedback']) await loadClassicScript(file);
})();
