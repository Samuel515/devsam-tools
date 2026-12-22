// Sound files for the audio tools: reading, drawing, cutting and saving. Everything runs in the browser.
import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp3OutputFormat,
  Mp4OutputFormat,
  Output,
  Quality,
  WavOutputFormat,
  WebMOutputFormat,
  canEncodeAudio,
  type AudioCodec,
  type OutputFormat,
} from "mediabunny";
import { loadMp3, Stopped, type Job } from "./video.ts";

export const SOUND_ACCEPT = "audio/*,.mp3,.m4a,.wav,.ogg,.oga,.opus,.flac,.aac,.m4r";
export const SOUND_HINT = "MP3, M4A, WAV, OGG, Opus, FLAC, AAC";

export type Part = { start: number; end: number };

export type Sound = {
  file: File;
  /** Seconds. */
  duration: number;
  /** The sound between two times, in pieces, cut to the sample. */
  read: (start: number, end: number) => AsyncGenerator<AudioBuffer>;
  close: () => void;
};

/** Some older browsers can only decode a file in one go, which needs about 20 MB of memory a minute. */
const WHOLE_FILE_LIMIT = 20 * 60;

/** Which samples of a piece that begins at `time` fall between start and end. */
export function overlap(time: number, length: number, rate: number, start: number, end: number): [from: number, to: number] {
  const at = (t: number) => Math.min(length, Math.max(0, Math.round((t - time) * rate)));
  const from = at(start);
  return [from, Math.max(from, at(end))];
}

function slice(b: AudioBuffer, from: number, to: number): AudioBuffer {
  if (from === 0 && to === b.length) return b;
  const out = new AudioBuffer({ length: to - from, numberOfChannels: b.numberOfChannels, sampleRate: b.sampleRate });
  for (let c = 0; c < b.numberOfChannels; c++) out.copyToChannel(b.getChannelData(c).subarray(from, to), c);
  return out;
}

const NOT_SOUND = "This file isn't audio this page can open. Try an MP3, M4A, WAV or OGG file.";

/** Opens an audio file. Throws a message that's fit to show. */
export async function openSound(file: File): Promise<Sound> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  let rate = 48000;
  let known = 0;
  try {
    if (await input.canRead()) {
      const track = await input.getPrimaryAudioTrack();
      if (!track) throw new Error("There's no sound in this file.");
      known = await track.computeDuration();
      rate = track.sampleRate;
      if (known > 0 && (await track.canDecode())) {
        const sink = new AudioBufferSink(track);
        return {
          file,
          duration: known,
          close: () => input.dispose(),
          read: async function* (start, end) {
            for await (const { buffer, timestamp } of sink.buffers(start, end)) {
              const [from, to] = overlap(timestamp, buffer.length, buffer.sampleRate, start, end);
              if (to > from) yield slice(buffer, from, to);
            }
          },
        };
      }
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("There's no sound")) {
      input.dispose();
      throw e;
    }
  }
  input.dispose();
  // iPhones before iOS 26 and Firefox on Android land here, and so do formats only this browser knows.
  if (known > WHOLE_FILE_LIMIT) throw new Error("This browser can only open recordings of up to 20 minutes. Try Chrome, or update your phone.");
  let whole: AudioBuffer;
  try {
    whole = await new OfflineAudioContext(1, 1, Math.min(96000, Math.max(8000, rate))).decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error(NOT_SOUND);
  }
  if (!whole.length) throw new Error("This file seems to be empty.");
  return {
    file,
    duration: whole.duration,
    close: () => {},
    read: async function* (start, end) {
      const [from, to] = overlap(0, whole.length, whole.sampleRate, start, end);
      for (let i = from; i < to; i += whole.sampleRate) yield slice(whole, i, Math.min(to, i + whole.sampleRate));
    },
  };
}

/** The loudest point in each of `count` equal steps, from 0 to 1. Reports as it goes, because long files take a while. */
export async function peaks(s: Sound, count: number, onPart: (p: Float32Array) => void, signal: AbortSignal): Promise<void> {
  const out = new Float32Array(count);
  let done = 0;
  let shown = performance.now();
  for await (const b of s.read(0, s.duration)) {
    if (signal.aborted) return;
    const channels = Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c));
    // Every fourth sample is enough to draw with.
    for (let i = 0; i < b.length; i += 4) {
      const at = Math.min(count - 1, Math.floor(((done + i / b.sampleRate) / s.duration) * count));
      for (const ch of channels) {
        const v = Math.abs(ch[i]!);
        if (v > out[at]!) out[at] = Math.min(1, v);
      }
    }
    done += b.duration;
    if (performance.now() - shown > 200) {
      onPart(out.slice());
      await new Promise((r) => setTimeout(r));
      shown = performance.now();
    }
  }
  if (!signal.aborted) onPart(out);
}

/** The parts to save: the chosen one, or everything around it. */
export function partsOf(duration: number, chosen: Part, mode: "keep" | "remove"): Part[] {
  const start = Math.max(0, chosen.start);
  const end = Math.min(duration, chosen.end);
  if (mode === "keep") return [{ start, end }];
  return [
    { start: 0, end: start },
    { start: end, end: duration },
  ].filter((p) => p.end - p.start > 0.01);
}

