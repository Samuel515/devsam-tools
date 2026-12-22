import { useEffect, useMemo, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Colours, Select, Slider } from "@devsam/ui/react/form";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { dragView, START_VIEW } from "@devsam/ui/lib/frame";
import { downloadBlob, uid } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { drawCollage, type Look, type Photo } from "../lib/draw";
import { cellBox, layoutsFor, MAX_PHOTOS, type Cell } from "../lib/layouts";

/** Photos are shrunk as they open, so nine large ones don't run a phone out of memory. */
const PHOTO_SIDE = 1800;
const SAVE_SIDE = 3000;
const PREVIEW_SIDE = 1200;
const SHAPES = { "1:1": [1, 1], "4:5": [4, 5], "9:16": [9, 16], "3:2": [3, 2], "16:9": [16, 9] } as const;
type Shape = keyof typeof SHAPES;
const presets = [{ value: "#ffffff", name: "White" }, { value: "#111111", name: "Black" }, { value: "#ffe14d", name: "Yellow" }, { value: "#ffd6e8", name: "Pink" }, { value: "#cfe8ff", name: "Blue" }];

const sizeOf = (shape: Shape, side: number) => {
  const [a, b] = SHAPES[shape];
  const k = side / Math.max(a, b);
  return { width: Math.round(a * k), height: Math.round(b * k) };
};

function LayoutIcon({ cells }: { cells: Cell[] }) {
  return (
    <svg viewBox="0 0 40 40" className="size-9" aria-hidden="true">
      {cells.map((c, i) => {
        const b = cellBox(c, 40, 40, 2.5);
        return <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="1.5" fill="currentColor" />;
      })}
    </svg>
  );
}

