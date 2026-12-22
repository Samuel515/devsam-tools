// Running a slow piece of work: progress, a way to stop it, and the finished file.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Stopped, type Job } from "../lib/job";
import { Icon, icons } from "./ui";

/** Parts of a tool can load on first use. Each browser words that failure its own way. */
const missingPart = (message: string) => /dynamically imported module|importing a module script/i.test(message);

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
      if (!(e instanceof Stopped)) {
        const { message } = e as Error;
        setError(missingPart(message) ? "Part of this tool hasn't been saved for offline use yet. Connect to the internet, reload the page and try again." : message || "Something went wrong.");
      }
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
