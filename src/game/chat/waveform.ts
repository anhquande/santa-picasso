// The bars of a voice message: its volume in BARS parts, 0 to 1
const BARS = 28;
const known = new Map<string, number[]>();
let context: AudioContext | undefined;

// Shown until the sound is decoded, or when the browser cannot decode it: always the same for a message.
export function placeholderBars(key: string) {
  let random = [...key].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) >>> 0, 7);
  return Array.from({ length: BARS }, (_, index) => {
    random = (Math.imul(random, 1103515245) + 12345) >>> 0;
    const curve = Math.sin((Math.PI * (index + 0.5)) / BARS) * 0.6 + 0.4;
    return Math.max(0.15, curve * (0.35 + (0.65 * ((random >>> 16) % 1000)) / 1000));
  });
}

export async function readBars(key: string, voice: string) {
  const bars = known.get(key);
  if (bars) return bars;
  context ??= new (window.AudioContext || window.webkitAudioContext!)();
  const data = await (await fetch(voice)).arrayBuffer();
  // With callbacks: old iPads have no promise here.
  const sound = await new Promise<AudioBuffer>((resolve, reject) => {
    context!.decodeAudioData(data, resolve, reject)?.catch(reject);
  });
  const samples = sound.getChannelData(0);
  const length = Math.floor(samples.length / BARS);
  if (!length) return null;
  const volumes = Array.from({ length: BARS }, (_, bar) => {
    let sum = 0;
    for (let index = bar * length; index < (bar + 1) * length; index += 4) sum += samples[index] ** 2;
    return Math.sqrt(sum / (length / 4));
  });
  const loudest = Math.max(...volumes) || 1;
  const result = volumes.map((volume) => Math.max(0.12, volume / loudest));
  known.set(key, result);
  return result;
}