export default function CollageMaker() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [layout, setLayout] = useState(0);
  const [shape, setShape] = useState<Shape>("1:1");
  const [look, setLook] = useState<Look>({ gap: 2, corners: 0, colour: "#ffffff" });
  const [picked, setPicked] = useState("");
  const [swapping, setSwapping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: string; x: number; y: number } | null>(null);

  const layouts = useMemo(() => layoutsFor(photos.length), [photos.length]);
  const cells = layouts[Math.min(layout, layouts.length - 1)] ?? [];
  const { width, height } = sizeOf(shape, PREVIEW_SIDE);
  const gap = (look.gap / 100) * Math.min(width, height);
  const chosen = photos.findIndex((p) => p.id === picked);

  const add = async (files: File[]) => {
    setBusy(true);
    setError("");
    setNote("");
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) setNote(`A collage holds ${MAX_PHOTOS} photos, so the last ${files.length - room === 1 ? "one was" : `${files.length - room} were`} left out.`);
    const bad: string[] = [];
    const made: Photo[] = [];
    // One at a time, to keep memory low.
    for (const f of files.slice(0, room)) {
      try {
        const d = await decodeImage(f);
        const k = Math.min(1, PHOTO_SIDE / Math.max(d.width, d.height));
        made.push({ id: uid(), name: f.name, canvas: resizeCanvas(d.canvas, Math.max(1, Math.round(d.width * k)), Math.max(1, Math.round(d.height * k))), view: START_VIEW });
      } catch {
        bad.push(f.name);
      }
    }
    if (made.length) {
      setPhotos((l) => [...l, ...made].slice(0, MAX_PHOTOS));
      setLayout(0);
    }
    if (bad.length) setError(`Couldn't open ${bad.join(", ")}. The ${bad.length === 1 ? "file" : "files"} may be damaged.`);
    setBusy(false);
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const ctx = canvas.current?.getContext("2d");
      if (ctx) drawCollage(ctx, width, height, cells, photos, look);
    });
    return () => cancelAnimationFrame(id);
  }, [photos, cells, look, width, height]);

  const setView = (id: string, change: (p: Photo) => Photo["view"]) => setPhotos((l) => l.map((p) => (p.id === id ? { ...p, view: change(p) } : p)));
  const swap = (i: number, j: number) =>
    setPhotos((l) => {
      const n = l.slice();
      [n[i], n[j]] = [{ ...n[j]!, view: START_VIEW }, { ...n[i]!, view: START_VIEW }];
      return n;
    });
  const press = (p: Photo, i: number) => {
    if (swapping && chosen >= 0 && chosen !== i) swap(chosen, i);
    else setPicked(p.id);
    setSwapping(false);
  };
  const move = (i: number, dx: number, dy: number) => setView(photos[i]!.id, (p) => dragView(p.canvas, cellBox(cells[i]!, width, height, gap), p.view, dx, dy));

  const save = async (format: "jpeg" | "png") => {
    setBusy(true);
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 30));
      const c = document.createElement("canvas");
      Object.assign(c, sizeOf(shape, SAVE_SIDE));
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error();
      drawCollage(ctx, c.width, c.height, cells, photos, look);
      downloadBlob(await encodeImage(c, format, { quality: 0.93 }), `collage.${format === "png" ? "png" : "jpg"}`);
    } catch {
      setError("The collage couldn't be saved. Your device may be low on memory. Close other tabs and try again.");
    } finally {
      setBusy(false);
    }
  };

  const messages = (
    <>
      {busy && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Working…</p>}
      {note && <p className="text-sm font-semibold" role="status">{note}</p>}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
    </>
  );

  if (!photos.length)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void add(f)} accept={IMAGE_ACCEPT} title="Add your photos" hint="2 to 9 photos · JPG · PNG · WebP · HEIC" />
        {messages}
      </div>
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold">{swapping ? "Press the photo to swap it with." : "Drag a photo to move it inside its frame."}</p>
        <div className="grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink bg-sunken p-3">
          <div className="relative max-w-full select-none">
            <canvas ref={canvas} width={width} height={height} className="block max-h-[68vh] max-w-full" role="img" aria-label={`Collage of ${photos.length} ${photos.length === 1 ? "photo" : "photos"}`} />
            {cells.map((c, i) => {
              const p = photos[i];
              if (!p) return null;
              const b = cellBox(c, width, height, gap);
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={p.id === picked}
                  aria-label={`Photo ${i + 1}, ${p.name}. Arrow keys move it.`}
                  className={`absolute touch-none ${swapping ? "cursor-pointer" : "cursor-move"} ${p.id === picked ? "outline-3 -outline-offset-3 outline-[#111] ring-3 ring-inset ring-white" : ""}`}
                  style={{ left: `${(b.x / width) * 100}%`, top: `${(b.y / height) * 100}%`, width: `${(b.w / width) * 100}%`, height: `${(b.h / height) * 100}%` }}
                  onPointerDown={(e) => {
                    if (e.button) return;
                    press(p, i);
                    if (swapping) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = { id: p.id, x: e.clientX, y: e.clientY };
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (!d || d.id !== p.id) return;
                    const k = b.w / e.currentTarget.getBoundingClientRect().width;
                    move(i, (e.clientX - d.x) * k, (e.clientY - d.y) * k);
                    drag.current = { ...d, x: e.clientX, y: e.clientY };
                  }}
                  onPointerUp={() => (drag.current = null)}
                  onPointerCancel={() => (drag.current = null)}
                  onKeyDown={(e) => {
                    const by: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      press(p, i);
                    } else if (by[e.key]) {
                      e.preventDefault();
                      setPicked(p.id);
                      move(i, ...by[e.key]!);
                    }
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        {chosen >= 0 && (
          <div className="card space-y-3 p-3">
            <p className="truncate text-sm font-bold">Photo {chosen + 1}: {photos[chosen]!.name}</p>
            <Slider label="Zoom" unit="%" min={100} max={400} step={5} value={Math.round(photos[chosen]!.view.zoom * 100)} onChange={(z) => setView(picked, (p) => ({ ...p.view, zoom: z / 100 }))} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-sm" aria-pressed={swapping} disabled={photos.length < 2} onClick={() => setSwapping(!swapping)}>
                {swapping ? "Cancel swap" : "Swap"}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => { setPhotos((l) => l.filter((p) => p.id !== picked)); setPicked(""); setSwapping(false); setLayout(0); }}>
                <Icon d={icons.trash} /> Remove
              </button>
            </div>
          </div>
        )}
        {photos.length > 1 && (
          <div role="group" aria-label="Layout">
            <span className="field-label">Layout</span>
            <div className="flex flex-wrap gap-2">
              {layouts.map((l, i) => (
                <button key={i} type="button" className="rounded-lg border-[2.5px] border-ink bg-elev p-1 aria-pressed:bg-yellow aria-pressed:text-[#111]" aria-label={`Layout ${i + 1} of ${layouts.length}`} aria-pressed={i === layout} onClick={() => setLayout(i)}>
                  <LayoutIcon cells={l} />
                </button>
              ))}
            </div>
          </div>
        )}
        <Select<Shape>
          label="Shape"
          value={shape}
          onChange={setShape}
          options={[{ value: "1:1", label: "Square, 1:1" }, { value: "4:5", label: "Portrait, 4:5" }, { value: "9:16", label: "Tall, 9:16" }, { value: "3:2", label: "Landscape, 3:2" }, { value: "16:9", label: "Wide, 16:9" }]}
        />
        <Slider label="Space between photos" min={0} max={10} step={0.5} value={look.gap} onChange={(gap) => setLook({ ...look, gap })} />
        <Slider label="Round corners" min={0} max={50} value={look.corners} onChange={(corners) => setLook({ ...look, corners })} />
        <Colours label="Background" value={look.colour} onChange={(colour) => setLook({ ...look, colour })} presets={presets} />
        {photos.length < MAX_PHOTOS && (
          <label className="btn btn-sm cursor-pointer">
            <Icon d={icons.plus} /> Add photos
            <input type="file" multiple accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          </label>
        )}
        <div className="flex flex-wrap gap-3 border-t-2 border-ink pt-4">
          <button type="button" className="btn btn-primary" disabled={busy || photos.length < 2} onClick={() => void save("jpeg")}>
            <Icon d={icons.download} /> Download JPG
          </button>
          <button type="button" className="btn" disabled={busy || photos.length < 2} onClick={() => void save("png")}>
            PNG
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setPhotos([]); setPicked(""); setNote(""); setError(""); }}>
            Start over
          </button>
        </div>
        {photos.length < 2 && <p className="text-sm font-semibold" role="status">Add at least one more photo.</p>}
        {messages}
      </div>
    </div>
  );
}
