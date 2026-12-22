import { useEffect, useRef, useState, type ReactNode } from "react";
import { DevicePicker } from "@devsam/ui/react/recording";
import { useBlobUrl } from "@devsam/ui/react/video";
import { deviceProblem, levelMeter, loudness, openMic, stopAll } from "@devsam/ui/lib/capture";

/** Louder than this counts as hearing someone. */
const HEARD = 0.03;
const CLIP_SECONDS = 5;

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card min-w-0 space-y-4 p-4">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Problem({ text }: { text: string }) {
  return text ? (
    <p className="text-sm font-semibold text-danger" role="alert">
      {text}
    </p>
  ) : null;
}

const unsupported = () => ("mediaDevices" in navigator ? "" : "This browser can't use cameras or microphones on websites.");

function CameraTest() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [id, setId] = useState("");
  const [mirror, setMirror] = useState(true);
  const [facts, setFacts] = useState<{ size: string; fps: number; dark: boolean } | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  // Counts requests, so a slow camera that answers after Stop is let go.
  const wanted = useRef(0);

  const stop = () => {
    wanted.current++;
    setAsking(false);
    setStream(null);
  };
  const start = async (device: string) => {
    const none = unsupported();
    if (none) return setError(none);
    stop();
    const mine = wanted.current;
    setAsking(true);
    setError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: device ? { exact: device } : undefined, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (wanted.current !== mine) return stopAll(s);
      setStream(s);
      setId(s.getVideoTracks()[0]?.getSettings().deviceId ?? device);
    } catch (e) {
      if (wanted.current === mine) setError(deviceProblem(e, "camera"));
    }
    if (wanted.current === mine) setAsking(false);
  };
  useEffect(() => () => void wanted.current++, []);

  useEffect(() => {
    if (!stream) return;
    const v = video.current!;
    v.srcObject = stream;
    void v.play().catch(() => {});
    const small = document.createElement("canvas");
    small.width = 32;
    small.height = 18;
    const g = small.getContext("2d", { willReadFrequently: true })!;
    let frames = v.getVideoPlaybackQuality?.().totalVideoFrames ?? 0;
    let last = performance.now();
    const timer = setInterval(() => {
      if (!v.videoWidth) return;
      g.drawImage(v, 0, 0, 32, 18);
      const { data } = g.getImageData(0, 0, 32, 18);
      let brightest = 0;
      for (let i = 0; i < data.length; i += 4) brightest = Math.max(brightest, data[i]!, data[i + 1]!, data[i + 2]!);
      const total = v.getVideoPlaybackQuality?.().totalVideoFrames ?? 0;
      const now = performance.now();
      setFacts({ size: `${v.videoWidth} × ${v.videoHeight}`, fps: Math.round(((total - frames) * 1000) / (now - last)), dark: brightest < 24 });
      frames = total;
      last = now;
    }, 1000);
    const lost = () => {
      setStream(null);
      setError("The camera stopped. It may have been unplugged, or another app took it.");
    };
    stream.getVideoTracks()[0]?.addEventListener("ended", lost);
    return () => {
      clearInterval(timer);
      setFacts(null);
      stopAll(stream);
    };
  }, [stream]);

  return (
    <Card title="Camera">
      {stream ? (
        <>
          <video ref={video} muted playsInline className={`block aspect-video w-full rounded-xl border-[2.5px] border-ink bg-[#111] object-contain ${mirror ? "-scale-x-100" : ""}`} aria-label="Your camera" />
          <p className="text-sm font-semibold" role="status">
            {!facts ? "Starting…" : facts.dark ? "The camera is on, but the picture is black. Check for a cover or a shutter over the lens." : `Your camera works: ${facts.size}${facts.fps ? `, ${facts.fps} frames a second` : ""}.`}
          </p>
          <DevicePicker kind="videoinput" label="Camera" value={id} onChange={(d) => void start(d)} refresh={stream} />
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /> Show it like a mirror
          </label>
          <button type="button" className="btn btn-sm" onClick={stop}>
            Turn off camera
          </button>
        </>
      ) : (
        <button type="button" className="btn btn-primary" disabled={asking} onClick={() => void start(id)}>
          {asking ? "Waiting for the camera…" : "Test camera"}
        </button>
      )}
      <Problem text={error} />
    </Card>
  );
}

