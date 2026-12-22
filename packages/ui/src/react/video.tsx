// Controls shared by the video tools: opening a file, the player, choosing a part, and running a job.
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { formatBytes } from "../lib/files";
import { filmstrip, formatTime, frameImages, openMedia, parseTime, Stopped, unsupportedReason, VIDEO_ACCEPT, VIDEO_HINT, type Job, type Media } from "../lib/video";
import { Dropzone } from "./Dropzone";
import { Icon, icons, Spinner } from "./ui";

export type Range = { start: number; end: number };

/** The open video. Its decoder and address are let go when another one opens or the page closes. */
export function useVideo(needVideo = true) {
  const [media, setMedia] = useState<Media | null>(null);
  const [url, setUrl] = useState("");
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!media) return;
    const u = URL.createObjectURL(media.file);
    setUrl(u);
    return () => {
      URL.revokeObjectURL(u);
      setUrl("");
      media.input.dispose();
    };
  }, [media]);

  const open = async (file: File) => {
    setOpening(true);
    setError("");
    try {
      setMedia(await openMedia(file, { needVideo }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOpening(false);
    }
  };
  return { media, url, opening, error, open, close: () => setMedia(null) };
}

export type VideoFile = ReturnType<typeof useVideo>;

/** The first screen: add a video, or read why this browser can't. */
export function VideoDrop({ video, makes }: { video: VideoFile; makes: "video" | "sound" | "pictures" }) {
  const [reason, setReason] = useState<string | null>(null);
  useEffect(() => setReason(unsupportedReason(makes)), [makes]);
  if (reason)
    return (
      <p className="card p-4 font-semibold" role="alert">
        {reason}
      </p>
    );
  return (
    <div className="space-y-3">
      <Dropzone onFiles={(f) => void video.open(f[0]!)} accept={VIDEO_ACCEPT} multiple={false} title="Add a video" hint={VIDEO_HINT} />
      {video.opening && (
        <p className="flex items-center gap-2 text-sm" role="status">
          <Spinner /> Opening…
        </p>
      )}
      {video.error && (
        <p className="text-sm font-semibold text-danger" role="alert">
          {video.error}
        </p>
      )}
    </div>
  );
}

/** File name, length and size, with a way to pick another video. */
export function VideoInfo({ media, onClose, disabled, size = formatBytes }: { media: Media; onClose: () => void; disabled?: boolean; size?: (bytes: number) => string }) {
  const facts = [formatTime(media.duration, 0), media.width ? `${media.width} × ${media.height}` : "", size(media.file.size)].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="min-w-0">
        <span className="block truncate font-bold">{media.file.name}</span>
        <span className="font-mono text-xs text-subtle">{facts.join(" · ")}</span>
      </p>
      <button type="button" className="btn btn-sm" disabled={disabled} onClick={onClose}>
        Another video
      </button>
    </div>
  );
}

/** Said before the work starts, so nobody finds out from a silent result. */
export function SoundNotice({ media }: { media: Media }) {
  if (!media.lostSound) return null;
  return (
    <p className="card p-3 text-sm font-semibold" role="alert">
      This browser can't read the sound in this video, so the new video will be silent. Another browser may be able to.
    </p>
  );
}

