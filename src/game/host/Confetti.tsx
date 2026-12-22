import { useEffect, useState } from 'react';

const EMOJIS = ['🎉', '🎅', '⭐', '🎁'];
const EVERY = 60; // ms
const LASTS = 1700;

// "count" emojis rise over the whole page, one after the other.
export function Confetti({ count }: { count: number }) {
  const [pieces, setPieces] = useState(() =>
    Array.from({ length: count }, () => ({
      emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
      left: Math.random() * 95,
    })),
  );
  useEffect(() => {
    const timer = setTimeout(() => setPieces([]), count * EVERY + LASTS);
    return () => clearTimeout(timer);
  }, [count]);
  return pieces.map(({ emoji, left }, index) => (
    <div
      key={index}
      className="clapP"
      style={{ position: 'fixed', left: `${left}%`, animationDelay: `${index * EVERY}ms` }}
    >
      {emoji}
    </div>
  ));
}
