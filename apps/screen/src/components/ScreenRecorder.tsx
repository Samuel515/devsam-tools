import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Select } from "@devsam/ui/react/form";
import { DevicePicker, useClock, useLeaveWarning } from "@devsam/ui/react/recording";
import { ResultCard, useBlobUrl } from "@devsam/ui/react/video";
import { hearsComputer, keepAwake, recordScreen, screenSupport, stampedName, type ScreenProblem, type ScreenRecording, type ScreenSize } from "@devsam/ui/lib/capture";
import { downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { formatTime } from "@devsam/ui/lib/video";

const SIZES: { value: ScreenSize; label: string }[] = [
  { value: "small", label: "Smaller file, up to 720p" },
  { value: "normal", label: "Clear, up to 1080p" },
  { value: "full", label: "Sharpest, up to 4K" },
];
/** The most a minute can take. A still screen takes far less. */
const PER_MINUTE: Record<ScreenSize, string> = { small: "16 MB", normal: "31 MB", full: "61 MB" };
const WHAT = { screen: "your whole screen", window: "one window", tab: "one tab" };

export default function ScreenRecorder() {
  const [support, setSupport] = useState<ScreenProblem | null>(null);
  const [hears, setHears] = useState(true);
  const [state, setState] = useState<"idle" | "asking" | "on" | "paused" | "ending">("idle");
  const [error, setError] = useState("");
  const [computer, setComputer] = useState(true);
  const [useMic, setUseMic] = useState(false);
  const [mic, setMic] = useState("");
  const [size, setSize] = useState<ScreenSize>("normal");
  const [live, setLive] = useState<ScreenRecording | null>(null);
  const [result, setResult] = useState<{ blob: Blob; name: string; seconds: number } | null>(null);
  const [saved, setSaved] = useState(false);
  const [ask, setAsk] = useState(false);
  const now = useRef<ScreenRecording | null>(null);
  const sleepAgain = useRef<() => void>(() => {});
  const seconds = useClock(live?.seconds ?? null);
  const out = useBlobUrl(result?.blob);
  useLeaveWarning(!!live || (!!result && !saved));

  useEffect(() => {
    setSupport(screenSupport());
    setHears(hearsComputer());
    return () => {
      now.current?.discard();
      sleepAgain.current();
    };
  }, []);

  const finish = async (problem: string | null = null) => {
    const r = now.current;
    if (!r) return;
    now.current = null;
    setState("ending");
    try {
      const { blob, ext } = await r.finish();
      setSaved(false);
      setResult({ blob, name: `${stampedName("Screen")}.${ext}`, seconds: r.seconds() });
      if (problem) setError(problem);
    } catch (e) {
      setError((e as Error).message);
    }
    sleepAgain.current();
    setLive(null);
    setState("idle");
  };

  const start = async () => {
    setState("asking");
    setError("");
    try {
      let early: { problem: string | null } | null = null;
      const r = await recordScreen({ size, computer: computer && hears, mic: useMic ? mic : null, onEnd: (p) => (now.current ? void finish(p) : (early = { problem: p })) });
      now.current = r;
      sleepAgain.current = keepAwake();
      setResult(null);
      setLive(r);
      setState("on");
      // Sharing can end in the moment before the recording is handed over.
      if (early) void finish((early as { problem: string | null }).problem);
    } catch (e) {
      setError((e as Error).message);
      setState("idle");
    }
  };

  if (support === "no-share")
    return (
      <p className="card p-4 font-semibold" role="alert">
        This browser doesn't let websites record the screen. Browsers on Android don't allow it. Open this page on a computer, or use your phone's own screen recorder.
      </p>
    );
  if (support === "no-encoder")
    return (
      <p className="card p-4 font-semibold" role="alert">
        This browser can't make videos. Use a recent version of Chrome, Edge, Firefox or Safari.
      </p>
    );

  if (live)
    return (
      <div className="space-y-5">
        <div className="card space-y-3 p-4 text-center sm:p-6">
          <p className="flex items-center justify-center gap-2 text-sm font-bold" role="status">
            <span className={`inline-block size-3 rounded-full border-2 border-ink ${state === "on" ? "bg-danger" : "bg-elev"}`} aria-hidden="true" />
            {state === "on" ? `Recording ${live.what ? WHAT[live.what] : "your screen"}` : state === "paused" ? "Paused" : "Finishing…"}
          </p>
          <p className="font-mono text-4xl font-bold sm:text-5xl">{formatTime(seconds, 0)}</p>
          <p className="text-sm">
            {live.computerSound && live.micSound ? "With computer sound and your microphone" : live.computerSound ? "With computer sound" : live.micSound ? "With your microphone" : "Without sound"}
          </p>
        </div>
        {computer && hears && !live.computerSound && (
          <p className="card p-3 text-sm font-semibold" role="alert">
            Computer sound isn't being recorded. To include it, start again and turn on the sound switch in the window where you choose what to share. On a Mac or Linux, that switch may only appear for tabs.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" disabled={state === "ending"} onClick={() => void finish()}>
            Stop
          </button>
          <button
            type="button"
            className="btn"
            disabled={state === "ending"}
            onClick={() => {
              if (state === "paused") live.resume();
              else live.pause();
              setState(state === "paused" ? "on" : "paused");
            }}
          >
            {state === "paused" ? "Carry on" : "Pause"}
          </button>
        </div>
        <p className="text-xs text-subtle">You can switch to other windows and minimise this one. Closing this tab ends the recording and loses it.</p>
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={computer && hears} disabled={!hears} onChange={(e) => setComputer(e.target.checked)} /> Computer sound
        </label>
        {!hears && <p className="text-xs text-subtle">This browser can't record what your computer plays. Chrome and Edge can.</p>}
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={useMic} onChange={(e) => setUseMic(e.target.checked)} /> Your microphone
        </label>
        {useMic && <DevicePicker kind="audioinput" label="Microphone" value={mic} onChange={setMic} refresh={result} />}
        {useMic && computer && hears && <p className="text-xs text-subtle">Wear headphones, or your microphone will pick up the computer's sound a second time.</p>}
      </div>
      <Select className="max-w-md" label="Picture" value={size} onChange={setSize} options={SIZES} />
      <p className="text-xs text-subtle">Up to about {PER_MINUTE[size]} a minute, and much less when little moves.</p>
      <button type="button" className="btn btn-primary" disabled={state === "asking" || !support} onClick={() => (result && !saved ? setAsk(true) : void start())}>
        {state === "asking" ? "Choose what to share…" : result ? "Record again" : "Start recording"}
      </button>
      {error && (
        <p className="text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
      {result && (
        <ResultCard
          title={`Your recording is ready (${formatTime(result.seconds, 0)}, ${formatBytes(result.blob.size)})`}
          label="Download video"
          onDownload={() => {
            downloadBlob(result.blob, result.name);
            setSaved(true);
          }}
        >
          <video src={out || undefined} controls playsInline className="max-h-[60vh] w-full rounded-xl border-2 border-ink bg-[#111]" aria-label="Your recording" />
          <p className="text-sm">
            Need to cut the ends off or make it smaller? Download it, then open it in <a className="font-semibold underline" href="/video-trimmer/">Video Trimmer</a> or <a className="font-semibold underline" href="/video-compressor/">Video Compressor</a>.
          </p>
        </ResultCard>
      )}
      <ConfirmDialog
        open={ask}
        title="Record again?"
        confirmLabel="Record again"
        cancelLabel="Keep it"
        destructive
        onConfirm={() => {
          setAsk(false);
          void start();
        }}
        onCancel={() => setAsk(false)}
      >
        You haven't downloaded your last recording. A new one replaces it.
      </ConfirmDialog>
    </div>
  );
}
