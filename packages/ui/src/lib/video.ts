// Video work shared by the video tools. Everything runs in the browser with WebCodecs, through Mediabunny.
// Decoding and encoding use the device's own video hardware where it has some, so nothing is uploaded.
import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  CanvasSink,
  Conversion,
  ConversionCanceledError,
  Input,
  Mp3OutputFormat,
  Mp4OutputFormat,
  Output,
  Quality,
  VideoSampleSink,
  canEncodeAudio,
  type ConversionOptions,
  type InputAudioTrack,
  type InputVideoTrack,
} from "mediabunny";

export const VIDEO_ACCEPT = "video/*,.mp4,.mov,.m4v,.webm,.mkv,.3gp";
export const VIDEO_HINT = "MP4, MOV, WebM, MKV, 3GP";

/** Why this browser can't do the work, or null when it can. Only some tools make a new video. */
export function unsupportedReason(makes: "video" | "sound" | "pictures"): string | null {
  if (typeof window === "undefined") return null;
  const need = { video: ["VideoDecoder", "VideoEncoder", "AudioDecoder", "AudioEncoder"], sound: ["AudioDecoder"], pictures: ["VideoDecoder"] }[makes];
  if (need.some((n) => !(n in window)))
    return "This browser can't edit videos. Use a recent version of Chrome, Edge or Safari, or Firefox on a computer.";
  return null;
}

export type Media = {
  file: File;
  input: Input;
  /** Seconds. */
  duration: number;
  video: InputVideoTrack | null;
  audio: InputAudioTrack | null;
  /** There is sound, but in a format this browser can't read, so new files can't include it. */
  lostSound: boolean;
  /** Upright size, after the phone's rotation is applied. 0 without video. */
  width: number;
  height: number;
  /** Frames per second, roughly. */
  fps: number;
  /** Bits per second of the whole file. */
  bitrate: number;
};

const sizeOf = (t: InputVideoTrack) => ({ width: t.displayWidth, height: t.displayHeight });

/** Opens a video or audio file and checks this browser can decode it. Throws a message that's fit to show. */
export async function openMedia(file: File, { needVideo = true } = {}): Promise<Media> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.canRead())) throw new Error("This file isn't a video this page can open. Try an MP4, MOV or WebM file.");
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    if (needVideo && !video) throw new Error("This file has no video in it.");
    if (!video && !audio) throw new Error("This file has no video or sound in it.");
    if (needVideo && video && !(await video.canDecode())) {
      // Usually HEVC from an iPhone on a computer without HEVC support.
      throw new Error(
        video.codec === "hevc"
          ? "The video is in HEVC (H.265), which iPhones use by default, and this browser can't read it. Try Safari or Edge, or set your iPhone camera to Most Compatible."
          : "This browser can't read the picture in this video. Try another browser, such as Chrome, Edge or Safari.",
      );
    }
    if (!needVideo && audio && !(await audio.canDecode())) throw new Error("This browser can't read the sound in this file.");
    const duration = await input.computeDuration();
    if (!(duration > 0)) throw new Error("This file seems to be empty.");
    const size = video ? sizeOf(video) : { width: 0, height: 0 };
    const rate = video ? (await video.computePacketStats(120)).averagePacketRate : 0;
    const fps = Number.isFinite(rate) && rate > 1 ? Math.min(120, rate) : 30;
    const hears = !!audio && (await audio.canDecode());
    return { file, input, duration, video, audio: hears ? audio : null, lostSound: !!audio && !hears, ...size, fps, bitrate: (file.size * 8) / duration };
  } catch (e) {
    input.dispose();
    throw e instanceof Error && !/^[A-Z][a-z]+Error$/.test(e.name) ? e : new Error("This file couldn't be opened. It may be damaged, or in a format this browser can't read.");
  }
}

export type Job = {
  /** 0 to 1. */
  onProgress?: (done: number) => void;
  signal?: AbortSignal;
};

/** Thrown when the visitor presses Stop. */
export class Stopped extends Error {
  constructor() {
    super("Stopped.");
    this.name = "Stopped";
  }
}

