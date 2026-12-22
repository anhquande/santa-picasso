let context: AudioContext | null = null;

export function beep(frequency = 880, seconds = 0.15) {
  try {
    context ??= new AudioContext();
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = frequency;
    volume.gain.value = 0.2;
    tone.connect(volume);
    volume.connect(context.destination);
    tone.start();
    tone.stop(context.currentTime + seconds);
  } catch {
    // no sound on this device
  }
}
