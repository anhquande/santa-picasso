import { Net } from '../net';
import { useEffect, useState } from 'react';
import { toIdeas, type Idea, type IdeasNet } from './ideas';

// Connects to the database and follows the ideas. "ideas" is null until they have arrived.
export function useIdeas() {
  const [net, setNet] = useState<IdeasNet | null>(null);
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    void (async () => {
      try {
        const connected: IdeasNet = await Net.create();
        if (!active) return;
        setNet(connected);
        unsubscribe = connected.onIdeas((stored, error) => {
          setLoadError(error ? error.message : '');
          if (!error) setIdeas(toIdeas(stored));
        });
      } catch (error) {
        if (active) setLoadError((error as Error).message);
      }
    })();
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { net, ideas, loadError };
}
