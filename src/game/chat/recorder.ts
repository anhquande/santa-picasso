// Records one voice message from the microphone, with pause, a wave of the volume, and optionally the live stream
// of Activity (live-voice.ts).
import { liveEncoder, PIECE_MS } from './live-voice';

const MAX_SECONDS = 60;
const MAX_BYTES = 640_000; // sent earlier when the message would get too big for the database (base64: × 4/3)
const MAX_CHARS = 900_000;
const MIN_SECONDS = 0.6;
const FORMATS = [
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
];

export type VoiceMessage = { voice: string; dur: number; sid?: string }; // sid: id of the live stream
// Where the voice goes while it is being recorded
export type LiveTarget = { id: string; push: (index: number, piece: string) => void; end: (pieces: number) => void };
export type RecordingState = { seconds: number; paused: boolean; ending: boolean; canPause: boolean };
type Options = {
  live?: () => LiveTarget | null;
  onState: (state: RecordingState) => void;
  onLevel: (levels: number[]) => void;
};

export class VoiceError extends Error {
  constructor(
    public key: 'micNo' | 'voiceShort' | 'voiceBig',
    public detail = '',
  ) {
    super(key);
  }
}

// The volume of the microphone every 100 ms, 0 to 1
function volumeMeter(context: AudioContext | null, stream: MediaStream) {
  try {
    const analyser = context!.createAnalyser();
    analyser.fftSize = 512;
    context!.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    return () => {
      analyser.getByteTimeDomainData(samples);
      const power = samples.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / samples.length;
      return Math.min(1, Math.sqrt(Math.sqrt(power)) * 1.6);
    };
  } catch {
    return () => 0.05;
  }
}

// Sends the voice in small pieces while it is recorded. ScriptProcessor also works on old iPads.
function streamLive(context: AudioContext, stream: MediaStream, target: LiveTarget, active: () => boolean) {
  const processor = context.createScriptProcessor(4096, 1, 1);
  const silence = context.createGain();
  silence.gain.value = 0;
  context.createMediaStreamSource(stream).connect(processor);
  processor.connect(silence);
  silence.connect(context.destination);
  const encoder = liveEncoder(context.sampleRate);
  processor.onaudioprocess = ({ inputBuffer }) => {
    if (active()) encoder.add(inputBuffer.getChannelData(0));
  };
  let pieces = 0;
  const flush = () => {
    const piece = encoder.take();
    if (piece) target.push(pieces++, piece);
  };
  const timer = setInterval(flush, PIECE_MS);
  return () => {
    clearInterval(timer);
    flush();
    processor.onaudioprocess = null;
    processor.disconnect();
    target.end(pieces);
  };
}

const asDataUrl = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });

export type Recording = {
  togglePause: () => void;
  finish: () => void;
  cancel: () => void;
  message: Promise<VoiceMessage | null>; // null when cancelled; rejects with a VoiceError
};

// Must be called in a click: iPads start audio only then.
export async function startRecording({ live, onState, onLevel }: Options): Promise<Recording> {
  let context: AudioContext | null = null;
  try {
    context = new (window.AudioContext || window.webkitAudioContext!)();
    context.resume().catch(() => {});
  } catch {
    // recording works without the wave
  }
  let stream: MediaStream | null = null;
  const release = () => {
    stream?.getTracks().forEach((track) => track.stop());
    context?.close().catch(() => {});
  };
  let recorder: MediaRecorder;
  try {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia)
      throw new Error(window.isSecureContext ? 'MediaRecorder' : 'HTTPS');
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mimeType = FORMATS.find((format) => MediaRecorder.isTypeSupported?.(format));
    recorder = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 32_000 });
  } catch (problem) {
    release();
    throw new VoiceError('micNo', (problem as Error).message);
  }

  const active = () => recorder.state === 'recording';
  let before = 0; // ms recorded until the last pause
  let since = Date.now();
  const seconds = () => (before + (active() ? Date.now() - since : 0)) / 1000;
  // Counted before stop(): afterwards the recorder is no longer active.
  const count = () => {
    if (active()) before += Date.now() - since;
  };
  const finish = () => {
    if (recorder.state === 'inactive') return;
    count();
    recorder.stop();
  };
  const report = () =>
    onState({
      seconds: Math.floor(Math.min(seconds(), MAX_SECONDS)),
      paused: recorder.state === 'paused',
      ending: seconds() >= MAX_SECONDS - 5,
      canPause: typeof recorder.pause === 'function',
    });

  let endLive: (() => void) | null = null;
  let liveId = '';
  try {
    const target = context && live?.();
    if (target) {
      endLive = streamLive(context!, stream, target, active);
      liveId = target.id;
    }
  } catch (problem) {
    console.warn('live voice', problem);
  }

  const volume = volumeMeter(context, stream);
  const levels: number[] = [];
  const clock = setInterval(() => {
    report();
    if (seconds() >= MAX_SECONDS) finish();
  }, 250);
  const wave = setInterval(() => {
    if (!active()) return;
    levels.push(volume());
    if (levels.length > 200) levels.shift();
    onLevel(levels);
  }, 100);

  const parts: Blob[] = [];
  let bytes = 0;
  recorder.ondataavailable = ({ data }) => {
    if (!data?.size) return;
    parts.push(data);
    bytes += data.size;
    if (bytes >= MAX_BYTES) finish();
  };
  let cancelled = false;
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  const collect = async () => {
    await stopped;
    clearInterval(clock);
    clearInterval(wave);
    endLive?.();
    release();
    if (cancelled) return null;
    const dur = Math.round(Math.min(before / 1000, MAX_SECONDS) * 10) / 10;
    const blob = new Blob(parts, { type: recorder.mimeType || 'audio/webm' });
    if (dur < MIN_SECONDS || !blob.size) throw new VoiceError('voiceShort');
    const voice = await asDataUrl(blob);
    if (!voice || voice.length > MAX_CHARS) throw new VoiceError('voiceBig');
    return { voice, dur, ...(liveId && { sid: liveId }) };
  };

  recorder.start(1000);
  report();
  return {
    finish,
    cancel() {
      cancelled = true;
      finish();
    },
    togglePause() {
      if (active()) {
        count();
        recorder.pause();
      } else if (recorder.state === 'paused') {
        since = Date.now();
        recorder.resume();
      }
      report();
    },
    message: collect(),
  };
}
