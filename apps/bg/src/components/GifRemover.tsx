import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimPlayer } from "@devsam/ui/react/anim";
import { AI_NOTE, CutoutDownload, useCutoutDownload } from "@devsam/ui/react/cutout";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check, Select, Slider } from "@devsam/ui/react/form";
import { JobButton, ResultCard, useBlobUrl, useJob } from "@devsam/ui/react/job";
import { Segmented, Spinner } from "@devsam/ui/react/ui";
import { gifWriter, joinWebp, onCanvas, readAnimation, type Animation, type Frame } from "@devsam/ui/lib/anim";
import { clearColour, edgeColour, fromHex, toHex } from "@devsam/ui/lib/clear";
import { loadCutout, segment } from "@devsam/ui/lib/cutout";
import { baseName, downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { encodeImage } from "@devsam/ui/lib/image";
import { Stopped, type Job } from "@devsam/ui/lib/job";

type Mode = "colour" | "ai";
type Format = "gif" | "webp";
const copyOf = (f: ImageData) => new ImageData(new Uint8ClampedArray(f.data), f.width, f.height);
const waitFor = (seconds: number) => (seconds < 60 ? `${Math.max(5, Math.ceil(seconds / 5) * 5)} seconds` : `${Math.ceil(seconds / 60)} min`);

export default function GifRemover() {
  const [file, setFile] = useState<File | null>(null);
  const [anim, setAnim] = useState<Animation | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<Mode>("colour");
  const [colour, setColour] = useState("#ffffff");
  const [reach, setReach] = useState(30);
  const [inside, setInside] = useState(false);
  const [left, setLeft] = useState("");
  const [format, setFormat] = useState<Format>("gif");
  const ai = useCutoutDownload();
  const [every, setEvery] = useState("1");
  const cutting = useJob<Frame[]>();
  const saving = useJob<{ blob: Blob; format: Format }>();
  const url = useBlobUrl(saving.result?.blob);
  const cache = useRef(new Map<number, HTMLCanvasElement>());

  const open = async (files: File[]) => {
    setOpening(true);
    setError("");
    try {
      const a = await readAnimation(files[0]!);
      if (!a) throw new Error("This isn't an animation this browser can read. For a still picture, use the photo page.");
      const edge = edgeColour(a.frames[0]!.image);
      setAnim(a);
      setFile(files[0]!);
      setColour(edge ? toHex(edge) : "#ffffff");
      cutting.reset();
      saving.reset();
    } catch (e) {
      setError((e as Error).message || "This GIF couldn't be opened.");
    } finally {
      setOpening(false);
    }
  };

  const frames = useMemo(() => (mode === "ai" && cutting.result) || (anim?.frames ?? []), [anim, mode, cutting.result]);
  const frame = useCallback(
    (i: number): ImageData => {
      if (mode === "ai") return frames[i]!.image;
      const f = copyOf(frames[i]!.image);
      clearColour(f, fromHex(colour), reach, inside);
      return f;
    },
    [frames, mode, colour, reach, inside],
  );

  // Frames are worked out as they're first shown, so changing a setting feels instant.
  useMemo(() => cache.current.clear(), [frame]);
  useEffect(() => saving.reset(), [frame, format]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, i: number) => {
      let c = cache.current.get(i);
      if (!c) cache.current.set(i, (c = onCanvas(frame(i))));
      ctx.drawImage(c, 0, 0);
    },
    [frame],
  );
  const times = useMemo(() => frames.map((f) => f.ms), [frames]);

  if (!anim || !file)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept="image/gif,image/webp,image/png,.gif,.webp,.png,.apng" multiple={false} title="Add a GIF" hint="GIF · animated WebP" />
        {opening && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const count = anim.frames.length;
  /** The frames the AI will work on. Each stays up for as long as the ones it replaces. */
  const chosen = anim.frames.reduce<Frame[]>((l, f, i) => {
    if (i % Number(every) === 0) l.push({ ...f });
    else l.at(-1)!.ms += f.ms;
    return l;
  }, []);
  const cutAll = async (j: Required<Job>) => {
    setLeft("starting");
    loadCutout();
    const out: Frame[] = [];
    let began = 0;
    for (let i = 0; i < chosen.length; i++) {
      if (j.signal.aborted) throw new Stopped();
      const { image, ms } = chosen[i]!;
      const blob = await encodeImage(onCanvas(image), "png");
      // Stop takes effect at once, even while a frame is being worked on or the AI is downloading.
      const r = await Promise.race([segment(blob), new Promise<never>((_, no) => j.signal.addEventListener("abort", () => no(new Stopped()), { once: true }))]);
      const f = copyOf(image);
      for (let p = 0; p < r.mask.length; p++) f.data[p * 4 + 3] = Math.min(f.data[p * 4 + 3]!, r.mask[p]!);
      out.push({ image: f, ms });
      j.onProgress((i + 1) / chosen.length);
      // The first frame includes getting ready, so it isn't part of the estimate.
      if (i === 0) began = performance.now();
      else setLeft(`about ${waitFor((((performance.now() - began) / i) * (chosen.length - 1 - i)) / 1000)} left`);
    }
    return out;
  };
  const save = async (j: Required<Job>) => {
    const { width, height } = anim;
    const gif = format === "gif" ? await gifWriter({ transparent: true }) : null;
    const stills: { bytes: Uint8Array; ms: number }[] = [];
    for (let i = 0; i < frames.length; i++) {
      if (j.signal.aborted) throw new Stopped();
      const f = frame(i);
      if (gif) gif.add(f, times[i]!);
      else stills.push({ ms: times[i]!, bytes: new Uint8Array(await (await encodeImage(onCanvas(f), "webp", { quality: 0.9 })).arrayBuffer()) });
      j.onProgress((i + 1) / frames.length);
      if (i % 3 === 0) await new Promise((r) => setTimeout(r));
    }
    return { format, blob: gif ? gif.finish() : new Blob([joinWebp(stills, width, height) as BlobPart], { type: "image/webp" }) };
  };

  const waiting = mode === "ai" && !cutting.result;
  const label = format === "gif" ? "GIF" : "WebP";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0">
          <span className="block truncate font-bold">{file.name}</span>
          <span className="font-mono text-xs text-subtle">{anim.width} × {anim.height} · {count} {count === 1 ? "frame" : "frames"} · {formatBytes(file.size)}</span>
        </p>
        <button type="button" className="btn btn-sm" disabled={cutting.busy || saving.busy} onClick={() => { setAnim(null); setFile(null); }}>
          Another GIF
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <AnimPlayer
            width={anim.width}
            height={anim.height}
            times={times}
            draw={draw}
            label="Your GIF without its background"
            onPick={
              mode === "colour" && !saving.busy
                ? (x, y, i) => {
                    const { data, width } = anim.frames[i]!.image;
                    const o = (Math.max(0, y) * width + Math.max(0, x)) * 4;
                    if (data[o + 3]! > 127) setColour(toHex([data[o]!, data[o + 1]!, data[o + 2]!]));
                  }
                : undefined
            }
          />
        </div>
        <div className="min-w-0 space-y-4">
          <fieldset disabled={cutting.busy || saving.busy} className="min-w-0 space-y-4">
            <div>
              <span className="field-label">What's behind it?</span>
              <Segmented<Mode> label="What's behind it?" value={mode} onChange={setMode} options={[{ value: "colour", label: "One plain colour" }, { value: "ai", label: "A real scene" }]} />
            </div>
            {mode === "colour" && (
              <>
                <label className="block">
                  <span className="field-label">Colour to remove</span>
                  <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} />
                  <span className="mt-1 block text-xs text-subtle">Or press that colour in the picture.</span>
                </label>
                <Slider label="How close a match" min={4} max={120} value={reach} onChange={setReach} hint="Raise it if some background is left. Lower it if parts of the picture disappear." />
                <Check label="Remove it inside the picture too" checked={inside} onChange={setInside} />
              </>
            )}
          </fieldset>
          {mode === "ai" && (
            <div className="space-y-3">
              {!cutting.result && <p className="text-xs text-subtle">The AI finds the main subject in each frame, one by one. Without a strong graphics chip, that can take 15 seconds or more for each frame. {AI_NOTE}</p>}
              {!cutting.result && count > 3 && (
                <fieldset disabled={cutting.busy} className="min-w-0">
                  <Select label="Frames to use" value={every} onChange={setEvery} options={[1, 2, 3].map((n) => ({ value: String(n), label: `${["All", "Every second one", "Every third one"][n - 1]} (${Math.ceil(count / n)})` }))} />
                  <p className="mt-1 text-xs text-subtle">Fewer frames finish sooner, but the movement is less smooth. The speed stays the same.</p>
                </fieldset>
              )}
              <CutoutDownload download={cutting.busy ? ai.download : null} />
              {ai.error && <p className="text-sm font-semibold text-danger" role="alert">{ai.error}</p>}
              {cutting.result ? <p className="text-sm font-semibold" role="status">All {frames.length} frames are done. Check the preview.</p> : <JobButton job={cutting} note={left} onStart={() => void cutting.start(cutAll)}>Remove the background</JobButton>}
            </div>
          )}
          {!waiting && (
            <div className="space-y-4 border-t-2 border-ink pt-4">
              <fieldset disabled={saving.busy} className="min-w-0">
                <span className="field-label">Save as</span>
                <Segmented<Format> label="Save as" value={format} onChange={setFormat} options={[{ value: "gif", label: "GIF" }, { value: "webp", label: "WebP" }]} />
                <p className="mt-2 text-xs text-subtle">{format === "gif" ? "Opens everywhere. Edges are a little rough, because GIF pixels are either clear or solid." : "Smooth edges. Best for websites, because not every app opens it."}</p>
              </fieldset>
              <JobButton job={saving} onStart={() => void saving.start(save)}>Make {label}</JobButton>
            </div>
          )}
        </div>
      </div>
      {saving.result && (
        <ResultCard title={`Your ${label} is ready (${formatBytes(saving.result.blob.size)})`} label={`Download ${label}`} onDownload={() => downloadBlob(saving.result!.blob, `${baseName(file.name)}-no-bg.${saving.result!.format}`)}>
          {url && <img src={url} alt="The finished animation" className="checker max-h-[50vh] max-w-full rounded-xl border-2 border-ink" />}
        </ResultCard>
      )}
    </div>
  );
}
