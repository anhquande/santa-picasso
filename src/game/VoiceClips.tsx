import { type Clip } from './album/saved-games';
import { ClipButton, clipSeconds } from './ClipButton';

type Props = { prefix: string; clips?: Clip[]; small?: boolean };

// The recordings of a finished turn
export const VoiceClips = ({ prefix, clips = [], small = false }: Props) => (
  <span className={small ? 'avClips sm' : 'avClips'}>
    {clips
      .filter((clip) => clip?.voice)
      .map(({ voice, dur }, index) => (
        <ClipButton key={index} id={`${prefix}:${index}`} voice={voice!}>
          {index + 1} · {clipSeconds(dur)}
        </ClipButton>
      ))}
  </span>
);
