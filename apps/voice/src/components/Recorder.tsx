import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { DevicePicker, useClock, useLeaveWarning } from "@devsam/ui/react/recording";
import { SoundEditor, Wave } from "@devsam/ui/react/sound";
import { deviceProblem, keepAwake, levelMeter, loudness, openMic, stampedName, stopAll, stopwatch } from "@devsam/ui/lib/capture";
import { downloadBlob } from "@devsam/ui/lib/files";
import { withLength } from "@devsam/ui/lib/sound";
import { formatTime, loadMp3 } from "@devsam/ui/lib/video";

const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
/** Bars across the live picture, and how often one is added. */
const LIVE = 160;
const EVERY = 60;
/** Quieter than this for the whole of the first seconds means the wrong or a muted microphone. */
const SILENCE = 0.004;

type Live = { seconds: () => number; pause: () => void; resume: () => void; stop: () => void; discard: () => void };

export default function Recorder() {
  const [state, setState] = useState<"idle" | "asking" | "on" | "paused" | "ending">("idle");
  const [error, setError] = useState("");
  const [mic, setMic] = useState("");
  const [clean, setClean] = useState(true);
  const [levels, setLevels] = useState<number[]>([]);
  const [silent, setSilent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [saved, setSaved] = useState(false);
  const [ask, setAsk] = useState(false);
  const [allowed, setAllowed] = useState(0);
  const [clock, setClock] = useState<(() => number) | null>(null);
  const live = useRef<Live | null>(null);
  const seconds = useClock(clock);
  useLeaveWarning(state === "on" || state === "paused" || state === "ending" || (!!file && !saved));
  useEffect(() => () => live.current?.discard(), []);

  const start = async () => {
    setState("asking");
    setError("");
    if (!("mediaDevices" in navigator) || !("MediaRecorder" in window)) {
      setState("idle");
      return setError("This browser can't record sound. Use a recent version of Chrome, Edge, Firefox or Safari.");
    }
    let stream: MediaStream;
    try {
      stream = await openMic(mic, clean);
    } catch (e) {
      setState("idle");
      return setError(deviceProblem(e, "microphone"));
    }
    setAllowed((n) => n + 1);
    // Fetched now, so the MP3 can still be made if the connection drops while recording.
    void loadMp3().catch(() => {});
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 192_000 });
      rec.start(1000);
    } catch {
      stopAll(stream);
      setState("idle");
      return setError("Recording couldn't start. Try another browser.");
    }
    const meter = levelMeter(stream);
    const sleepAgain = keepAwake();
    const time = stopwatch();
    const pieces: Blob[] = [];
    let bars: number[] = [];
    let loudest = 0;
    let dropped = false;
    const timer = setInterval(() => {
      if (rec.state !== "recording") return;
      const l = meter.read();
      loudest = Math.max(loudest, l);
      bars = [...bars.slice(1 - LIVE), loudness(l)];
      setLevels(bars);
      setSilent(time.seconds() > 3 && loudest < SILENCE);
    }, EVERY);
    const tidy = () => {
      clearInterval(timer);
      meter.close();
      sleepAgain();
      stopAll(stream);
      live.current = null;
      setClock(null);
      setLevels([]);
      setSilent(false);
    };
    rec.ondataavailable = (e) => e.data.size && pieces.push(e.data);
    rec.onstop = async () => {
      tidy();
      if (dropped) return;
      const raw = new Blob(pieces, { type: rec.mimeType || type || "audio/webm" });
      if (!raw.size) {
        setState("idle");
        return setError("Nothing was recorded. Check your microphone and try again.");
      }
      const whole = await withLength(raw);
      const ext = whole.type.includes("mp4") ? "m4a" : whole.type.includes("ogg") ? "ogg" : "webm";
      setSaved(false);
      setFile(new File([whole], `${stampedName("Recording")}.${ext}`, { type: whole.type }));
      setState("idle");
    };
    const stop = () => {
      if (rec.state === "inactive") return;
      setState("ending");
      time.pause();
      rec.stop();
    };
    // The microphone was unplugged, or its permission was taken away. Keep what there is.
    stream.getAudioTracks()[0]!.addEventListener("ended", stop);
    live.current = {
      seconds: time.seconds,
      stop,
      pause: () => {
        rec.pause();
        time.pause();
        setState("paused");
      },
      resume: () => {
        rec.resume();
        time.resume();
        setState("on");
      },
      discard: () => {
        dropped = true;
        if (rec.state !== "inactive") rec.stop();
      },
    };
    setClock(() => time.seconds);
    setState("on");
  };

  const again = () => {
    setAsk(false);
    setFile(null);
  };

  if (file)
    return (
      <>
        <SoundEditor
          file={file}
          closeLabel="New recording"
          onClose={() => (saved ? again() : setAsk(true))}
          onSaved={() => setSaved(true)}
          onBroken={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                downloadBlob(file, file.name);
                setSaved(true);
              }}
            >
              Download the recording as it is
            </button>
          }
        />
        <p className="mt-4 text-sm">
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              downloadBlob(file, file.name);
              setSaved(true);
            }}
          >
            Download the original recording
          </button>{" "}
          <span className="text-subtle">without converting it.</span>
        </p>
        <ConfirmDialog open={ask} title="Start again?" confirmLabel="Delete it" cancelLabel="Keep it" destructive onConfirm={again} onCancel={() => setAsk(false)}>
          You haven't downloaded this recording. Starting a new one deletes it.
        </ConfirmDialog>
      </>
    );

  const busy = state === "on" || state === "paused" || state === "ending";
  return (
    <div className="space-y-5">
      {busy ? (
        <>
          <div className="card space-y-4 p-4 text-center sm:p-6">
            <p className="flex items-center justify-center gap-2 text-sm font-bold" role="status">
              <span className={`inline-block size-3 rounded-full border-2 border-ink ${state === "on" ? "bg-danger" : "bg-elev"}`} aria-hidden="true" />
              {state === "on" ? "Recording" : state === "paused" ? "Paused" : "Finishing…"}
            </p>
            <p className="font-mono text-4xl font-bold sm:text-5xl">{formatTime(seconds, 0)}</p>
            <div className="h-24">
              <Wave levels={[...Array<number>(Math.max(0, LIVE - levels.length)).fill(0), ...levels]} />
            </div>
          </div>
          {silent && (
            <p className="card p-3 text-sm font-semibold" role="alert">
              We can't hear anything. Check that your microphone isn't muted, or stop and choose another one.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" disabled={state === "ending"} onClick={() => live.current?.stop()}>
              Stop
            </button>
            <button type="button" className="btn" disabled={state === "ending"} onClick={() => (state === "paused" ? live.current?.resume() : live.current?.pause())}>
              {state === "paused" ? "Carry on" : "Pause"}
            </button>
          </div>
        </>
      ) : (
        <>
          <DevicePicker kind="audioinput" label="Microphone" value={mic} onChange={setMic} refresh={allowed} />
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} /> Reduce background noise
          </label>
          <p className="text-xs text-subtle">Good for speech. Turn it off to record music or singing.</p>
          <button type="button" className="btn btn-primary" disabled={state === "asking"} onClick={() => void start()}>
            {state === "asking" ? "Waiting for the microphone…" : "Start recording"}
          </button>
          {error && (
            <p className="text-sm font-semibold text-danger" role="alert">
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
