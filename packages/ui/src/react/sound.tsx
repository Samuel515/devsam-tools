// The sound editor shared by Audio Trimmer and Voice Recorder: see the wave, choose a part, save it.
import { useCallback, useEffect, useRef, useState } from "react";
import { baseName, downloadBlob, formatBytes } from "../lib/files";
import { AAC_BITRATES, canMakeAac, isAac, openSound, partsOf, peaks, RINGTONE_SECONDS, saveSound, type Sound, type SoundFormat } from "../lib/sound";
import { formatTime, MP3_BITRATES } from "../lib/video";
import { Select } from "./form";
import { Segmented, Spinner } from "./ui";
import { JobButton, RangeSlider, ResultCard, useBlobUrl, useJob, type Range } from "./video";

const BARS = 400;
const KBPS: Record<number, string> = { 128: "128 kbps, fine for speech", 192: "192 kbps, good for music", 256: "256 kbps, high", 320: "320 kbps, highest" };
const FADES = ["0", "0.5", "1", "2", "3", "5", "10"];
const EXT: Record<SoundFormat, string> = { mp3: "MP3", m4r: "ringtone", m4a: "M4A", wav: "WAV" };

/** Bars mirrored around the middle, like most recorders draw them. */
export function Wave({ levels, className = "" }: { levels: ArrayLike<number>; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const draw = () => {
      const k = window.devicePixelRatio || 1;
      const w = (c.width = Math.round(c.clientWidth * k));
      const h = (c.height = Math.round(c.clientHeight * k));
      const g = c.getContext("2d");
      if (!g || !w) return;
      g.fillStyle = getComputedStyle(c).color;
      const bars = Math.min(levels.length, Math.floor(w / (3 * k)));
      const step = w / bars;
      for (let i = 0; i < bars; i++) {
        let top = 0;
        for (let j = Math.floor((i * levels.length) / bars); j < ((i + 1) * levels.length) / bars; j++) top = Math.max(top, levels[j]!);
        const tall = Math.max(k, top * h * 0.92);
        g.fillRect(i * step, (h - tall) / 2, Math.max(1, step * 0.66), tall);
      }
    };
    draw();
    const seen = new ResizeObserver(draw);
    seen.observe(c);
    return () => seen.disconnect();
  }, [levels]);
  return <canvas ref={canvas} className={`block h-full w-full text-fg ${className}`} aria-hidden="true" />;
}

