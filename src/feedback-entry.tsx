import { createRoot } from 'react-dom/client';
import { FeedbackTabs } from './feedback/FeedbackTabs';
import { FeedbackHeaderControls } from './feedback/FeedbackHeaderControls';

const tabsRoot = document.getElementById('feedback-tabs-root');
const headerRoot = document.getElementById('feedback-header-controls-root');
if (!tabsRoot || !headerRoot) throw new Error('Missing React mount point for feedback controls');

const controlsReady = new Promise<void>((resolve) => {
  let readyCount = 0;
  const markReady = () => {
    readyCount += 1;
    if (readyCount === 2) resolve();
  };
  createRoot(tabsRoot).render(<FeedbackTabs onReady={markReady} />);
  createRoot(headerRoot).render(<FeedbackHeaderControls onReady={markReady} />);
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
