// Plays the voice messages of a story, one after the other
import { type Message } from './album/saved-games';

const audio = new Audio();

export function playVoices(messages: Message[]) {
  const queue = messages.filter(({ voice }) => voice);
  const next = () => {
    const message = queue.shift();
    if (!message) return;
    audio.onended = next;
    audio.src = message.voice!;
    audio.play().catch(() => {}); // not allowed before the first touch
  };
  audio.pause();
  next();
}

export const pauseVoices = () => audio.pause();
