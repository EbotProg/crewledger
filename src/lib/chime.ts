let context: AudioContext | undefined;

/**
 * Browsers only allow sound after the person has tapped or typed something,
 * and phones pause it again in the background. Call this on every tap.
 */
export async function allowChime() {
  context ??= new AudioContext();
  if (context.state !== "running") await context.resume();
  return context;
}

/** Two short rising notes, and a vibration on phones that support it. */
export async function playChime() {
  // Like sound, only allowed after a tap.
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(200);

  const askedAt = Date.now();
  const audio = await allowChime();
  // Without a tap so far, the wait ends at the next one: too late to play.
  if (Date.now() - askedAt > 1000) return;

  [660, 880].forEach((frequency, index) => {
    const start = audio.currentTime + index * 0.15;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
    note.connect(volume).connect(audio.destination);
    note.start(start);
    note.stop(start + 0.4);
  });
}
