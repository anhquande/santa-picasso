// What the others see while a word is described: the avatar of the player, blinking while they speak, and the recordings
import { ClipButton, clipSeconds, clips, usePlayingClip } from '../ClipButton';
import { useT } from '../texts';
import { fullName, type ActivityLive, type LiveTurn } from './game';
import { type Description, type Recording } from './useDescription';
import { chAv, chColor } from '../rules/people';

type Props = { game: ActivityLive; turn: LiveTurn; description: Description };

export function VoiceStage({ game, turn, description: { recordings, speaking } }: Props) {
  const t = useT();
  const drawer = turn.drawer!;
  const playing = !!usePlayingClip();
  return (
    <div className={`avStage${speaking ? ' rec' : ''}`}>
      <div className="avSpk" style={{ '--c': chColor(game, drawer) } as React.CSSProperties}>
        <i />
        <i />
        <span>{chAv(game, drawer)}</span>
        <b className="avMic">🎙️</b>
      </div>
      <Equalizer />
      <div className="avCap">
        {t(speaking ? 'actSpeaking' : recordings.length ? 'actListen' : 'actWaitVoice', {
          name: fullName(game, drawer),
        })}
      </div>
      {recordings.length > 0 && (
        <>
          <div className="avClips">
            {recordings.map((recording, index) => (
              <RecordingButton key={recording.k} recording={recording} index={index} />
            ))}
          </div>
          {playing && (
            <button type="button" className="avStop" onClick={clips.stop}>
              {t('actStop')}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export const RecordingButton = ({ recording, index }: { recording: Recording; index: number }) => (
  <ClipButton id={recording.k} voice={recording.voice}>
    {index + 1} · {clipSeconds(recording.dur)}
  </ClipButton>
);

export const Equalizer = () => (
  <div className="avEq" aria-hidden="true">
    {Array.from({ length: 7 }, (_, index) => (
      <u key={index} />
    ))}
  </div>
);
