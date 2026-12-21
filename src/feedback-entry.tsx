import { createRoot } from 'react-dom/client';
import files from 'virtual:classic-files';
import { FeedbackPage } from './feedback/FeedbackPage';
import { ErrorBoundary, ErrorMessage } from './ui/ErrorMessage';

async function loadClassicScript(file: string) {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `js/${files[file]}`; // relative: GitHub Pages serves the game under /santa-picasso/
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Unable to load ${script.src}`));
    document.body.appendChild(script);
  });
}

void (async () => {
  const root = createRoot(document.getElementById('root')!);
  try {
    // The connection (window.Net) and its settings are still classic scripts, shared with the game.
    for (const file of ['config', 'net']) await loadClassicScript(file);
  } catch (error) {
    console.error(error);
    root.render(<ErrorMessage />);
    return;
  }
  root.render(
    <ErrorBoundary>
      <FeedbackPage />
    </ErrorBoundary>,
  );
})();