/** Plays the video. Some files decode here but don't play in a <video>, so those show a still of the chosen moment. */
export function Player({ media, url, time, onTime, videoRef }: { media: Media; url: string; time: number; onTime: (t: number) => void; videoRef: RefObject<HTMLVideoElement | null> }) {
  const [plays, setPlays] = useState(true);
  const [still, setStill] = useState("");
  useEffect(() => setPlays(true), [media]);

  useEffect(() => {
    const v = videoRef.current;
    if (plays && v && v.paused && Math.abs(v.currentTime - time) > 0.001) v.currentTime = time;
  }, [time, plays, videoRef]);

  useEffect(() => {
    if (plays || !media.video) return;
    let gone = false;
    let made = "";
    const wait = setTimeout(async () => {
      try {
        for await (const f of frameImages(media, [time], "image/jpeg")) {
          if (gone) return;
          made = URL.createObjectURL(f.blob);
          setStill(made);
        }
      } catch {}
    }, 150);
    return () => {
      gone = true;
      clearTimeout(wait);
      if (made) URL.revokeObjectURL(made);
    };
  }, [plays, media, time]);

  const box = "mx-auto block max-h-[60vh] w-full rounded-xl border-[2.5px] border-ink bg-[#111] object-contain";
  if (plays)
    return (
      <video
        ref={videoRef}
        src={url || undefined}
        className={box}
        controls
        playsInline
        preload="auto"
        aria-label={media.file.name}
        onTimeUpdate={(e) => !e.currentTarget.paused && onTime(e.currentTarget.currentTime)}
        onPause={(e) => onTime(e.currentTarget.currentTime)}
        onSeeked={(e) => e.currentTarget.paused && onTime(e.currentTarget.currentTime)}
        onError={() => url && setPlays(false)}
      />
    );
  return (
    <div>
      {still ? <img src={still} alt={`The video at ${formatTime(time)}`} className={box} /> : <div className={`${box} aspect-video`} />}
      <p className="mt-2 text-xs text-subtle">This browser can't play this file, so you see still pictures. The result isn't affected.</p>
    </div>
  );
}

/** A time you can type, like 1:05.3 */
export function TimeField({ label, value, max, digits = 1, onChange }: { label: string; value: number; max: number; digits?: 1 | 2; onChange: (t: number) => void }) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    const t = text === null ? null : parseTime(text);
    if (t !== null) onChange(Math.min(max, t));
    setText(null);
  };
  return (
    <div className="min-w-0 flex-1">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="input font-mono"
        inputMode="text"
        autoComplete="off"
        value={text ?? formatTime(value, digits)}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
    </div>
  );
}

const SHOTS = 10;
const GAP = 0.1;

type RangeProps = { value: Range; onChange: (r: Range) => void; time: number; onSeek: (t: number) => void; removing?: boolean; longest?: number };

/** Two handles over a strip of pictures, with boxes to type exact times. */
export function RangePicker({ media, ...rest }: RangeProps & { media: Media }) {
  const [shots, setShots] = useState<string[]>([]);
  useEffect(() => {
    let gone = false;
    const made: string[] = [];
    setShots([]);
    void (async () => {
      try {
        for await (const s of filmstrip(media, SHOTS, 96)) {
          if (gone) return URL.revokeObjectURL(s);
          made.push(s);
          setShots([...made]);
        }
      } catch {}
    })();
    return () => {
      gone = true;
      made.forEach((s) => URL.revokeObjectURL(s));
    };
  }, [media]);
  return (
    <RangeSlider max={media.duration} moment="on screen" {...rest}>
      {shots.map((s) => (
        <img key={s} src={s} alt="" className="h-full min-w-0 flex-1 object-cover" />
      ))}
    </RangeSlider>
  );
}

