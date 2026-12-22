// Text box, microphone and the panel that covers them while a voice message is recorded
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { useT, type TextKey } from '../texts';
import {
  startRecording,
  VoiceError,
  type LiveTarget,
  type Recording,
  type RecordingState,
  type VoiceMessage,
} from './recorder';
import { bgmMute } from '../browser';

const MAX_TEXT = 200;

export type Message = { text: string } | VoiceMessage;
export type ComposerHandle = {
  record: () => void;
  focus: () => void;
  flush: () => Promise<void>; // sends what is typed or being recorded
};
type Props = {
  handle?: Ref<ComposerHandle>;
  disabled: boolean; // also ends a recording, which is sent
  placeholder: string;
  onSend: (message: Message) => Promise<boolean>;
  onRecording?: (on: boolean) => void;
  live?: () => LiveTarget | null;
};
type Notice = { key: TextKey; detail?: string; bad?: boolean };

export function Composer({ handle, disabled, placeholder, onSend, onRecording, live }: Props) {
  const t = useT();
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [state, setState] = useState<RecordingState | null>(null);
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wave = useRef<HTMLCanvasElement>(null);
  const recording = useRef<Recording | null>(null);
  const work = useRef<Promise<void> | null>(null); // the recording until its message is sent

  const latest = useRef({ onSend, onRecording, live });
  useEffect(() => {
    latest.current = { onSend, onRecording, live };
  });

  const sendText = async () => {
    const message = text.trim().slice(0, MAX_TEXT);
    if (!message) return;
    setText('');
    await onSend({ text: message });
  };

  const run = async () => {
    setNotice(null);
    try {
      recording.current = await startRecording({
        live: () => latest.current.live?.() || null,
        onState: setState,
        onLevel: (levels) => drawWave(wave.current, levels),
      });
      bgmMute('rec', true);
      latest.current.onRecording?.(true);
      const message = await recording.current.message;
      if (!message) return;
      setSending(true);
      if (await latest.current.onSend(message)) setNotice({ key: 'voiceSent' });
    } catch (problem) {
      if (problem instanceof VoiceError)
        setNotice({ key: problem.key, detail: problem.detail, bad: problem.key !== 'voiceShort' });
      else setNotice({ key: 'micNo', detail: (problem as Error).message, bad: true });
    } finally {
      if (recording.current) {
        recording.current = null;
        bgmMute('rec', false);
        latest.current.onRecording?.(false);
      }
      setState(null);
      setSending(false);
      work.current = null;
    }
  };
  // Two quick touches must not start two recordings.
  const record = () => {
    work.current ??= run();
  };

  useEffect(() => {
    if (disabled) recording.current?.finish();
  }, [disabled]);
  useEffect(() => () => recording.current?.finish(), []);
  useImperativeHandle(handle, () => ({
    record,
    focus() {
      input.current!.scrollIntoView({ block: 'nearest' });
      input.current!.focus();
    },
    async flush() {
      await sendText();
      recording.current?.finish();
      await work.current;
    },
  }));

  return (
    <>
      <div id="gMicMsg" className={`gMicMsg${notice?.bad ? ' bad' : ''}`}>
        {notice && t(notice.key, { err: notice.detail || '' })}
      </div>
      <div className={`gSend${state ? ' recording' : ''}`}>
        <button id="gMic" type="button" className="gMic" title={t('voiceHint')} disabled={disabled} onClick={record}>
          🎤<span className="gMicL">{t('actSpeak')}</span>
        </button>
        <input
          id="gText"
          ref={input}
          maxLength={MAX_TEXT}
          autoComplete="off"
          placeholder={placeholder}
          disabled={disabled}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) void sendText();
          }}
        />
        <button
          id="gSendBtn"
          type="button"
          className="gSendBtn"
          title={t('send')}
          aria-label="Send"
          disabled={disabled}
          onClick={() => {
            void sendText();
            input.current!.focus();
          }}
        >
          ➤
        </button>
        {state && (
          <div id="gRecPanel" className={`gRecPanel${state.paused ? ' paused' : ''}${sending ? ' sending' : ''}`}>
            <div className="recRow">
              <span className="recDot" />
              <span id="gRecTime" className={`recTime${state.ending ? ' ending' : ''}`}>
                {sending
                  ? t('voiceSending')
                  : `${Math.floor(state.seconds / 60)}:${String(state.seconds % 60).padStart(2, '0')}`}
              </span>
              <canvas id="gRecWave" className="recWave" ref={wave} />
            </div>
            <div className="recRow recBtns">
              <button
                id="gRecCancel"
                type="button"
                className="gRecDel"
                title={t('recCancel')}
                aria-label="Delete"
                disabled={sending}
                onClick={() => recording.current?.cancel()}
              >
                <svg viewBox="0 0 24 24" width="24" height="24">
                  <path
                    fill="currentColor"
                    d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h1.6v-8H10zm2.4 0v8H14v-8h-1.6z"
                  />
                </svg>
              </button>
              {state.canPause && (
                <button
                  id="gRecPause"
                  type="button"
                  className="gRecPause"
                  title={t('recPause')}
                  aria-label="Pause"
                  disabled={sending}
                  onClick={() => recording.current?.togglePause()}
                >
                  <svg className="icPause" viewBox="0 0 24 24" width="22" height="22">
                    <path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                  </svg>
                  <svg className="icMic" viewBox="0 0 24 24" width="24" height="24">
                    <path
                      fill="currentColor"
                      d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 1 0-7 0v6A3.5 3.5 0 0 0 12 15zm6-3.5h-1.7a4.3 4.3 0 0 1-8.6 0H6a6 6 0 0 0 5.1 5.9V21h1.8v-3.6a6 6 0 0 0 5.1-5.9z"
                    />
                  </svg>
                </button>
              )}
              <button
                id="gRecSend"
                type="button"
                className="gRecSend"
                title={t('recSend')}
                aria-label="Send"
                disabled={sending}
                onClick={() => recording.current?.finish()}
              >
                <svg viewBox="0 0 24 24" width="24" height="24">
                  <path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

const STEP = 5; // pixels per bar
const BAR = 3;

// The newest bar is on the right.
function drawWave(canvas: HTMLCanvasElement | null, levels: number[]) {
  const context = canvas?.getContext('2d');
  if (!canvas || !context || !canvas.clientWidth) return;
  const { clientWidth, clientHeight } = canvas;
  const scale = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(clientWidth * scale)) {
    canvas.width = Math.round(clientWidth * scale);
    canvas.height = Math.round(clientHeight * scale);
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, clientWidth, clientHeight);
  context.fillStyle = '#8696a0';
  const shown = levels.slice(-Math.floor(clientWidth / STEP));
  shown.forEach((level, index) => {
    const height = Math.max(BAR, level * clientHeight);
    context.beginPath();
    const box = [clientWidth - (shown.length - index) * STEP, (clientHeight - height) / 2, BAR, height] as const;
    if (context.roundRect) context.roundRect(...box, BAR / 2);
    else context.rect(...box);
    context.fill();
  });
}
