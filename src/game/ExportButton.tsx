import { useState } from 'react';

type Props = {
  cacheKey: string; // the same file is made only once
  label: string;
  make: () => Promise<{ blob: Blob; name: string }>;
  onError: (error: Error) => void;
  className?: string;
};

// Makes a PDF or ZIP and saves it. iPads and phones need a second tap: Safari opens the share sheet only right
// after a tap, not after the waiting time.
export function ExportButton({ cacheKey, label, make, onError, className = '' }: Props) {
  const [busy, setBusy] = useState(false);
  const ready = isMobile() && built.has(cacheKey);

  const save = async () => {
    let file = built.get(cacheKey);
    if (!file) {
      setBusy(true);
      try {
        file = await make();
        built.set(cacheKey, file);
        if (isMobile()) return;
      } catch (error) {
        return onError(error as Error);
      } finally {
        setBusy(false);
      }
    }
    saveBlob(file.blob, file.name);
  };

  return (
    <button
      type="button"
      className={`${className}${ready ? ' ready' : ''}`}
      disabled={busy}
      onClick={() => void save()}
    >
      {busy ? '⏳ ' : ready ? '✅ ' : ''}
      {label}
    </button>
  );
}
