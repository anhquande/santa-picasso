// One audio element for the voice messages of a chat: only one message plays at a time.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { type ChatMessage } from './messages';
import { SILENT_WAV } from '../browser';

export class VoicePlayer {
  open = ''; // key of the message whose player is unfolded
  private source = ''; // key of the message in the audio element
  private audio = new Audio();
  private version = 0;
  private readers = new Set<() => void>();
  private frame = 0;

  constructor() {
    for (const event of ['play', 'playing', 'pause', 'loadedmetadata', 'durationchange'])
      this.audio.addEventListener(event, this.changed);
    this.audio.addEventListener('ended', () => {
      if (this.source) this.audio.currentTime = 0;
      this.changed();
    });
  }

  // iPads play sound only after a touch: the first one plays silence, then messages can play by themselves.
  unlock = () => {
    if (this.source) return;
    this.audio.src = SILENT_WAV;
    this.audio.play().catch(() => {});
  };

  subscribe = (reader: () => void) => {
    this.readers.add(reader);
    return () => this.readers.delete(reader);
  };
  getVersion = () => this.version;

  playing = (key: string) => this.source === key && !this.audio.paused;
  time = (key: string) => (this.source === key ? this.audio.currentTime : 0);
  duration({ key, dur }: ChatMessage) {
    const { duration } = this.audio;
    return this.source === key && Number.isFinite(duration) && duration > 0 ? duration : Math.max(1, dur || 1);
  }

  // Unfolds the message and plays it from the start.
  play = (message: ChatMessage) => {
    this.open = message.key;
    this.source = '';
    this.load(message);
    this.start();
    this.changed();
  };
  toggle(message: ChatMessage) {
    if (this.playing(message.key)) return this.audio.pause();
    this.load(message);
    this.start();
  }
  // part: 0 to 1
  seek(message: ChatMessage, part: number) {
    this.load(message);
    const go = () => {
      this.audio.currentTime = part * this.duration(message);
      this.start();
      this.changed();
    };
    if (this.audio.readyState >= 1) go();
    else this.audio.addEventListener('loadedmetadata', go, { once: true });
  }
  stop() {
    this.open = this.source = '';
    this.audio.pause();
    this.changed();
  }

  private load({ key, voice }: ChatMessage) {
    if (this.source === key) return;
    this.source = key;
    this.audio.src = voice!;
  }
  private start() {
    this.audio.play().catch(this.changed);
  }
  private changed = () => {
    cancelAnimationFrame(this.frame);
    this.version++;
    this.readers.forEach((reader) => reader());
    if (this.source && !this.audio.paused) this.frame = requestAnimationFrame(this.changed);
  };
}

export function useVoicePlayer() {
  const [player] = useState(() => new VoicePlayer());
  useEffect(() => {
    document.addEventListener('pointerdown', player.unlock, { capture: true, once: true });
    return () => {
      document.removeEventListener('pointerdown', player.unlock, true);
      player.stop();
    };
  }, [player]);
  return player;
}

// Draws the component again while the message plays.
export const usePlayback = (player: VoicePlayer) => useSyncExternalStore(player.subscribe, player.getVersion);
