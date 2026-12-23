let context: AudioContext | undefined;

/** Browsers only allow sound after a click, so this runs when the wheel is started. */
export function unlock() {
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume().catch(() => {});
}

/** Three rising notes, made on the spot. */
export function chime() {
  unlock();
  const c = context!;
  [523.25, 659.25, 1046.5].forEach((hz, i) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + 0.03 + i * 0.13;
    o.type = "triangle";
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 2 ? 1.1 : 0.4));
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 1.2);
  });
}
