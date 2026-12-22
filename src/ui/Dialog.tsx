import { useEffect, useRef, type ReactNode } from 'react';

type Props = {
  id?: string;
  onClose: () => void;
  easyClose?: boolean; // Escape and a click next to the dialog close it
  labelledBy?: string;
  alert?: boolean;
  children: ReactNode;
};

// Dark backdrop with a dialog on it.
export function Dialog({ id, onClose, easyClose = true, labelledBy, alert = false, children }: Props) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!easyClose) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [easyClose]);

  return (
    <div
      id={id}
      className="modal"
      role={alert ? 'alertdialog' : 'dialog'}
      aria-modal="true"
      aria-labelledby={labelledBy}
      onClick={(event) => {
        if (easyClose && event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}
