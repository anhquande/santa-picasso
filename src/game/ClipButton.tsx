// Recordings of Activity: descriptions and spoken answers. One plays at a time; new ones wait in a queue.
import { useSyncExternalStore, type ReactNode } from 'react';
import { SILENT_WAV } from './browser';

type Clip = { id: string; voice: string };

const audio = new Audio();
let current = '';
let queue: Clip[] = [];
let version = 0;
const readers = new Set<() => void>();
const changed = () => {
  version++;
  readers.forEach((reader) => reader());
};

function play({ id, voice }: Clip) {
  current = id;
  audio.src = voice;
  audio.play().catch(() => {
    current = '';
    changed();
  });
  changed();
}
audio.addEventListener('ended', () => {
  current = '';
  const next = queue.shift();
  if (next) play(next);
  else changed();
});
audio.addEventListener('play', changed);
audio.addEventListener('pause', changed);
// iPads play sound only after a touch: the first one plays silence.
document.addEventListener(
  'pointerdown',
  () => {
    if (current) return;
    audio.src = SILENT_WAV;
    audio.play().catch(() => {});
  },
  { capture: true, once: true },
);

export const clips = {
  add(clip: Clip) {
    if (current && !audio.paused) queue.push(clip);
    else play(clip);
  },
  stop() {
    queue = [];
    if (current) audio.pause();
    current = '';
    changed();
  },
};

function subscribe(onChange: () => void) {
  readers.add(onChange);
  return () => readers.delete(onChange);
}
export function usePlayingClip() {
  useSyncExternalStore(subscribe, () => version);
  return audio.paused ? '' : current;
}

type Props = Clip & { className?: string; children: ReactNode };

export function ClipButton({ id, voice, className = '', children }: Props) {
  const playing = usePlayingClip() === id;
  return (
    <button
      type="button"
      className={`avClip ${className}${playing ? ' on' : ''}`}
      onClick={() => {
        queue = [];
        if (playing) audio.pause();
        else play({ id, voice });
      }}
    >
      <i className="avPl">{playing ? '⏸' : '▶'}</i> {children}
    </button>
  );
}

export const clipSeconds = (dur?: number) => `${Math.max(1, Math.round(dur || 1))}s`;
