// Live room data for components: one database listener per path, shared by all readers, closed with the last one.
import { useCallback, useSyncExternalStore } from 'react';
import { net } from '../game/session/connection';

type Entry = { value: unknown; readers: Set<() => void>; stop: () => void };
const entries = new Map<string, Entry>();

function read(room: string, path: string, onChange: () => void) {
  const key = `${room}/${path}`;
  let entry = entries.get(key);
  if (!entry) {
    const created: Entry = { value: undefined, readers: new Set(), stop: () => {} };
    entries.set(key, created);
    created.stop = net.on(room, path, (value: unknown) => {
      created.value = value;
      created.readers.forEach((reader) => reader());
    });
    entry = created;
  }
  entry.readers.add(onChange);
  return () => {
    entry.readers.delete(onChange);
    if (entry.readers.size) return;
    entries.delete(key);
    entry.stop();
  };
}

// undefined until the value has arrived (or without a path), null when there is none
export function useRoom<T>(room: string, path: string | null) {
  const subscribe = useCallback(
    (onChange: () => void) => (path === null ? () => {} : read(room, path, onChange)),
    [room, path],
  );
  return useSyncExternalStore(subscribe, () => entries.get(`${room}/${path}`)?.value as T | null | undefined);
}
