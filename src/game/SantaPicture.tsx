import { useLayoutEffect, useRef } from 'react';
import { Santa } from '../santa';

export type PictureId = number | string; // number: built in, text: a picture added by the host

// A model picture. src/santa.ts draws it (as markup of its own, no text from players).
export function SantaPicture({ id, version = 0, className }: { id: PictureId; version?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current!.innerHTML = Santa.render(id);
  }, [id, version]);
  return <div ref={ref} className={className} />;
}
