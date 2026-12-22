import { useEffect, useMemo, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Select, Slider } from "@devsam/ui/react/form";
import { JobButton, useJob } from "@devsam/ui/react/job";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { baseName, downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import { dragView, START_VIEW, visible } from "@devsam/ui/lib/frame";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { Stopped, type Job } from "@devsam/ui/lib/job";
import { plan, WIDTH, type Mode, type Shape } from "../lib/pieces";

const PREVIEW = 1400;
/** Phones can't hold much more than this in one canvas. */
const MOST_PIXELS = 16_000_000;
type Post = { order: number; blob: Blob; url: string; name: string };

const shrink = (c: HTMLCanvasElement, k: number) => (k < 1 ? resizeCanvas(c, Math.max(1, Math.round(c.width * k)), Math.max(1, Math.round(c.height * k))) : c);

export default function GridSplitter() {
  const [file, setFile] = useState<File | null>(null);
  const [picture, setPicture] = useState<{ full: HTMLCanvasElement; small: HTMLCanvasElement } | null>(null);
  const [mode, setMode] = useState<Mode>("profile");
  const [shape, setShape] = useState<Shape>("3:4");
  const [rows, setRows] = useState("3");
  const [slides, setSlides] = useState("3");
  const [view, setView] = useState(START_VIEW);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const job = useJob<Post[]>();
  const urls = useRef<string[]>([]);

  const cut = useMemo(() => plan(mode, shape, mode === "profile" ? 3 : Number(slides), Number(rows)), [mode, shape, rows, slides]);
  const box = { w: cut.width, h: cut.height };
  const k = Math.min(1, PREVIEW / Math.max(cut.width, cut.height));
  const width = Math.round(cut.width * k), height = Math.round(cut.height * k);

  const free = () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
  };
  useEffect(() => free, []);
  // Finished posts belong to the settings they were made with.
  useEffect(() => {
    job.reset();
    free();
  }, [cut, view, picture]);

  const open = async (files: File[]) => {
    setOpening(true);
    setError("");
    try {
      const d = await decodeImage(files[0]!);
      const full = shrink(d.canvas, Math.sqrt(MOST_PIXELS / (d.width * d.height)));
      setPicture({ full, small: shrink(full, PREVIEW / Math.max(full.width, full.height)) });
      setFile(files[0]!);
      setView(START_VIEW);
      // Wide pictures suit one row, tall ones several.
      setRows(String(Math.min(5, Math.max(1, Math.round((3240 / 1440) * (d.height / d.width))))));
    } catch (e) {
      setError((e as Error).message || "This picture couldn't be opened.");
    } finally {
      setOpening(false);
    }
  };

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !picture) return;
    const s = visible(picture.small, box, view);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(picture.small, s.x, s.y, s.w, s.h, 0, 0, width, height);
  }, [picture, view, cut, width, height]);

  if (!picture || !file)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={IMAGE_ACCEPT} multiple={false} title="Add a picture" hint="JPG · PNG · WebP · HEIC · a large one looks sharpest" />
        {opening && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const name = baseName(file.name);
  const small = visible(picture.full, box, view).w < cut.width * 0.6;
  const make = async (j: Required<Job>) => {
    free();
    const s = visible(picture.full, box, view);
    const scale = s.w / cut.width;
    const c = document.createElement("canvas");
    c.width = WIDTH;
    c.height = cut.pieceHeight;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    const out: Post[] = [];
    for (const p of cut.pieces) {
      if (j.signal.aborted) throw new Stopped();
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(picture.full, s.x + p.x * scale, s.y + p.y * scale, WIDTH * scale, cut.pieceHeight * scale, 0, 0, c.width, c.height);
      const blob = await encodeImage(c, "jpeg", { quality: 0.93 });
      const url = URL.createObjectURL(blob);
      urls.current.push(url);
      out.push({ order: p.order, blob, url, name: `${String(p.order).padStart(2, "0")}-${name}.jpg` });
      j.onProgress(out.length / cut.pieces.length);
    }
    return out;
  };
  const saveAll = async (posts: Post[]) => downloadBlob(await zipBlobs([...posts].sort((a, b) => a.order - b.order).map((p) => ({ name: p.name, blob: p.blob }))), `${name}-posts.zip`);
  const pan = (dx: number, dy: number) => setView((v) => dragView(picture.full, box, v, dx, dy));
  const word = mode === "profile" ? "post" : "slide";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 truncate font-bold">{file.name}</p>
        <button type="button" className="btn btn-sm" disabled={job.busy} onClick={() => { setPicture(null); setFile(null); }}>Another picture</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <p className="mb-2 text-sm font-semibold">Drag the picture to choose what shows. The numbers are the order to post in.</p>
          <div className="grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink bg-sunken p-3">
            <div
              className="relative max-w-full cursor-move touch-none select-none"
              tabIndex={0}
              role="group"
              aria-label="Picture preview. Drag, or use the arrow keys, to move the picture."
              onPointerDown={(e) => {
                if (e.button || job.busy) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!drag.current) return;
                const f = cut.width / e.currentTarget.getBoundingClientRect().width;
                pan((e.clientX - drag.current.x) * f, (e.clientY - drag.current.y) * f);
                drag.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={(e) => {
                const by: Record<string, [number, number]> = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
                if (!by[e.key] || job.busy) return;
                e.preventDefault();
                pan(...by[e.key]!);
              }}
            >
              <canvas ref={canvas} width={width} height={height} className="block max-h-[66vh] max-w-full" role="img" aria-label={`Your picture cut into ${cut.pieces.length} ${word}s`} />
              {cut.pieces.map((p) => (
                <span
                  key={p.order}
                  aria-hidden="true"
                  className="pointer-events-none absolute grid place-items-center outline-1 outline-white/90 [box-shadow:0_0_0_1.5px_rgb(17_17_17/.55)]"
                  style={{ left: `${((p.x + cut.shown.x) / cut.width) * 100}%`, top: `${(p.y / cut.height) * 100}%`, width: `${(cut.shown.w / cut.width) * 100}%`, height: `${(cut.pieceHeight / cut.height) * 100}%` }}
                >
                  <span className="grid size-7 place-items-center rounded-full border-2 border-[#111] bg-yellow text-sm font-bold text-[#111]">{p.order}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <fieldset disabled={job.busy} className="min-w-0 space-y-4">
          <div>
            <span className="field-label">Make</span>
            <Segmented<Mode> label="Make" value={mode} onChange={setMode} options={[{ value: "profile", label: "Profile grid" }, { value: "carousel", label: "Swipe carousel" }]} />
          </div>
          {mode === "profile" ? (
            <Select label="Rows" value={rows} onChange={setRows} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} ${n === 1 ? "row" : "rows"}, ${n * 3} posts` }))} />
          ) : (
            <Select label="Slides" value={slides} onChange={setSlides} options={Array.from({ length: 9 }, (_, i) => ({ value: String(i + 2), label: `${i + 2} slides` }))} />
          )}
          <Select<Shape> label={`Shape of each ${word}`} value={shape} onChange={setShape} options={[{ value: "3:4", label: "3:4, 1080 × 1440" }, { value: "4:5", label: "4:5, 1080 × 1350" }, { value: "1:1", label: "Square, 1080 × 1080" }]} />
          {mode === "profile" && shape !== "3:4" && <p className="text-xs text-subtle">The profile hides a strip on both sides of these posts. Neighbouring posts repeat that strip, so the picture still joins up.</p>}
          <Slider label="Zoom" unit="%" min={100} max={400} step={5} value={Math.round(view.zoom * 100)} onChange={(z) => setView({ ...view, zoom: z / 100 })} />
          {small && <p className="text-sm font-semibold" role="status">This picture is small for {cut.pieces.length} {word}s, so they may look soft. Use a larger one{view.zoom > 1 ? ", zoom out" : ""} or make fewer.</p>}
        </fieldset>
      </div>
      <JobButton job={job} onStart={() => void job.start(make)}>Make {cut.pieces.length} {word}s</JobButton>
      {job.result && (
        <section className="card space-y-4 p-4" aria-label={`Your ${word}s`}>
          <p className="font-bold" role="status">Your {job.result.length} {word}s are ready</p>
          <p className="text-sm">{mode === "profile" ? "Post number 1 first and the highest number last. This is how they'll look on your profile. Press one to download it." : "Add them to one post in this order. Press one to download it."}</p>
          <div className={mode === "profile" ? "mx-auto grid max-w-sm grid-cols-3 gap-[2px]" : "flex gap-[2px] overflow-x-auto pb-2"}>
            {job.result.map((p) => (
              <button key={p.order} type="button" className={`relative ${mode === "profile" ? "aspect-[3/4]" : "h-52 shrink-0"}`} aria-label={`Download ${word} ${p.order}`} onClick={() => downloadBlob(p.blob, p.name)}>
                <img src={p.url} alt="" className={mode === "profile" ? "size-full object-cover" : "h-full w-auto"} />
                <span className="absolute bottom-1 left-1 grid size-7 place-items-center rounded-full border-2 border-[#111] bg-yellow text-sm font-bold text-[#111]">{p.order}</span>
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => void saveAll(job.result!)}><Icon d={icons.download} /> Download all (ZIP)</button>
        </section>
      )}
    </div>
  );
}
