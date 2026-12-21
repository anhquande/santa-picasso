// A voice message in a chat. A touch unfolds it: play or pause, and a wave to jump to a place.
import { useEffect, useMemo, useState } from 'react';
import { useT } from '../texts';
import { type ChatMessage } from './messages';
import { usePlayback, type VoicePlayer } from './voice-player';
import { placeholderBars, readBars } from './waveform';

type Props = { message: ChatMessage; player: VoicePlayer };

export function VoiceMessage({ message, player }: Props) {
  usePlayback(player);
  if (player.open === message.key) return <Player message={message} player={player} />;
  return <VoiceButton message={message} onClick={() => player.play(message)} />;
}

export const VoiceButton = ({ message, onClick }: { message: ChatMessage; onClick: () => void }) => (
  <button type="button" className="vMsg" onClick={onClick}>
    ▶ 🔊 {Math.round(message.dur || 1)}s
  </button>
);

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

function Player({ message, player }: Props) {
  const t = useT();
  const { key, voice } = message;
  const [bars, setBars] = useState(() => placeholderBars(key));
  useEffect(() => {
    let active = true;
    readBars(key, voice!).then(
      (loaded) => active && loaded && setBars(loaded),
      () => {}, // the placeholder stays
    );
    return () => {
      active = false;
    };
  }, [key, voice]);
  const wave = useMemo(
    () => bars.map((height, index) => <i key={index} style={{ height: `${Math.round(height * 100)}%` }} />),
    [bars],
  );

  const playing = player.playing(key);
  const time = player.time(key);
  const duration = player.duration(message);
  return (
    <span className={`vPanel${playing ? ' on' : ''}`}>
      <button
        type="button"
        className="vPlay"
        title={t(playing ? 'voicePause' : 'voicePlay')}
        onClick={() => player.toggle(message)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {playing ? (
            <>
              <rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="currentColor" />
              <rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="currentColor" />
            </>
          ) : (
            <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
          )}
        </svg>
      </button>
      <span
        className="vWave"
        style={{ '--p': Math.min(1, time / duration).toFixed(3) } as React.CSSProperties}
        onClick={(event) => {
          const { left, width } = event.currentTarget.getBoundingClientRect();
          player.seek(message, Math.min(1, Math.max(0, (event.clientX - left) / width)));
        }}
      >
        <span className="vBars">{wave}</span>
        <span className="vBars vDone" aria-hidden="true">
          {wave}
        </span>
      </span>
      <span className="vTime">{clock(playing || time ? time : duration)}</span>
    </span>
  );
}
