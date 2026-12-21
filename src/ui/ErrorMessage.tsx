import { Component, type ReactNode } from 'react';
import { useLang, type Lang } from './useLang';

const TEXTS: Record<Lang, { message: string; reload: string }> = {
  en: { message: 'Something went wrong. Please load the page again.', reload: '🔄 Reload' },
  vi: { message: 'Có lỗi xảy ra. Bạn tải lại trang nhé.', reload: '🔄 Tải lại' },
  de: { message: 'Etwas ist schiefgelaufen. Bitte lade die Seite neu.', reload: '🔄 Neu laden' },
  fr: { message: 'Un problème est survenu. Recharge la page.', reload: '🔄 Recharger' },
};

export function ErrorMessage() {
  const { message, reload } = TEXTS[useLang()];
  return (
    <div className="modal" role="alert">
      <div className="modalBox">
        <p className="msg err">{message}</p>
        <button type="button" className="big" onClick={() => location.reload()}>
          {reload}
        </button>
      </div>
    </div>
  );
}

// Shows the message instead of an empty page when a component fails. React logs the error to the console.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <ErrorMessage /> : this.props.children;
  }
}