/** How loud the sound is `t` seconds into a result that's `total` long, from 0 to 1. */
export function fadeAt(t: number, total: number, fadeIn: number, fadeOut: number) {
  const up = fadeIn > 0 ? t / fadeIn : 1;
  const down = fadeOut > 0 ? (total - t) / fadeOut : 1;
  return Math.max(0, Math.min(1, up, down));
}

export type SoundFormat = "mp3" | "m4r" | "m4a" | "wav";
/** Apple's limit for ringtones made in GarageBand on an iPhone. */
export const RINGTONE_SECONDS = 30;

const KINDS: Record<SoundFormat, { type: string; codec: AudioCodec; format: () => OutputFormat }> = {
  mp3: { type: "audio/mpeg", codec: "mp3", format: () => new Mp3OutputFormat() },
  m4a: { type: "audio/mp4", codec: "aac", format: () => new Mp4OutputFormat({ fastStart: "in-memory" }) },
  // A ringtone is an ordinary AAC file with another ending.
  m4r: { type: "audio/mp4", codec: "aac", format: () => new Mp4OutputFormat({ fastStart: "in-memory" }) },
  wav: { type: "audio/wav", codec: "pcm-s16", format: () => new WavOutputFormat() },
};

/** Windows can't make AAC above 192 kbps, so nothing higher is offered. */
export const AAC_BITRATES = [128, 192] as const;
export const isAac = (f: SoundFormat) => KINDS[f].codec === "aac";

/** Firefox and older iPhones can't make AAC, which M4A and M4R files need. */
export const canMakeAac = () => canEncodeAudio("aac").catch(() => false);

export type SaveOptions = Job & { parts: Part[]; fadeIn: number; fadeOut: number; format: SoundFormat; kbps: number };

export async function saveSound(s: Sound, o: SaveOptions): Promise<Blob> {
  const total = o.parts.reduce((n, p) => n + (p.end - p.start), 0);
  if (total < 0.05) throw new Error("Choose a part that's longer than that.");
  if (o.format === "mp3") await loadMp3();
  const kind = KINDS[o.format];
  let output: Output<OutputFormat, BufferTarget> | null = null;
  let source: AudioBufferSource | null = null;
  let done = 0;
  try {
    for (const p of o.parts)
      for await (const piece of s.read(p.start, p.end)) {
        if (o.signal?.aborted) throw new Stopped();
        // A copy when fades are on, because the piece may belong to the open file.
        const b = o.fadeIn || o.fadeOut ? faded(piece, done, total, o.fadeIn, o.fadeOut) : piece;
        if (!source) {
          output = new Output({ format: kind.format(), target: new BufferTarget() });
          source = new AudioBufferSource({
            codec: kind.codec,
            quality: kind.codec === "pcm-s16" ? undefined : new Quality({ bitrate: o.kbps * 1000 }),
            // MP3 takes at most two channels and 48,000 samples a second. AAC encoders often accept only the two usual rates.
            transform: kind.codec === "pcm-s16" ? undefined : { numberOfChannels: Math.min(2, b.numberOfChannels), sampleRate: kind.codec === "aac" ? (b.sampleRate === 44100 ? 44100 : 48000) : Math.min(48000, b.sampleRate) },
          });
          output.addAudioTrack(source);
          await output.start();
        }
        await source.add(b);
        done += b.duration;
        o.onProgress?.(Math.min(1, done / total));
      }
    if (!output) throw new Error("There's no sound in that part.");
    await output.finalize();
    return new Blob([output.target.buffer!], { type: kind.type });
  } catch (e) {
    if (output && output.state !== "finalized") await output.cancel().catch(() => {});
    if (e instanceof Stopped || (e instanceof Error && e.message.startsWith("There's no sound"))) throw e;
    throw new Error("Something went wrong while making the file. Try MP3 or WAV, or a shorter part.");
  }
}

function faded(b: AudioBuffer, at: number, total: number, fadeIn: number, fadeOut: number): AudioBuffer {
  if (at >= fadeIn && at + b.duration <= total - fadeOut) return b;
  const out = new AudioBuffer({ length: b.length, numberOfChannels: b.numberOfChannels, sampleRate: b.sampleRate });
  for (let c = 0; c < b.numberOfChannels; c++) {
    const from = b.getChannelData(c);
    const to = out.getChannelData(c);
    for (let i = 0; i < from.length; i++) to[i] = from[i]! * fadeAt(at + i / b.sampleRate, total, fadeIn, fadeOut);
  }
  return out;
}

/**
 * Recordings come out of the browser without a length, so players can't show or skip through them.
 * Copying the sound into a new file adds it. Nothing is encoded again.
 */
export async function withLength(raw: Blob): Promise<Blob> {
  const webm = raw.type.includes("webm");
  try {
    const input = new Input({ source: new BlobSource(raw), formats: ALL_FORMATS });
    const output = new Output({ format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    const c = await Conversion.init({ input, output, tags: {}, showWarnings: false });
    if (!c.isValid) return raw;
    await c.execute();
    return new Blob([output.target.buffer!], { type: raw.type });
  } catch {
    return raw;
  }
}