export function SoundEditor({ file, closeLabel, onClose, onSaved, onBroken }: { file: File; closeLabel: string; onClose: () => void; onSaved?: () => void; /** The file couldn't be opened. Shown under the message. */ onBroken?: React.ReactNode }) {
  const [sound, setSound] = useState<Sound | null>(null);
  const [error, setError] = useState("");
  const [levels, setLevels] = useState<Float32Array>(() => new Float32Array(BARS));
  const [range, setRange] = useState<Range>({ start: 0, end: 0 });
  const [mode, setMode] = useState<"keep" | "remove">("keep");
  const [format, setFormat] = useState<SoundFormat>("mp3");
  const [kbps, setKbps] = useState("192");
  const [fadeIn, setFadeIn] = useState("0");
  const [fadeOut, setFadeOut] = useState("0");
  const [aac, setAac] = useState(false);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const url = useBlobUrl(file);
  const job = useJob<{ blob: Blob; name: string; format: SoundFormat }>();
  const out = useBlobUrl(job.result?.blob);

  useEffect(() => void canMakeAac().then(setAac), []);

  useEffect(() => {
    const gone = new AbortController();
    let open: Sound | null = null;
    setSound(null);
    setError("");
    setLevels(new Float32Array(BARS));
    job.reset();
    void (async () => {
      try {
        open = await openSound(file);
        if (gone.signal.aborted) return open.close();
        setSound(open);
        setRange({ start: 0, end: open.duration });
        setMode("keep");
        setTime(0);
        await peaks(open, BARS, (p) => !gone.signal.aborted && setLevels(p), gone.signal);
      } catch (e) {
        if (!gone.signal.aborted && !open) setError((e as Error).message);
      }
    })();
    return () => {
      gone.abort();
      open?.close();
    };
  }, [file]);

  // While the part plays, stop at its end, or jump over what's being cut out.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const a = player.current;
      if (!a) return;
      if (mode === "keep" && a.currentTime >= range.end) {
        a.pause();
        a.currentTime = range.end;
      } else if (mode === "remove" && a.currentTime >= range.start && a.currentTime < range.end) {
        if (range.end >= a.duration - 0.05) a.pause();
        else a.currentTime = range.end;
      }
      setTime(a.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, mode, range]);

  const seek = useCallback((t: number) => {
    const a = player.current;
    if (a) {
      a.pause();
      a.currentTime = t;
    }
    setTime(t);
  }, []);

  if (error)
    return (
      <div className="space-y-3">
        <p className="font-semibold text-danger" role="alert">
          {error}
        </p>
        {onBroken}
        <button type="button" className="btn btn-sm" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
    );
  if (!sound)
    return (
      <p className="flex items-center gap-2 text-sm" role="status">
        <Spinner /> Opening…
      </p>
    );

  const max = sound.duration;
  const longest = format === "m4r" && mode === "keep" ? RINGTONE_SECONDS : Infinity;
  const pickFormat = (f: SoundFormat) => {
    setFormat(f);
    if (isAac(f) && Number(kbps) > AAC_BITRATES.at(-1)!) setKbps(String(AAC_BITRATES.at(-1)));
    if (f === "m4r") {
      setMode("keep");
      if (range.end - range.start > RINGTONE_SECONDS) setRange({ start: range.start, end: range.start + RINGTONE_SECONDS });
    }
  };
  const parts = partsOf(max, range, mode);
  const total = parts.reduce((n, p) => n + p.end - p.start, 0);
  const tooFaded = Number(fadeIn) + Number(fadeOut) > total;
  const play = () => {
    const a = player.current;
    if (!a) return;
    if (playing) return a.pause();
    // Someone who's cutting a part out wants to hear the join.
    a.currentTime = mode === "keep" ? range.start : Math.max(0, range.start - 2);
    void a.play().catch(() => {});
  };
  const save = () =>
    void job.start(async (j) => {
      player.current?.pause();
      const blob = await saveSound(sound, { ...j, parts, fadeIn: Number(fadeIn), fadeOut: Number(fadeOut), format, kbps: Number(kbps) });
      return { blob, format, name: `${baseName(file.name)}${total < max - 0.05 ? "-cut" : ""}.${format}` };
    });
  const formats: { value: SoundFormat; label: string }[] = [{ value: "mp3", label: "MP3, plays anywhere" }, ...(aac ? ([{ value: "m4a", label: "M4A, a little clearer for its size" }, { value: "m4r", label: "iPhone ringtone (M4R)" }] as const) : []), { value: "wav", label: "WAV, no loss, large" }];
  const fades = FADES.map((f) => ({ value: f, label: f === "0" ? "None" : `${f} s` }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0">
          <span className="block truncate font-bold">{file.name}</span>
          <span className="font-mono text-xs text-subtle">
            {formatTime(max, 0)} · {formatBytes(file.size)}
          </span>
        </p>
        <button type="button" className="btn btn-sm" disabled={job.busy} onClick={onClose}>
          {closeLabel}
        </button>
      </div>
      <audio ref={player} src={url || undefined} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <fieldset disabled={job.busy} className="min-w-0 space-y-5">
        <RangeSlider className="range-pair-sound" max={max} digits={2} moment="where it's playing" value={range} onChange={setRange} time={time} onSeek={seek} removing={mode === "remove"} longest={longest}>
          <Wave levels={levels} />
        </RangeSlider>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn" onClick={play}>
            {playing ? "Pause" : mode === "keep" ? "Play this part" : "Play the join"}
          </button>
          <Segmented
            label="The part you choose"
            value={mode}
            onChange={(m) => {
              setMode(m);
              if (m === "remove" && format === "m4r") setFormat("mp3");
            }}
            options={[{ value: "keep", label: "Keep it" }, { value: "remove", label: "Cut it out" }]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Save as" value={format} onChange={pickFormat} options={formats} />
          {format !== "wav" && <Select label="Quality" value={kbps} onChange={setKbps} options={(isAac(format) ? AAC_BITRATES : MP3_BITRATES).map((b) => ({ value: String(b), label: KBPS[b]! }))} />}
          <Select label="Fade in" value={fadeIn} onChange={setFadeIn} options={fades} />
          <Select label="Fade out" value={fadeOut} onChange={setFadeOut} options={fades} />
        </div>
      </fieldset>
      {format === "m4r" && <p className="text-sm text-subtle">iPhone ringtones can be up to {RINGTONE_SECONDS} seconds, so the handles stay that close together.</p>}
      <p className="text-sm font-semibold">{total < 0.05 ? "That would remove everything." : tooFaded ? "The fades are longer than the sound. Choose shorter ones." : `New length: ${formatTime(total)}`}</p>
      <JobButton job={job} onStart={save} disabled={total < 0.05 || tooFaded}>
        {`Make ${EXT[format]}`}
      </JobButton>
      {job.result && (
        <ResultCard
          title={`Your ${EXT[job.result.format]} is ready (${formatBytes(job.result.blob.size)})`}
          label={`Download ${EXT[job.result.format]}`}
          onDownload={() => {
            downloadBlob(job.result!.blob, job.result!.name);
            onSaved?.();
          }}
        >
          <audio src={out || undefined} controls className="w-full" aria-label="The new file" />
        </ResultCard>
      )}
    </div>
  );
}
