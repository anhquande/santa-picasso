// Emojis that rise with the applause: 👏 for the room, others for the spectators
import { useEffect, useRef, useState } from 'react';

const OF_FANS = ['🙌', '💖', '🎉', '⭐', '🥳'];
const PER_DROP = { room: 3, fans: 2 }; // claps
const MOST = 60; // at the same time

type Drop = { id: number; fan: boolean; emoji: string; left: number };

export function ClapRain({ room, fans }: { room: number; fans: number }) {
  const [drops, setDrops] = useState<Drop[]>([]);
  const shown = useRef({ room: 0, fans: 0 });
  const lastId = useRef(0);
  useEffect(() => {
    const fresh: Drop[] = [];
    for (const kind of ['room', 'fans'] as const) {
      const claps = kind === 'room' ? room : fans;
      if (claps < shown.current[kind] - PER_DROP[kind]) shown.current[kind] = 0; // measured again
      while (shown.current[kind] < claps) {
        shown.current[kind] += PER_DROP[kind];
        const fan = kind === 'fans';
        const emoji = fan ? OF_FANS[Math.floor(Math.random() * OF_FANS.length)] : '👏';
        fresh.push({ id: ++lastId.current, fan, emoji, left: Math.random() * 95 });
      }
    }
    if (fresh.length) setDrops((before) => [...before, ...fresh].slice(-MOST));
  }, [room, fans]);
  return (
    <div id="clapRain">
      {drops.map(({ id, fan, emoji, left }) => (
        <div
          key={id}
          className={`clapP${fan ? ' fan' : ''}`}
          style={{ left: `${left}%` }}
          onAnimationEnd={() => setDrops((before) => before.filter((drop) => drop.id !== id))}
        >
          {emoji}
        </div>
      ))}
    </div>
  );
}
