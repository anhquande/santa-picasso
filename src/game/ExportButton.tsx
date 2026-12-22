import { useState } from 'react';
import { saveFile, type SavedFile } from './album/files';
import { isMobile } from './browser';

const made = new Map<string, SavedFile>(); // by cacheKey: the same file is made only once
export function forgetFiles(prefix: string) {
  for (const key of made.keys()) if (key.startsWith(prefix)) made.delete(key);
}

type Props = {
  cacheKey: string; // everything the file depends on, also the language
  label: string;
  readyLabel?: string;
  make: () => Promise<SavedFile>;
  onError: (error: Error) => void;
  className?: string;
};

// Makes a file (PDF, ZIP, poster) and saves it. iPads and phones need a second tap: Safari opens the share sheet
// only right after a tap, not after the waiting time.
export function ExportButton({ cacheKey, label, readyLabel = `✅ ${label}`, make, onError, className = '' }: Props) {
  const [busy, setBusy] = useState(false);
  const ready = isMobile() && made.has(cacheKey);

  const save = async () => {
    let file = made.get(cacheKey);
    if (!file) {
      setBusy(true);
      try {
        file = await make();
        made.set(cacheKey, file);
        if (isMobile()) return;
      } catch (error) {
        return onError(error as Error);
      } finally {
        setBusy(false);
      }
    }
    void saveFile(file);
  };

  return (
    <button
      type="button"
      className={`${className}${ready ? ' ready' : ''}`}
      disabled={busy}
      onClick={() => void save()}
    >
      {busy ? `⏳ ${label}` : ready ? readyLabel : label}
    </button>
  );
}
