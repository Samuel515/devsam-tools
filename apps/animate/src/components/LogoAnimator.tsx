import { useCallback, useMemo, useState } from "react";
import { AnimPlayer } from "@devsam/ui/react/anim";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check, Colours, Select, Slider } from "@devsam/ui/react/form";
import { JobButton, ResultCard, useBlobUrl, useJob } from "@devsam/ui/react/job";
import { Segmented, Spinner } from "@devsam/ui/react/ui";
import { gifWriter, joinWebp } from "@devsam/ui/lib/anim";
import { baseName, downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { Stopped, type Job } from "@devsam/ui/lib/job";
import { drawAt, EFFECTS, framesOf, isLoop, lengthOf, poseAt, type Effect, type Plan, type Side } from "../lib/pose";

type Format = "gif" | "webp" | "mp4";
type Shape = "square" | "wide" | "tall";
const FPS: Record<Format, number> = { gif: 20, webp: 25, mp4: 30 };
const SHAPES: Record<Shape, [number, number]> = { square: [1, 1], wide: [16, 9], tall: [9, 16] };
const presets = [{ value: "#ffffff", name: "White" }, { value: "#111111", name: "Black" }, { value: "#ffe14d", name: "Yellow" }, { value: "#1f4fd8", name: "Blue" }, { value: "#0b7a4b", name: "Green" }];

/** Videos need even sizes. */
const even = (n: number) => Math.round(n / 2) * 2;
const sizeOf = (shape: Shape, side: number) => {
  const [a, b] = SHAPES[shape];
  const k = side / Math.max(a, b);
  return { width: even(a * k), height: even(b * k) };
};

export default function LogoAnimator() {
  const [file, setFile] = useState<File | null>(null);
  const [logo, setLogo] = useState<HTMLCanvasElement | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [effect, setEffect] = useState<Effect>("pop");
  const [from, setFrom] = useState<Side>("left");
  const [move, setMove] = useState(0.8);
  const [hold, setHold] = useState(1.5);
  const [leave, setLeave] = useState(false);
  const [percent, setPercent] = useState(60);
  const [shape, setShape] = useState<Shape>("square");
  const [side, setSide] = useState("480");
  const [clear, setClear] = useState(true);
  const [colour, setColour] = useState("#ffffff");
  const [format, setFormat] = useState<Format>("gif");
  const [again, setAgain] = useState(true);
  const job = useJob<{ blob: Blob; format: Format }>();
  const url = useBlobUrl(job.result?.blob);

  const open = async (files: File[]) => {
    setOpening(true);
    setError("");
    try {
      const d = await decodeImage(files[0]!);
      const k = Math.min(1, 1600 / Math.max(d.width, d.height));
      setLogo(resizeCanvas(d.canvas, Math.max(1, Math.round(d.width * k)), Math.max(1, Math.round(d.height * k))));
      setFile(files[0]!);
      job.reset();
    } catch (e) {
      setError((e as Error).message || "This picture couldn't be opened.");
    } finally {
      setOpening(false);
    }
  };

  const plan: Plan = useMemo(() => ({ effect, from: effect === "roll" && from !== "right" ? "left" : from, move, hold, leave }), [effect, from, move, hold, leave]);
  // MP4 can't be see-through.
  const background = clear && format !== "mp4" ? null : colour;
  const preview = sizeOf(shape, 640);
  const fps = FPS[format];
  const times = useMemo(() => Array.from({ length: framesOf(plan, fps) }, () => 1000 / fps), [plan, fps]);
  const draw = useCallback((ctx: CanvasRenderingContext2D, i: number) => logo && drawAt(ctx, logo, ctx.canvas.width, ctx.canvas.height, { percent, background }, poseAt(plan, i / fps)), [logo, percent, background, plan, fps]);

  if (!logo || !file)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={IMAGE_ACCEPT} multiple={false} title="Add your logo" hint="PNG or SVG with a clear background is best · JPG · WebP" />
        {opening && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const make = async (j: Required<Job>): Promise<{ blob: Blob; format: Format }> => {
    const size = sizeOf(shape, Number(side));
    const count = framesOf(plan, fps);
    const paint = (ctx: CanvasRenderingContext2D, seconds: number) => drawAt(ctx, logo, size.width, size.height, { percent, background }, poseAt(plan, seconds));
    if (format === "mp4") {
      const { drawVideo } = await import("@devsam/ui/lib/video");
      return { format, blob: await drawVideo({ ...j, ...size, fps, frames: count, draw: paint }) };
    }
    const c = document.createElement("canvas");
    Object.assign(c, size);
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const gif = format === "gif" ? await gifWriter({ loop: again, transparent: !background }) : null;
    const stills: { bytes: Uint8Array; ms: number }[] = [];
    for (let i = 0; i < count; i++) {
      if (j.signal.aborted) throw new Stopped();
      paint(ctx, i / fps);
      if (gif) gif.add(ctx.getImageData(0, 0, c.width, c.height), 1000 / fps);
      else stills.push({ ms: 1000 / fps, bytes: new Uint8Array(await (await encodeImage(c, "webp", { quality: 0.9 })).arrayBuffer()) });
      j.onProgress((i + 1) / count);
      if (i % 3 === 0) await new Promise((r) => setTimeout(r));
    }
    return { format, blob: gif ? gif.finish() : new Blob([joinWebp(stills, c.width, c.height, again) as BlobPart], { type: "image/webp" }) };
  };

  const name = { gif: "GIF", webp: "WebP", mp4: "video" };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 truncate font-bold">{file.name}</p>
        <button type="button" className="btn btn-sm" disabled={job.busy} onClick={() => { setLogo(null); setFile(null); job.reset(); }}>
          Another logo
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <AnimPlayer {...preview} times={times} draw={draw} label={`Your logo, ${EFFECTS.find((e) => e.value === effect)!.label}`}>
            <span className="text-sm">{lengthOf(plan).toFixed(1)} seconds</span>
          </AnimPlayer>
        </div>
        <fieldset disabled={job.busy} className="min-w-0 space-y-4">
          <Select<Effect> label="Movement" value={effect} onChange={setEffect} options={[...EFFECTS]} />
          {effect === "slide" && <Segmented<Side> label="From" value={from} onChange={setFrom} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }, { value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }]} />}
          {effect === "roll" && <Segmented<Side> label="From" value={from === "right" ? "right" : "left"} onChange={setFrom} options={[{ value: "left", label: "Left" }, { value: "right", label: "Right" }]} />}
          <Slider label={isLoop(effect) ? "One round takes" : "Movement takes"} unit=" s" min={0.3} max={3} step={0.1} value={move} onChange={setMove} />
          {!isLoop(effect) && (
            <>
              <Slider label="Then stays for" unit=" s" min={0} max={5} step={0.5} value={hold} onChange={setHold} />
              <Check label="Leave the same way at the end" checked={leave} onChange={setLeave} />
            </>
          )}
          <Slider label="Logo size" unit="%" min={20} max={100} step={5} value={percent} onChange={setPercent} />
          <div>
            <span className="field-label">Shape</span>
            <Segmented<Shape> label="Shape" value={shape} onChange={setShape} options={[{ value: "square", label: "Square" }, { value: "wide", label: "Wide" }, { value: "tall", label: "Tall" }]} />
          </div>
          <div>
            <span className="field-label">Save as</span>
            <Segmented<Format> label="Save as" value={format} onChange={setFormat} options={[{ value: "gif", label: "GIF" }, { value: "webp", label: "WebP" }, { value: "mp4", label: "MP4" }]} />
          </div>
          <Select label="Size, longest side" value={side} onChange={setSide} options={["240", "320", "480", "720", "1080"].map((v) => ({ value: v, label: `${v} pixels` }))} />
          {format !== "mp4" && <Check label="See-through background" checked={clear} onChange={setClear} />}
          {background && <Colours label="Background" value={colour} onChange={setColour} presets={presets} />}
          {format === "gif" && !background && <p className="text-xs text-subtle">A GIF can't hold half-clear pixels, so edges look a little rough{effect === "fade" ? " and a fade doesn't look smooth" : ""}. Use WebP, or choose a background colour, for a cleaner look.</p>}
          {format !== "mp4" && <Check label="Repeat forever" checked={again} onChange={setAgain} />}
        </fieldset>
      </div>
      <JobButton job={job} onStart={() => void job.start(make)}>
        Make {name[format]}
      </JobButton>
      {job.result && (
        <ResultCard title={`Your ${name[job.result.format]} is ready (${formatBytes(job.result.blob.size)})`} label={`Download ${name[job.result.format]}`} onDownload={() => downloadBlob(job.result!.blob, `${baseName(file.name)}-animated.${job.result!.format}`)}>
          {url && (job.result.format === "mp4" ? <video src={url} className="max-h-[50vh] max-w-full rounded-xl border-2 border-ink" controls loop playsInline /> : <img src={url} alt="The finished animation" className="checker max-h-[50vh] max-w-full rounded-xl border-2 border-ink" />)}
        </ResultCard>
      )}
    </div>
  );
}
