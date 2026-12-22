// Microphones, cameras and the screen, for the recorders and the webcam test. Nothing here is sent anywhere.
import { MediaStreamAudioTrackSource, MediaStreamVideoTrackSource, Mp4OutputFormat, Output, Quality, StreamTarget, WebMOutputFormat, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, type StreamTargetChunk } from "mediabunny";

export type Device = "microphone" | "camera" | "screen";

/** What to tell someone when a device doesn't start. */
export function deviceProblem(e: unknown, device: Device): string {
  const name = e instanceof Error || e instanceof DOMException ? e.name : "";
  if (device === "screen") {
    if (name === "NotAllowedError") return "Nothing was shared, so nothing was recorded. If you did choose a screen, your computer may be blocking this browser from recording it. Check its screen recording permission.";
    return "The screen couldn't be recorded. Try again, or choose another window.";
  }
  if (name === "NotAllowedError") return `This page isn't allowed to use your ${device}. Press the icon beside the web address, allow the ${device}, and try again. If that doesn't help, check your device's own privacy settings.`;
  if (name === "NotFoundError" || name === "OverconstrainedError") return `No ${device} was found. Check that it's plugged in or switched on.`;
  if (name === "NotReadableError" || name === "AbortError") return `Your ${device} is there, but it won't start. Another app may be using it. Close other apps that use it, and try again.`;
  return `Your ${device} couldn't be started.`;
}

export const stopAll = (s: MediaStream | null | undefined) => s?.getTracks().forEach((t) => t.stop());

/** Devices of one kind. Browsers hide their names until one has been allowed. */
export async function devicesOf(kind: "audioinput" | "videoinput"): Promise<{ id: string; name: string }[]> {
  const all = (await navigator.mediaDevices?.enumerateDevices?.()) ?? [];
  return all.filter((d) => d.kind === kind && d.deviceId && d.label).map((d) => ({ id: d.deviceId, name: d.label }));
}

export const openMic = (id: string, clean: boolean) =>
  navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean } });

/** Reads how loud a stream is right now, from 0 to 1. */
export function levelMeter(stream: MediaStream): { read: () => number; close: () => void } {
  const ctx = new AudioContext();
  void ctx.resume();
  const node = ctx.createAnalyser();
  node.fftSize = 2048;
  ctx.createMediaStreamSource(stream).connect(node);
  const data = new Float32Array(node.fftSize);
  return {
    read: () => {
      node.getFloatTimeDomainData(data);
      let top = 0;
      for (const v of data) top = Math.max(top, Math.abs(v));
      return Math.min(1, top);
    },
    close: () => void ctx.close(),
  };
}

/** A level as it sounds to people: 0 at -60 dB, 1 at full volume. */
export const loudness = (level: number) => (level <= 0.001 ? 0 : Math.min(1, 1 + Math.log10(level) / 3));

