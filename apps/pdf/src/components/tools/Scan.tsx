import { useEffect, useRef, useState } from "react";
import { PageSizes, PDFDocument } from "pdf-lib";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { uid } from "@devsam/ui/lib/files";
import { decodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { whitenPaper } from "@devsam/ui/lib/ink";
import { finish } from "../../lib/ops";
import { findPage, type Quad } from "../../lib/edges";
import { rotate, warp } from "../../lib/warp";
import { ErrorNote, savePdf, useWidth } from "./common";

type Filter = "document" | "grey" | "original";
/** `found` is false when the page edges weren't found, so the corners need checking. */
type Shot = { id: string; source: HTMLCanvasElement; quad: Quad; found: boolean; turn: number; filter: Filter; result?: HTMLCanvasElement; thumb?: string };

const MAX_SOURCE = 2400;

/** Looks for the page on a small greyscale copy. Null when nothing convincing is there. */
function detect(source: HTMLCanvasElement): Quad | null {
  const k = Math.min(1, 320 / Math.max(source.width, source.height));
  const small = resizeCanvas(source, Math.round(source.width * k), Math.round(source.height * k));
  const { data, width, height } = small.getContext("2d")!.getImageData(0, 0, small.width, small.height);
  const grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * data[i * 4]! + 0.587 * data[i * 4 + 1]! + 0.114 * data[i * 4 + 2]!;
  const q = findPage({ data: grey, width, height });
  return q && (q.map((p) => ({ x: (p.x * source.width) / width, y: (p.y * source.height) / height })) as Quad);
}

/** Corners just inside the photo, for when the page isn't found. */
function wholePhoto(source: HTMLCanvasElement): Quad {
  const { width: w, height: h } = source;
  const x = w * 0.03, y = h * 0.03;
  return [{ x, y }, { x: w - x, y }, { x: w - x, y: h - y }, { x, y: h - y }];
}

function process(s: Shot): Shot {
  let c = warp(s.source, s.quad);
  c = rotate(c, s.turn);
  if (s.filter !== "original") c = whitenPaper(c, s.filter === "grey");
  const t = resizeCanvas(c, Math.round(c.width * Math.min(1, 240 / c.width)), Math.round(c.height * Math.min(1, 240 / c.width)));
  return { ...s, result: c, thumb: t.toDataURL("image/jpeg", 0.8) };
}

export default function Scan() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [size, setSize] = useState<"a4" | "fit">("a4");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const camera = useRef<HTMLInputElement>(null);

  const add = async (files: File[]) => {
    setAdding(true);
    setError("");
    const fresh: Shot[] = [];
    for (const f of files) {
      try {
        const d = await decodeImage(f);
        const s = Math.min(1, MAX_SOURCE / Math.max(d.width, d.height));
        const source = s < 1 ? resizeCanvas(d.canvas, Math.round(d.width * s), Math.round(d.height * s)) : d.canvas;
        const quad = detect(source);
        fresh.push(process({ id: uid(), source, quad: quad ?? wholePhoto(source), found: !!quad, turn: 0, filter: "document" }));
      } catch (e) {
        setError(`${f.name}: ${(e as Error).message}`);
      }
    }
    setShots((l) => [...l, ...fresh]);
    if (fresh.length === 1) setEditing(fresh[0]!.id);
    setAdding(false);
  };

  const update = (id: string, patch: Partial<Shot>) => setShots((l) => l.map((s) => (s.id === id ? process({ ...s, ...patch }) : s)));
  const move = (i: number, d: number) =>
    setShots((l) => {
      const j = i + d;
      if (j < 0 || j >= l.length) return l;
      const n = l.slice();
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });

  const create = async () => {
    setWorking(true);
    setError("");
    try {
      const out = await PDFDocument.create();
      for (const s of shots) {
        const c = s.result!;
        const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
        if (!blob) continue;
        const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
        if (size === "fit") {
          const k = 72 / 200; // pages at 200 DPI
          out.addPage([c.width * k, c.height * k]).drawImage(img, { x: 0, y: 0, width: c.width * k, height: c.height * k });
        } else {
          const land = c.width > c.height;
          const [pw, ph] = land ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
          const f = Math.min(pw / c.width, ph / c.height);
          const w = c.width * f, h = c.height * f;
          out.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
      }
      savePdf(await finish(out), `scan-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };

  const current = shots.find((s) => s.id === editing);

  const pickers = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
    </>
  );

  if (!shots.length) {
    return (
      <div className="space-y-3">
        {pickers}
        <button type="button" className="btn btn-primary w-full sm:hidden" onClick={() => camera.current?.click()}>
          <Icon d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /> Use camera
        </button>
        <Dropzone onFiles={(f) => void add(f)} accept={IMAGE_ACCEPT} title="Add photos of your pages" hint="Take photos with your phone, or drop photos you already have" />
        {adding && (
          <p className="flex items-center justify-center gap-2 text-sm text-muted">
            <Spinner /> Preparing…
          </p>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    );
  }

  if (current) return <CropView shot={current} onDone={(patch) => { update(current.id, patch); setEditing(null); }} onCancel={() => setEditing(null)} />;

  return (
    <div className="space-y-4">
      {pickers}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {shots.map((s, i) => (
          <li key={s.id} className="rounded-xl border border-line bg-sunken p-2">
            <button type="button" className="block w-full" onClick={() => setEditing(s.id)} aria-label={`Edit page ${i + 1}`}>
              <img src={s.thumb} alt={`Page ${i + 1}`} className="mx-auto max-h-48 bg-white shadow-sm" />
            </button>
            {!s.found && (
              <button type="button" className="mt-2 w-full rounded-lg border-2 border-ink bg-yellow px-2 py-1 text-xs font-bold text-[#111]" onClick={() => setEditing(s.id)}>
                Set the corners
              </button>
            )}
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="font-mono text-xs text-subtle">{i + 1}</span>
              <div className="flex">
                <button type="button" className="btn btn-ghost btn-sm px-1.5" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier">
                  <Icon d={icons.left} />
                </button>
                <button type="button" className="btn btn-ghost btn-sm px-1.5" onClick={() => move(i, 1)} disabled={i === shots.length - 1} aria-label="Move later">
                  <Icon d={icons.right} />
                </button>
                <button type="button" className="btn btn-ghost btn-sm px-1.5" onClick={() => setEditing(s.id)} aria-label="Crop and filter">
                  <Icon d={icons.edit} />
                </button>
                <button type="button" className="btn btn-ghost btn-sm px-1.5" onClick={() => setShots((l) => l.filter((x) => x.id !== s.id))} aria-label="Remove page">
                  <Icon d={icons.trash} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={() => camera.current?.click()}>
          <Icon d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /> Take another photo
        </button>
        <label className="btn cursor-pointer">
          <Icon d={icons.plus} /> Add photos
          <input type="file" multiple accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
        </label>
        {adding && <Spinner className="self-center" />}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted">Page size</span>
          <Segmented<"a4" | "fit">
            label="Page size"
            value={size}
            onChange={setSize}
            options={[
              { value: "a4", label: "A4" },
              { value: "fit", label: "Same as photo" },
            ]}
          />
        </div>
        <button type="button" className="btn btn-primary" disabled={working} onClick={() => void create()}>
          {working ? <Spinner /> : <Icon d={icons.download} />} Create PDF ({shots.length} {shots.length === 1 ? "page" : "pages"})
        </button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}

function CropView({ shot, onDone, onCancel }: { shot: Shot; onDone: (patch: Partial<Shot>) => void; onCancel: () => void }) {
  const [quad, setQuad] = useState<Quad>(shot.quad);
  const [filter, setFilter] = useState<Filter>(shot.filter);
  const [turn, setTurn] = useState(shot.turn);
  const [src, setSrc] = useState("");
  const { ref, width } = useWidth<HTMLDivElement>();

  useEffect(() => {
    const t = resizeCanvas(shot.source, Math.round(shot.source.width * Math.min(1, 1200 / shot.source.width)), Math.round(shot.source.height * Math.min(1, 1200 / shot.source.width)));
    setSrc(t.toDataURL("image/jpeg", 0.85));
  }, [shot.source]);

  const view = Math.min(width, 640);
  const k = view / shot.source.width;

  const drag = (e: React.PointerEvent, i: number) => {
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY };
    const o = quad[i]!;
    const move = (ev: PointerEvent) => {
      const x = Math.min(shot.source.width, Math.max(0, o.x + (ev.clientX - start.x) / k));
      const y = Math.min(shot.source.height, Math.max(0, o.y + (ev.clientY - start.y) / k));
      setQuad((q) => q.map((p, j) => (j === i ? { x, y } : p)) as Quad);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted" role="status">
        {shot.found ? "The page edges were found for you. Drag a corner if it's not quite right." : "The page edges weren't clear in this photo. Drag the four corners onto the corners of the page."}
      </p>
      <div ref={ref}>
        {view > 0 && src && (
          <div className="relative mx-auto touch-none select-none" style={{ width: view }}>
            <img src={src} alt="Photo of the page" className="block w-full" draggable={false} />
            <svg className="pointer-events-none absolute inset-0 h-full w-full">
              <polygon points={quad.map((p) => `${p.x * k},${p.y * k}`).join(" ")} fill="oklch(0.7 0.15 150 / 0.15)" stroke="var(--accent)" strokeWidth={2} />
            </svg>
            {quad.map((p, i) => (
              <span
                key={i}
                onPointerDown={(e) => drag(e, i)}
                className="absolute size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[3px] border-accent bg-white/70 shadow before:absolute before:-inset-3 before:content-['']"
                style={{ left: p.x * k, top: p.y * k }}
                aria-label={["Top-left corner", "Top-right corner", "Bottom-right corner", "Bottom-left corner"][i]}
              />
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<Filter>
            label="Filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "document", label: "Document" },
              { value: "grey", label: "Greyscale" },
              { value: "original", label: "Original" },
            ]}
          />
          <button type="button" className="btn btn-sm" onClick={() => setTurn((t) => t + 1)}>
            <Icon d={icons.rotate} /> Rotate
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setQuad(wholePhoto(shot.source))}>
            Use whole photo
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onDone({ quad, filter, turn, found: true })}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
