// Dialogs and messages that are opened by a function call and lie on top of the page.
import { useSyncExternalStore, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ErrorBoundary } from './ErrorMessage';

type Layer = { id: number; name: string; content: ReactNode; cancel: () => void };

let layers: Layer[] = [];
let lastId = 0;
const readers = new Set<() => void>();

// Drawn at once: old code may look at the page right after the call (specs/019-react-migration/research.md 1).
function change(next: Layer[]) {
  layers = next;
  flushSync(() => readers.forEach((reader) => reader()));
}

// Opens a layer; one with the same name is replaced. The promise gives the value passed to close(), or null when
// the layer was closed from outside.
export function openLayer<T = true>(name: string, content: (close: (value: T | null) => void) => ReactNode) {
  closeLayer(name);
  return new Promise<T | null>((resolve) => {
    const id = ++lastId;
    const close = (value: T | null) => {
      if (!layers.some((layer) => layer.id === id)) return;
      change(layers.filter((layer) => layer.id !== id));
      resolve(value);
    };
    change([...layers, { id, name, content: content(close), cancel: () => close(null) }]);
  });
}

export const closeLayer = (name: string) => layers.find((layer) => layer.name === name)?.cancel();
export const closeAllLayers = () => layers.forEach((layer) => layer.cancel());

function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}

export function Layers() {
  return useSyncExternalStore(subscribe, () => layers).map(({ id, content }) => (
    <ErrorBoundary key={id}>{content}</ErrorBoundary>
  ));
}
