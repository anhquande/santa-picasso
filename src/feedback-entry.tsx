import { createRoot } from 'react-dom/client';
import { FeedbackTabs } from './feedback/FeedbackTabs';

const rootElement = document.getElementById('feedback-tabs-root');
if (!rootElement) throw new Error('Missing React mount point for feedback tabs');

const tabsReady = new Promise<void>((resolve) => {
  createRoot(rootElement).render(<FeedbackTabs onReady={resolve} />);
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
  await tabsReady;
  for (const file of ['config', 'net', 'feedback']) await loadClassicScript(file);
})();
