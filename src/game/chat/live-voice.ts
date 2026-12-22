// Activity: the voice of a describing player reaches the others while it is being recorded. It is sent in pieces of
// 300 ms: 12 kHz, one byte per sample (mu-law), as base64.
import { net } from '../session/connection';
const RATE = 12_000;
export const PIECE_MS = 300;
const BUFFER = 0.3; // seconds of delay, for an even sound

function encode(value: number) {
  let x = Math.max(-32635, Math.min(32635, Math.round(value * 32767)));
  const sign = x < 0 ? 0x80 : 0;
  if (x < 0) x = -x;
  x += 0x84;
  let exponent = 7;
  for (let mask = 0x4000; !(x & mask) && exponent > 0; mask >>= 1) exponent--;
  return ~(sign | (exponent << 4) | ((x >> (exponent + 3)) & 0x0f)) & 0xff;
}
const DECODED = new Float32Array(256).map((_, byte) => {
  const u = ~byte & 0xff;
  const x = (((u & 0x0f) << 3) + 0x84) << ((u >> 4) & 7);
  return (u & 0x80 ? 0x84 - x : x - 0x84) / 32768;
});

// Collects samples of the microphone; take() gives those since the last call.
export function liveEncoder(rate: number) {
  const ratio = rate / RATE;
  const bytes: number[] = [];
  let sum = 0;
  let count = 0;
  let position = 0;
  return {
    add(samples: Float32Array) {
      for (const sample of samples) {
        sum += sample;
        count++;
        if (++position < ratio) continue;
        position -= ratio;
        bytes.push(encode(sum / count));
        sum = count = 0;
      }
    },
    take() {
      if (!bytes.length) return '';
      let text = '';
      for (let i = 0; i < bytes.length; i += 4096) text += String.fromCharCode(...bytes.slice(i, i + 4096));
      bytes.length = 0;
      return btoa(text);
    },
  };
}

// iPads and Chrome let a page make sound only after a touch.
let context: AudioContext | null = null;
document.addEventListener(
  'pointerdown',
  () => {
    try {
      context ??= new (window.AudioContext || window.webkitAudioContext!)();
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch {
      // the complete recording is played instead
    }
  },
  { capture: true },
);
const mayPlay = () => context?.state === 'running';

export type LiveStream = { at?: number; end?: number } & Record<`p${number}`, string>;

// Plays the pieces of the recordings of one turn in their order.
export class LiveVoice {
  private next = new Map<string, number>();
  private heard = new Set<string>();
  private time = 0;
  private playing = new Set<AudioBufferSourceNode>();
  private since = net.now() - 4000; // older recordings are over

  hasPlayed = (id: string) => this.heard.has(id);

  feed(streams: Record<string, LiveStream> | null, play: boolean) {
    for (const [id, stream] of Object.entries(streams || {})) {
      if (!stream || typeof stream !== 'object') continue;
      if (!this.next.has(id)) {
        const live = play && mayPlay() && (stream.at || 0) > this.since;
        this.next.set(id, live ? 0 : Infinity);
        if (live) this.heard.add(id);
      }
      let index = this.next.get(id)!;
      for (let piece; (piece = stream[`p${index}`]) != null; index++) if (play && mayPlay()) this.play(piece);
      this.next.set(id, index);
    }
  }

  stop() {
    this.playing.forEach((source) => source.stop());
    this.playing.clear();
  }

  private play(piece: string) {
    const bytes = atob(piece);
    if (!context || !bytes.length) return;
    const length = Math.max(1, Math.round((bytes.length * context.sampleRate) / RATE));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    const step = (bytes.length - 1) / Math.max(1, length - 1);
    const at = (index: number) => DECODED[bytes.charCodeAt(Math.min(bytes.length - 1, index))];
    for (let i = 0; i < length; i++) {
      const position = i * step;
      const index = Math.floor(position);
      samples[i] = at(index) + (at(index + 1) - at(index)) * (position - index);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    if (this.time < context.currentTime + 0.05) this.time = context.currentTime + BUFFER;
    source.start(this.time);
    this.time += buffer.duration;
    this.playing.add(source);
    source.onended = () => this.playing.delete(source);
  }
}