async function run(options: Omit<ConversionOptions, "output">, output: Output<Mp4OutputFormat | Mp3OutputFormat, BufferTarget>, job: Job, type: string): Promise<Blob> {
  const conversion = await Conversion.init({ ...options, output, showWarnings: false });
  if (!conversion.isValid) {
    const why = conversion.discardedTracks.map((t) => t.reason).join(", ");
    throw new Error(why.includes("codec") ? "This browser can't make this kind of file." : "This file couldn't be converted.");
  }
  if (job.onProgress) conversion.onProgress = (p) => job.onProgress!(p);
  const stop = () => void conversion.cancel();
  job.signal?.addEventListener("abort", stop);
  try {
    if (job.signal?.aborted) throw new Stopped();
    await conversion.execute();
  } catch (e) {
    if (e instanceof ConversionCanceledError || job.signal?.aborted) throw new Stopped();
    throw new Error(/memory|allocat/i.test(String(e)) ? "Your device ran out of memory. Try a shorter part, or a lower resolution." : "Something went wrong while making the file.");
  } finally {
    job.signal?.removeEventListener("abort", stop);
  }
  return new Blob([output.target.buffer!], { type });
}

const mp4 = () => new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });

/** AAC plays everywhere. Firefox can't make it, so it gets Opus, which most players also open. */
async function audioCodec(): Promise<"aac" | "opus"> {
  return (await canEncodeAudio("aac")) ? "aac" : "opus";
}

// ---- Size and quality ----

export const RESOLUTIONS = [2160, 1440, 1080, 720, 480, 360] as const;

/** The output size when the shorter side is at most `short` pixels. Encoders need even numbers. */
export function fitShortSide(width: number, height: number, short: number | null) {
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  const k = short ? Math.min(1, short / Math.min(width, height)) : 1;
  return { width: even(width * k), height: even(height * k) };
}

/** Bits per second of video that make the whole file about `bytes` long. A little is kept back for the container. */
export function bitrateFor(bytes: number, seconds: number, audioBitrate: number) {
  const total = (bytes * 8 * 0.95) / seconds;
  return Math.round(total - audioBitrate);
}

/** Below this, video turns to mush at any size, so a smaller resolution is the better choice. */
export const MIN_VIDEO_BITRATE = 150_000;

export type QualityLevel = "smaller" | "balanced" | "better";
const LEVELS: Record<QualityLevel, "low" | "medium" | "high"> = { smaller: "low", balanced: "medium", better: "high" };

export type CompressOptions = Job & {
  /** Shorter side in pixels, or null to keep it. */
  short: number | null;
  /** Aim for this many bytes. When null, `level` is used. */
  targetBytes: number | null;
  level: QualityLevel;
  keepSound: boolean;
  /** Told when a try came out too big and a smaller one starts. */
  onRetry?: (attempt: number) => void;
};

export type Compressed = {
  blob: Blob;
  width: number;
  height: number;
  /** False when even the smallest try was bigger than the target. */
  fits: boolean;
  /** False when the original was already as small, so there's no reason to use the new file. */
  smaller: boolean;
};

export const AUDIO_BITRATE = 96_000;

/**
 * Encoders can't go below a certain bitrate for each picture size: asked for less, they make a bigger file.
 * This is the least, in bits per pixel per frame, that they reliably keep to. Measured with busy test footage.
 */
export const MIN_BITS_PER_PIXEL = 0.04;
const SMALLEST = 240;

/** The largest shorter side, up to `short`, that `bitrate` can fill without the encoder overshooting. */
export function shortSideFor(bitrate: number, width: number, height: number, fps: number, short: number | null) {
  const own = Math.min(width, height);
  const options = [own, ...RESOLUTIONS, SMALLEST].filter((r) => r <= (short ?? own) && r <= own).sort((a, b) => b - a);
  const ratio = Math.max(width, height) / own;
  for (const r of options) if (bitrate / (r * r * ratio * Math.min(fps, 30)) >= MIN_BITS_PER_PIXEL) return r;
  return options.at(-1) ?? SMALLEST;
}

const TRIES = 3;

