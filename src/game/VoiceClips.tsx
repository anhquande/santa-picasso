import { useEffect } from 'react';
import { type Clip } from './album/saved-games';

const seconds = (clip: Clip) => Math.max(1, Math.round(clip.dur || 1));

// The recordings of a finished turn. src/app/voice.ts plays a .avClip on a click, by its key in AVP.src.
export function VoiceClips({ prefix, clips = [] }: { prefix: string; clips?: Clip[] }) {
  const playable = clips.filter((clip) => clip?.voice);
  useEffect(() => {
    playable.forEach((clip, index) => {
      AVP.src[`${prefix}:${index}`] = clip.voice;
    });
  });
  return (
    <span className="avClips">
      {playable.map((clip, index) => (
        <button key={index} type="button" className="avClip" data-k={`${prefix}:${index}`}>
          <i className="avPl">▶</i> {index + 1} · {seconds(clip)}s
        </button>
      ))}
    </span>
  );
}