function MicTest() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [id, setId] = useState("");
  const [level, setLevel] = useState(0);
  const [heard, setHeard] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [clip, setClip] = useState<Blob | null>(null);
  const url = useBlobUrl(clip);
  const wanted = useRef(0);
  const recorder = useRef<MediaRecorder | null>(null);

  const stop = () => {
    wanted.current++;
    setAsking(false);
    setStream(null);
  };
  const start = async (device: string) => {
    const none = unsupported();
    if (none) return setError(none);
    stop();
    const mine = wanted.current;
    setAsking(true);
    setError("");
    setClip(null);
    try {
      const s = await openMic(device, true);
      if (wanted.current !== mine) return stopAll(s);
      setStream(s);
      setId(s.getAudioTracks()[0]?.getSettings().deviceId ?? device);
    } catch (e) {
      if (wanted.current === mine) setError(deviceProblem(e, "microphone"));
    }
    if (wanted.current === mine) setAsking(false);
  };
  useEffect(() => () => void wanted.current++, []);

  useEffect(() => {
    if (!stream) return;
    const meter = levelMeter(stream);
    const began = performance.now();
    let any = false;
    const timer = setInterval(() => {
      const l = meter.read();
      if (l > HEARD) {
        any = true;
        setHeard(true);
      }
      setQuiet(!any && performance.now() - began > 5000);
      setLevel((old) => Math.max(loudness(l), old - 0.05));
    }, 60);
    const lost = () => {
      setStream(null);
      setError("The microphone stopped. It may have been unplugged.");
    };
    stream.getAudioTracks()[0]?.addEventListener("ended", lost);
    return () => {
      clearInterval(timer);
      meter.close();
      if (recorder.current?.state === "recording") recorder.current.stop();
      stopAll(stream);
      setLevel(0);
      setHeard(false);
      setQuiet(false);
    };
  }, [stream]);

  const record = () => {
    if (!stream) return;
    let r: MediaRecorder;
    try {
      r = new MediaRecorder(stream);
      r.start();
    } catch {
      return setError("This browser can't record a test clip, but the bar above still shows whether it hears you.");
    }
    recorder.current = r;
    setClip(null);
    setLeft(CLIP_SECONDS);
    const pieces: Blob[] = [];
    let n = CLIP_SECONDS;
    const count = setInterval(() => {
      setLeft(--n);
      if (n <= 0 && r.state === "recording") r.stop();
    }, 1000);
    r.ondataavailable = (e) => pieces.push(e.data);
    r.onstop = () => {
      clearInterval(count);
      setLeft(null);
      setClip(new Blob(pieces, { type: r.mimeType }));
    };
  };

  return (
    <Card title="Microphone">
      {stream ? (
        <>
          <div className="h-6 overflow-hidden rounded-full border-[2.5px] border-ink bg-sunken" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}>
            <div className="h-full bg-yellow" style={{ width: `${level * 100}%` }} />
          </div>
          <p className="text-sm font-semibold" role="status">
            {heard ? "Your microphone works. It can hear you." : quiet ? "We can't hear you. Check that the microphone isn't muted, or choose another one." : "Say something. The bar should move."}
          </p>
          <DevicePicker kind="audioinput" label="Microphone" value={id} onChange={(d) => void start(d)} refresh={stream} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm" disabled={left !== null} onClick={record}>
              {left !== null ? `Recording… ${left}` : `Record ${CLIP_SECONDS} seconds and listen`}
            </button>
            <button type="button" className="btn btn-sm" onClick={stop}>
              Turn off microphone
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="btn btn-primary" disabled={asking} onClick={() => void start(id)}>
          {asking ? "Waiting for the microphone…" : "Test microphone"}
        </button>
      )}
      {clip && <audio src={url || undefined} controls autoPlay className="w-full" aria-label="Your test clip" />}
      <Problem text={error} />
    </Card>
  );
}

function SpeakerTest() {
  const [on, setOn] = useState<"left" | "right" | "both" | null>(null);
  const [error, setError] = useState("");
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => () => void ctx.current?.close(), []);
  const play = async (side: "left" | "right" | "both") => {
    setError("");
    try {
      const c = (ctx.current ??= new AudioContext());
      await c.resume();
      const pan = new StereoPannerNode(c, { pan: { left: -1, both: 0, right: 1 }[side] });
      const loud = new GainNode(c, { gain: 0 });
      pan.connect(loud).connect(c.destination);
      const from = c.currentTime + 0.05;
      // Two soft notes, eased in and out so they don't click.
      [523.25, 659.25].forEach((frequency, i) => {
        const note = new OscillatorNode(c, { frequency });
        note.connect(pan);
        const t = from + i * 0.5;
        loud.gain.setValueAtTime(0, t);
        loud.gain.linearRampToValueAtTime(0.25, t + 0.03);
        loud.gain.setValueAtTime(0.25, t + 0.4);
        loud.gain.linearRampToValueAtTime(0, t + 0.48);
        note.start(t);
        note.stop(t + 0.5);
        if (i) note.onended = () => setOn(null);
      });
      setOn(side);
    } catch {
      setError("This browser couldn't play the test sound.");
    }
  };
  return (
    <Card title="Speakers">
      <p className="text-sm">Play two notes on one side, then the other. With headphones on, you can tell whether they're the right way round.</p>
      <div className="flex flex-wrap gap-2">
        {(["left", "both", "right"] as const).map((s) => (
          <button key={s} type="button" className="btn btn-sm" disabled={!!on} onClick={() => void play(s)}>
            {{ left: "Left", both: "Both", right: "Right" }[s]}
          </button>
        ))}
      </div>
      <p className="text-sm text-subtle">Can't hear it? Check the volume, and which speaker your device is using.</p>
      <Problem text={error} />
    </Card>
  );
}

export default function DeviceTest() {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <CameraTest />
      <div className="min-w-0 space-y-5">
        <MicTest />
        <SpeakerTest />
      </div>
    </div>
  );
}