export async function compress(m: Media, o: CompressOptions): Promise<Compressed> {
  const sound = o.keepSound && !!m.audio;
  if (!o.targetBytes) {
    const size = fitShortSide(m.width, m.height, o.short);
    const blob = await encode(m, o, size, null, sound, o);
    return { ...size, fits: true, smaller: blob.size < m.file.size, blob };
  }
  const target = o.targetBytes;
  if (m.file.size <= target) throw new Error("Your video is already smaller than that. Choose a smaller size.");
  let bitrate = bitrateFor(target, m.duration, sound ? AUDIO_BITRATE : 0);
  if (bitrate < MIN_VIDEO_BITRATE / 2) throw new Error("That size is too small for a video this long. Choose a larger size, or cut the video first.");
  let best: Compressed | null = null;
  let short = shortSideFor(bitrate, m.width, m.height, m.fps, o.short);
  for (let i = 0; i < TRIES; i++) {
    if (i) o.onRetry?.(i);
    const size = fitShortSide(m.width, m.height, short);
    const part: Job = { signal: o.signal, onProgress: o.onProgress && ((p) => o.onProgress!((i + p) / TRIES)) };
    const blob = await encode(m, o, size, Math.max(MIN_VIDEO_BITRATE, Math.round(bitrate)), sound, part);
    if (!best || blob.size < best.blob.size) best = { blob, ...size, fits: blob.size <= target, smaller: blob.size < m.file.size };
    if (blob.size <= target) break;
    bitrate = Math.round(bitrate * (target / blob.size) * 0.92);
    // A near miss only needs a lower bitrate. A big one means the encoder can't go that low at this picture size.
    if (blob.size > target * 1.25) short = shortSideFor(bitrate, m.width, m.height, m.fps, o.short);
  }
  o.onProgress?.(1);
  return best!;
}

async function encode(m: Media, o: CompressOptions, { width, height }: { width: number; height: number }, videoBitrate: number | null, sound: boolean, job: Job) {
  return run(
    {
      input: m.input,
      tracks: "primary",
      video: {
        codec: "avc",
        width,
        height,
        fit: "fill",
        // 60 frames a second doubles the size for little gain in a shared clip.
        frameRate: m.fps > 31 ? 30 : undefined,
        quality: videoBitrate ? new Quality({ bitrate: videoBitrate }) : new Quality(LEVELS[o.level]),
        forceTranscode: true,
      },
      audio: sound ? { codec: await audioCodec(), quality: new Quality({ bitrate: AUDIO_BITRATE }), forceTranscode: true } : { discard: true },
      tags: {},
    },
    mp4(),
    job,
    "video/mp4",
  );
}

// ---- Cutting ----

export type CutOptions = Job & {
  start: number;
  end: number;
  /** Keep the part between start and end, or remove it and keep the rest. */
  mode: "keep" | "remove";
  /**
   * Only for "keep", and only when canCopy() says so. Copies the video as it is, which is fast and loses nothing.
   * A copy can only begin on a key frame, so up to a few seconds from before the start stay inside the file.
   * Players skip them, but they can be recovered.
   */
  fast?: boolean;
};

/** Whether the picture can go into an MP4 unchanged and still play nearly everywhere. */
export const canCopy = (m: Media) => m.video?.codec === "avc" || m.video?.codec === "hevc";

/** Where a moment of the original lands after a section is removed, or null if it's in the removed part. */
export function shiftAfterRemoving(t: number, start: number, end: number): number | null {
  if (t < start) return t;
  if (t < end) return null;
  return t - (end - start);
}

