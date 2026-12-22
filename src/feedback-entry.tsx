import { createRoot } from 'react-dom/client';
import { FeedbackPage } from './feedback/FeedbackPage';
import { ErrorBoundary } from './ui/ErrorMessage';
import { startWithBrowserLang } from './ui/useLang';

startWithBrowserLang();
createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <FeedbackPage />
  </ErrorBoundary>,
);