/** Stops a phone or laptop from sleeping. Call the result to let it sleep again. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let over = false;
  const ask = async () => {
    if (over || document.visibilityState !== "visible") return;
    try {
      lock = await navigator.wakeLock.request("screen");
      if (over) void lock.release();
    } catch {}
  };
  // The browser drops it whenever the page is hidden.
  document.addEventListener("visibilitychange", ask);
  void ask();
  return () => {
    over = true;
    document.removeEventListener("visibilitychange", ask);
    void lock?.release().catch(() => {});
  };
}

/** "Recording 2026-12-22 15.30" */
export function stampedName(what: string, d = new Date()) {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${what} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}`;
}

/** Counts recorded time, leaving out pauses. Uses the clock, because timers slow down in background tabs. */
export function stopwatch(now = () => performance.now()) {
  let before = 0;
  let since: number | null = now();
  return {
    pause: () => {
      if (since !== null) before += now() - since;
      since = null;
    },
    resume: () => {
      since ??= now();
    },
    seconds: () => (before + (since === null ? 0 : now() - since)) / 1000,
  };
}

/** Writes a file as it's recorded, in pieces the browser can move to disk, so an hour of video doesn't fill the memory. */
export class BlobWriter {
  private parts: Blob[] = [];
  private size = 0;
  private patches: { at: number; data: Uint8Array<ArrayBuffer> }[] = [];

  write({ position, data }: { position: number; data: Uint8Array<ArrayBuffer> }) {
    // Files are written in order, apart from a few numbers near the start that are only known at the end.
    if (position === this.size) {
      this.parts.push(new Blob([data]));
      this.size += data.length;
    } else {
      const inside = Math.max(0, Math.min(data.length, this.size - position));
      if (inside) this.patches.push({ at: position, data: data.slice(0, inside) });
      if (inside < data.length) {
        if (position + inside !== this.size) throw new Error("There's a gap in the file.");
        this.parts.push(new Blob([data.slice(inside)]));
        this.size += data.length - inside;
      }
    }
  }

  finish(type: string): Blob {
    let b = new Blob(this.parts);
    for (const { at, data } of this.patches) b = new Blob([b.slice(0, at), data, b.slice(at + data.length)]);
    return new Blob([b], { type });
  }
}

// ---- Screen ----

export const SCREEN_SIZES = {
  small: { height: 720, bitrate: 2_000_000 },
  normal: { height: 1080, bitrate: 4_000_000 },
  // Encoders for ordinary video stop a little above 4K.
  full: { height: 2160, bitrate: 8_000_000 },
} as const;
export type ScreenSize = keyof typeof SCREEN_SIZES;

export type ScreenProblem = "none" | "no-share" | "no-encoder";
export function screenSupport(): ScreenProblem {
  if (!navigator.mediaDevices || !("getDisplayMedia" in navigator.mediaDevices)) return "no-share";
  return "VideoEncoder" in window ? "none" : "no-encoder";
}

/** Only Chrome, Edge and browsers built on them can record what the computer plays. */
export const hearsComputer = () => "suppressLocalAudioPlayback" in (navigator.mediaDevices?.getSupportedConstraints() ?? {});

export type ScreenRecording = {
  /** What was chosen in the browser's window, when it says. */
  what: "screen" | "window" | "tab" | null;
  computerSound: boolean;
  micSound: boolean;
  pause: () => void;
  resume: () => void;
  seconds: () => number;
  /** Ends the recording and gives the file. */
  finish: () => Promise<{ blob: Blob; ext: "mp4" | "webm" }>;
  /** Ends it and throws it away. */
  discard: () => void;
};

export type ScreenOptions = {
  size: ScreenSize;
  computer: boolean;
  /** A microphone's id, "" for the usual one, or null for none. */
  mic: string | null;
  /** Called when sharing ends from outside the page, or recording fails. What was recorded can still be finished. */
  onEnd: (problem: string | null) => void;
};

/** Must be called straight from a click, or the browser refuses. Throws a message that's fit to show. */
export async function recordScreen(o: ScreenOptions): Promise<ScreenRecording> {
  const { height, bitrate } = SCREEN_SIZES[o.size];
  let screen: MediaStream | null = null;
  let mic: MediaStream | null = null;
  let mixer: AudioContext | null = null;
  const letGo = () => {
    stopAll(screen);
    stopAll(mic);
    void mixer?.close().catch(() => {});
    mixer = null;
  };
  try {
    try {
      screen = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 30 }, width: { max: (height * 16) / 9 }, height: { max: height } },
        // The cleaning meant for voices would spoil music and films.
        audio: o.computer ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false,
        ...({ systemAudio: "include", windowAudio: "system", surfaceSwitching: "include" } as object),
      });
    } catch (e) {
      throw new Error(deviceProblem(e, "screen"));
    }
    if (o.mic !== null)
      try {
        mic = await openMic(o.mic, true);
      } catch (e) {
        throw new Error(deviceProblem(e, "microphone"));
      }
    const picture = screen.getVideoTracks()[0]!;
    const computerSound = screen.getAudioTracks().length > 0;

    const { width: w = 1280, height: h = 720 } = picture.getSettings();
    const video = await getFirstEncodableVideoCodec(["avc", "vp9", "vp8"], { width: w + (w % 2), height: h + (h % 2) });
    if (!video) throw new Error("This browser can't make videos. Use a recent version of Chrome or Edge.");
    const mp4 = video === "avc";
    let sound: "aac" | "opus" | null = null;
    if (computerSound || mic) {
      sound = (await getFirstEncodableAudioCodec(mp4 ? ["aac", "opus"] : ["opus"])) as typeof sound;
      if (!sound) throw new Error("This browser can't record sound with the screen. Turn both sounds off, or use Chrome or Edge.");
    }

    const file = new BlobWriter();
    const output = new Output({
      format: mp4 ? new Mp4OutputFormat({ fastStart: false }) : new WebMOutputFormat(),
      target: new StreamTarget(new WritableStream<StreamTargetChunk>({ write: (c) => file.write(c) }), { chunked: true, chunkSize: 4 << 20 }),
    });
    const sources: (MediaStreamVideoTrackSource | MediaStreamAudioTrackSource)[] = [];
    const v = new MediaStreamVideoTrackSource(picture as MediaStreamVideoTrack, {
      codec: video,
      quality: new Quality({ bitrate }),
      latencyMode: "realtime",
      // Someone may resize the window that's being recorded. The browsers' own recorders freeze or stretch the picture then.
      sizeChangeBehavior: "contain",
    });
    output.addVideoTrack(v);
    sources.push(v);
    if (sound) {
      // At the device's own rate, because Firefox refuses to connect a stream to a context with another one.
      mixer = new AudioContext();
      void mixer.resume();
      const mix = mixer.createMediaStreamDestination();
      for (const s of [computerSound ? new MediaStream(screen.getAudioTracks()) : null, mic]) if (s) mixer.createMediaStreamSource(s).connect(mix);
      const a = new MediaStreamAudioTrackSource(mix.stream.getAudioTracks()[0]! as MediaStreamAudioTrack, { codec: sound, quality: new Quality({ bitrate: 128_000 }), transform: { sampleRate: 48000 } });
      output.addAudioTrack(a);
      sources.push(a);
    }

    let over = false;
    const end = (problem: string | null) => {
      if (over) return;
      over = true;
      o.onEnd(problem);
    };
    for (const s of sources) s.errorPromise.catch(() => end("The recording stopped early because something went wrong. Here's what was saved."));
    picture.addEventListener("ended", () => end(null));
    await output.start();
    const clock = stopwatch();
    if (picture.readyState === "ended") throw new Error("Sharing stopped before the recording began.");
    const surface = (picture.getSettings() as { displaySurface?: string }).displaySurface;
    return {
      what: surface === "monitor" ? "screen" : surface === "window" ? "window" : surface === "browser" ? "tab" : null,
      computerSound,
      micSound: !!mic,
      seconds: clock.seconds,
      pause: () => {
        clock.pause();
        sources.forEach((s) => s.pause());
      },
      resume: () => {
        clock.resume();
        sources.forEach((s) => s.resume());
      },
      finish: async () => {
        over = true;
        clock.pause();
        try {
          await output.finalize();
          return { blob: file.finish(mp4 ? "video/mp4" : "video/webm"), ext: mp4 ? "mp4" : "webm" };
        } catch {
          throw new Error("The recording couldn't be finished. Your device may have run out of memory.");
        } finally {
          letGo();
        }
      },
      discard: () => {
        over = true;
        void output.cancel().catch(() => {});
        letGo();
      },
    };
  } catch (e) {
    letGo();
    throw e;
  }
}