/** Two handles on one track. The children are drawn behind them. */
export function RangeSlider({ max, value, onChange, time, onSeek, removing, longest = Infinity, digits = 1, moment, className = "", children }: RangeProps & { max: number; className?: string; digits?: 1 | 2; /** Where "Start here" takes the time from, e.g. "on screen". */ moment: string; children: ReactNode }) {
  const setStart = (t: number) => {
    const start = Math.max(0, Math.min(t, max - GAP));
    const end = Math.min(max, start + longest, Math.max(value.end, start + GAP));
    onChange({ start, end });
    onSeek(start);
  };
  const setEnd = (t: number) => {
    const end = Math.min(max, Math.max(t, GAP));
    const start = Math.max(0, end - longest, Math.min(value.start, end - GAP));
    onChange({ start, end });
    onSeek(end);
  };
  const pct = (t: number) => `${(t / max) * 100}%`;
  const dim = "absolute inset-y-0 bg-[#111]/65";
  const step = 1 / 10 ** digits;
  return (
    <div className="space-y-4">
      <div className="px-2.5 py-1">
        <div className={`range-pair ${className}`}>
          <div className="absolute inset-0 flex overflow-hidden rounded-lg border-2 border-ink bg-sunken" aria-hidden="true">
            {children}
            {removing ? (
              <div className={dim} style={{ left: pct(value.start), width: pct(value.end - value.start) }} />
            ) : (
              <>
                <div className={dim} style={{ left: 0, width: pct(value.start) }} />
                <div className={dim} style={{ left: pct(value.end), right: 0 }} />
              </>
            )}
            <div className="absolute inset-y-0 w-0.5 bg-white outline outline-[#111]" style={{ left: pct(Math.min(time, max)) }} />
          </div>
          <input type="range" min={0} max={max} step={step} value={value.start} aria-label="Start" aria-valuetext={formatTime(value.start)} onChange={(e) => setStart(Number(e.target.value))} style={{ zIndex: value.start > max / 2 ? 2 : 1 }} />
          <input type="range" min={0} max={max} step={step} value={value.end} aria-label="End" aria-valuetext={formatTime(value.end)} onChange={(e) => setEnd(Number(e.target.value))} style={{ zIndex: 1 }} />
        </div>
      </div>
      <div className="flex gap-3">
        <TimeField label="Start" value={value.start} max={max} digits={digits} onChange={setStart} />
        <TimeField label="End" value={value.end} max={max} digits={digits} onChange={setEnd} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={() => setStart(time)}>
          Start here
        </button>
        <button type="button" className="btn btn-sm" onClick={() => setEnd(time)}>
          End here
        </button>
        <span className="self-center text-xs text-subtle">uses the moment {moment}, {formatTime(time, digits)}</span>
      </div>
    </div>
  );
}

/** Runs one job at a time, with progress and a way to stop it. */
export function useJob<T>() {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<T | null>(null);
  const control = useRef<AbortController | null>(null);
  useEffect(() => () => control.current?.abort(), []);

  const start = async (work: (job: Required<Job>) => Promise<T>) => {
    if (control.current) return;
    const c = new AbortController();
    control.current = c;
    setProgress(0);
    setError("");
    setResult(null);
    try {
      setResult(await work({ signal: c.signal, onProgress: (p) => !c.signal.aborted && setProgress(Math.min(1, p)) }));
    } catch (e) {
      if (!(e instanceof Stopped)) setError((e as Error).message || "Something went wrong.");
    } finally {
      control.current = null;
      setProgress(null);
    }
  };
  const reset = useCallback(() => {
    setResult(null);
    setError("");
  }, []);
  return { busy: progress !== null, progress, error, result, start, stop: () => control.current?.abort(), reset };
}

/** The main button. While the job runs it turns into progress and Stop. */
export function JobButton({ job, onStart, children, note, disabled }: { job: Pick<ReturnType<typeof useJob>, "busy" | "progress" | "error" | "stop">; onStart: () => void; children: ReactNode; note?: string; disabled?: boolean }) {
  const pct = Math.round((job.progress ?? 0) * 100);
  return (
    <div className="space-y-3">
      {job.busy ? (
        <div className="space-y-3">
          <div className="h-5 overflow-hidden rounded-full border-[2.5px] border-ink bg-elev" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="h-full bg-yellow" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">
              {pct}%{note ? ` · ${note}` : ""}
            </span>
            <button type="button" className="btn btn-sm" onClick={job.stop}>
              Stop
            </button>
          </div>
          <p className="text-xs text-subtle">Keep this tab open and in front. Browsers slow down tabs in the background.</p>
        </div>
      ) : (
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={onStart}>
          {children}
        </button>
      )}
      {job.error && (
        <p className="text-sm font-semibold text-danger" role="alert">
          {job.error}
        </p>
      )}
    </div>
  );
}

/** An address for a finished file, let go when it changes. */
export function useBlobUrl(blob: Blob | null | undefined) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) return setUrl("");
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

/** A finished file: what it is, a look at it, and the download. */
export function ResultCard({ title, children, onDownload, label }: { title: string; children: ReactNode; onDownload: () => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // In braces, because newer browsers return a promise here and React would take it for a clean-up function.
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);
  return (
    <div ref={box} className="card space-y-3 p-4" role="status">
      <p className="font-bold">{title}</p>
      {children}
      <button type="button" className="btn btn-primary" onClick={onDownload}>
        <Icon d={icons.download} /> {label}
      </button>
    </div>
  );
}