export async function cut(m: Media, o: CutOptions): Promise<Blob> {
  const start = Math.max(0, Math.min(o.start, o.end));
  const end = Math.min(m.duration, Math.max(o.start, o.end));
  if (end - start < 0.05) throw new Error("Choose a part that's longer than that.");
  const fast = !!o.fast && canCopy(m);
  // A quick cut leaves AAC sound alone, even in a browser that couldn't make AAC itself.
  const audio = m.audio ? { codec: fast && m.audio.codec === "aac" ? ("aac" as const) : await audioCodec() } : { discard: true };
  if (o.mode === "keep")
    return run(
      {
        input: m.input,
        tracks: "primary",
        trim: { start, end },
        video: fast ? {} : { codec: "avc", quality: new Quality("high"), forceTranscode: true },
        audio: fast || !m.audio ? audio : { ...audio, forceTranscode: true },
        copy: fast ? { boundaryPolicy: "expand" } : false,
        tags: {},
      },
      mp4(),
      o,
      "video/mp4",
    );
  if (start <= 0.01 && end >= m.duration - 0.01) throw new Error("That would remove the whole video.");
  return run(
    {
      input: m.input,
      tracks: "primary",
      copy: false,
      // Without this the original's tags are kept, and phones put the location there.
      tags: {},
      video: {
        codec: "avc",
        quality: new Quality("high"),
        process: (s) => {
          const t = shiftAfterRemoving(s.timestamp, start, end);
          if (t === null) return null;
          s.setTimestamp(t);
          return s;
        },
      },
      audio: {
        ...audio,
        process: (s) => {
          // Audio comes in short blocks, so trim the one that straddles each edge to the sample.
          const from = s.timestamp;
          const to = from + s.duration;
          if (to <= start) return s;
          if (from >= end) {
            s.setTimestamp(from - (end - start));
            return s;
          }
          const parts = [];
          const rate = s.sampleRate;
          if (from < start) parts.push(s.trim(0, Math.round((start - from) * rate)));
          if (to > end) {
            const tail = s.trim(Math.round((end - from) * rate));
            tail.setTimestamp(start);
            parts.push(tail);
          }
          return parts.length ? parts : null;
        },
      },
    },
    mp4(),
    o,
    "video/mp4",
  );
}

// ---- Sound ----

let mp3Ready: Promise<void> | null = null;
/** Most browsers can't make MP3s, so a small encoder is fetched the first time it's needed. */
const loadMp3 = () =>
  (mp3Ready ??= (async () => {
    if (await canEncodeAudio("mp3")) return;
    const { registerMp3Encoder } = await import("@mediabunny/mp3-encoder");
    registerMp3Encoder();
  })().catch((e) => {
    mp3Ready = null;
    throw e;
  }));

export const MP3_BITRATES = [128, 192, 256, 320] as const;

export type Mp3Options = Job & { kbps: number; start?: number; end?: number };

export async function toMp3(m: Media, o: Mp3Options): Promise<Blob> {
  if (!m.audio) throw new Error("This video has no sound.");
  try {
    await loadMp3();
  } catch {
    throw new Error("The MP3 maker couldn't be downloaded. Check your connection and try again.");
  }
  const trim = o.start !== undefined || o.end !== undefined ? { start: o.start, end: o.end } : undefined;
  return run(
    { input: m.input, tracks: "primary", trim, video: { discard: true }, audio: { codec: "mp3", quality: new Quality({ bitrate: o.kbps * 1000 }), forceTranscode: true }, tags: {} },
    new Output({ format: new Mp3OutputFormat(), target: new BufferTarget() }),
    o,
    "audio/mpeg",
  );
}

// ---- Pictures ----

export type ImageType = "image/png" | "image/jpeg" | "image/webp";
export const IMAGE_EXT: Record<ImageType, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

const toBlob = (c: HTMLCanvasElement | OffscreenCanvas, type: ImageType) =>
  "convertToBlob" in c
    ? c.convertToBlob({ type, quality: 0.92 })
    : new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("The picture couldn't be saved."))), type, 0.92));

/** Full-size pictures of the frames shown at each time, in seconds. */
export async function* frameImages(m: Media, times: number[], type: ImageType, signal?: AbortSignal): AsyncGenerator<{ time: number; blob: Blob }> {
  if (!m.video) throw new Error("This file has no video in it.");
  const sink = new CanvasSink(m.video, { poolSize: 2 });
  const first = Math.max(0, await m.video.getFirstTimestamp());
  let i = 0;
  for await (const w of sink.canvasesAtTimestamps(times.map((t) => Math.max(first, t)))) {
    if (signal?.aborted) throw new Stopped();
    const time = times[i++]!;
    if (w) yield { time, blob: await toBlob(w.canvas, type) };
  }
}

/** Just inside a frame. Players and decoders can disagree about which frame is showing exactly on the edge. */
const INSIDE = 0.002;

