// Short sounds made on the spot, so there's nothing to download.
export type Sound = "bell" | "chime" | "beep" | "none";
let context: AudioContext | undefined;

/** Browsers only allow sound after a click, so this runs when the timer is started. */
export function unlock() {
  context ??= new AudioContext();
  if (context.state !== "running") void context.resume().catch(() => {});
}

type Note = [at: number, hz: number, seconds: number, type: OscillatorType];
const SOUNDS: Record<Exclude<Sound, "none">, Note[]> = {
  bell: [0, 1, 2].flatMap((i): Note[] => [[i * 1.1, 660, 1.6, "sine"], [i * 1.1, 1320, 0.9, "sine"], [i * 1.1, 1980, 0.5, "sine"]]),
  chime: [[0, 523.25, 0.9, "triangle"], [0.25, 659.25, 0.9, "triangle"], [0.5, 783.99, 0.9, "triangle"], [0.75, 1046.5, 1.6, "triangle"]],
  beep: [0, 0.3, 0.6, 1.4, 1.7, 2].map((at): Note => [at, 880, 0.18, "square"]),
};

export function play(sound: Sound, volume: number) {
  if (sound === "none" || volume <= 0) return;
  unlock();
  const c = context!;
  const out = c.createGain();
  // Ears hear small steps better at the quiet end, so the level is squared.
  out.gain.value = (volume / 100) ** 2 * (sound === "beep" ? 0.25 : 0.4);
  out.connect(c.destination);
  for (const [at, hz, seconds, type] of SOUNDS[sound]) {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + 0.05 + at;
    o.type = type;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + seconds + 0.05);
  }
}
