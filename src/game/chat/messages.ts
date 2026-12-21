import { useEffect, useMemo, useRef } from 'react';

export type ChatMessage = {
  key: string;
  at?: number;
  who?: string;
  text?: string;
  img?: string;
  voice?: string; // data URL
  dur?: number; // seconds
};
type Stored = Record<string, Omit<ChatMessage, 'key'>>;

// Messages of the database, oldest first; undefined while they are loading
export function useMessages(stored: Stored | null | undefined) {
  return useMemo(
    () =>
      stored === undefined
        ? undefined
        : Object.entries(stored || {})
            .map(([key, message]): ChatMessage => ({ ...message, key }))
            .sort((a, b) => (a.at || 0) - (b.at || 0)),
    [stored],
  );
}

// Calls onNew with the messages that arrive while the chat is on screen, not with those that were there before.
export function useNewMessages(messages: ChatMessage[] | undefined, onNew: (fresh: ChatMessage[]) => void) {
  const seen = useRef<Set<string> | null>(null);
  const call = useRef(onNew);
  useEffect(() => {
    call.current = onNew;
  });
  useEffect(() => {
    if (!messages) {
      seen.current = null;
      return;
    }
    const known = seen.current;
    seen.current = new Set(messages.map(({ key }) => key));
    const fresh = known ? messages.filter(({ key }) => !known.has(key)) : [];
    if (fresh.length) call.current(fresh);
  }, [messages]);
}

// Key of a new entry in the database: sorts by time
export const newKey = (at: number) => at.toString(36) + Math.random().toString(36).slice(2, 6);