/** A moment safely inside the frame shown at `t`, or inside the one before or after it. */
export async function frameTime(m: Media, t: number, move: -1 | 0 | 1 = 0): Promise<number> {
  if (!m.video) return t;
  const sink = new VideoSampleSink(m.video);
  const first = Math.max(0, await m.video.getFirstTimestamp());
  const s = await sink.getSample(Math.max(first, t));
  if (!s) return t;
  const { timestamp, duration } = s;
  s.close();
  if (move < 0) return Math.max(first, timestamp - INSIDE);
  if (move > 0) return timestamp + (duration || 1 / m.fps) + INSIDE;
  return Math.max(0, timestamp) + INSIDE;
}

/** Evenly spaced times from start to end, at most `limit` of them. */
export function timesEvery(start: number, end: number, step: number, limit: number) {
  const out: number[] = [];
  for (let t = start; t < end - 1e-6 && out.length < limit; t += step) out.push(Math.round(t * 1000) / 1000);
  return out;
}

// ---- GIF ----

/** Browsers play GIFs in steps of 1/100 s, so only these rates come out exact. */
export const GIF_RATES = [5, 10, 20] as const;
/** More frames than this makes a GIF too big to share, and can run out of memory. */
export const MAX_GIF_FRAMES = 600;

export type GifOptions = Job & { start: number; end: number; fps: number; width: number };

export const gifFrames = (o: { start: number; end: number; fps: number }) => Math.max(1, Math.ceil((o.end - o.start) * o.fps - 1e-6));

export async function toGif(m: Media, o: GifOptions): Promise<Blob> {
  if (!m.video) throw new Error("This file has no video in it.");
  if (gifFrames(o) > MAX_GIF_FRAMES) throw new Error("That's too long for a GIF. Choose a shorter part, or fewer frames a second.");
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const { width, height } = fitShortSide(m.width, m.height, null);
  const k = Math.min(1, o.width / width);
  const w = Math.max(2, Math.round(width * k));
  const h = Math.max(2, Math.round(height * k));
  const sink = new CanvasSink(m.video, { width: w, height: h, fit: "fill", poolSize: 1 });
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const first = Math.max(0, await m.video.getFirstTimestamp());
  const times = timesEvery(o.start, o.end, 1 / o.fps, MAX_GIF_FRAMES);
  const gif = GIFEncoder();
  const delay = Math.round(1000 / o.fps);
  let i = 0;
  for await (const frame of sink.canvasesAtTimestamps(times.map((t) => Math.max(first, t)))) {
    if (o.signal?.aborted) throw new Stopped();
    if (frame) {
      ctx.drawImage(frame.canvas, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      const palette = quantize(data, 256);
      gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay });
    }
    o.onProgress?.(++i / times.length);
    // Lets the page redraw between frames.
    if (i % 4 === 0) await new Promise((r) => setTimeout(r));
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
}

/** Small pictures from across the video, for a timeline. */
export async function* filmstrip(m: Media, count: number, height: number): AsyncGenerator<string> {
  if (!m.video) return;
  const sink = new CanvasSink(m.video, { height, poolSize: 1 });
  const first = Math.max(0, await m.video.getFirstTimestamp());
  const times = Array.from({ length: count }, (_, i) => Math.max(first, ((i + 0.5) / count) * m.duration));
  for await (const w of sink.canvasesAtTimestamps(times)) if (w) yield URL.createObjectURL(await toBlob(w.canvas, "image/jpeg"));
}

// ---- Times ----

/** 65.3 -> "1:05.3" */
export function formatTime(seconds: number, digits: 0 | 1 | 2 = 1) {
  const unit = 10 ** digits;
  const all = Math.round(Math.max(0, seconds) * unit);
  const whole = Math.floor(all / unit);
  const h = Math.floor(whole / 3600);
  const min = Math.floor(whole / 60) % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return `${h ? `${h}:${two(min)}` : min}:${two(whole % 60)}${digits ? `.${String(all % unit).padStart(digits, "0")}` : ""}`;
}

/** "1:05.3", "65.3" or "1:02:03" in seconds, or null when it isn't a time. */
export function parseTime(text: string): number | null {
  const parts = text.trim().replace(",", ".").split(":");
  if (parts.length > 3 || !parts.every((p, i) => (i === parts.length - 1 ? /^\d+(\.\d*)?$|^\.\d+$/ : /^\d+$/).test(p))) return null;
  return parts.reduce((sum, p) => sum * 60 + Number(p), 0);
}
