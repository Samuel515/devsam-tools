import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { downloadBlob, uid } from "@devsam/ui/lib/files";
import { decodeImage, IMAGE_ACCEPT, resizeCanvas, type Decoded } from "@devsam/ui/lib/image";
import { savePhoto } from "@devsam/ui/lib/photo";
import { clampArea, hide, type Area, type Shape, type Strength, type Style } from "../lib/hide";

const PREVIEW = 1400;
const corners = ["nw", "ne", "sw", "se"] as const;
type Corner = (typeof corners)[number];
type Drag = { mode: "draw" | "move" | Corner; id: string; x: number; y: number; from: Area; made: boolean };

function paint(target: HTMLCanvasElement, source: HTMLCanvasElement, areas: Area[], strength: Strength, colour: string) {
  target.width = source.width;
  target.height = source.height;
  const ctx = target.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Your browser couldn't open a photo this large.");
  ctx.drawImage(source, 0, 0);
  if (!areas.length) return;
  const d = ctx.getImageData(0, 0, target.width, target.height);
  for (const a of areas) hide(d, a, strength, colour);
  ctx.putImageData(d, 0, 0);
}

const limit = (v: number) => Math.min(1, Math.max(0, v));

export default function Blurrer() {
  const [file, setFile] = useState<File | null>(null);
  const [photo, setPhoto] = useState<{ full: Decoded; small: HTMLCanvasElement } | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const [picked, setPicked] = useState("");
  const [style, setStyle] = useState<Style>("blur");
  const [shape, setShape] = useState<Shape>("box");
  const [strength, setStrength] = useState<Strength>(2);
  const [colour, setColour] = useState("#111111");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const open = async (files: File[]) => {
    setBusy(true);
    setError("");
    try {
      const full = await decodeImage(files[0]!);
      const k = Math.min(1, PREVIEW / Math.max(full.width, full.height));
      setPhoto({ full, small: resizeCanvas(full.canvas, Math.max(1, Math.round(full.width * k)), Math.max(1, Math.round(full.height * k))) });
      setFile(files[0]!);
      setAreas([]);
      setPicked("");
    } catch (e) {
      setError((e as Error).message || "This photo couldn't be opened.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!photo) return;
    const f = requestAnimationFrame(() => {
      try {
        if (canvas.current) paint(canvas.current, photo.small, areas, strength, colour);
      } catch (e) {
        setError((e as Error).message);
      }
    });
    return () => cancelAnimationFrame(f);
  }, [photo, areas, strength, colour]);

  const chosen = areas.find((a) => a.id === picked);
  const edit = (id: string, patch: Partial<Area>) => setAreas((l) => l.map((a) => (a.id === id ? clampArea({ ...a, ...patch }) : a)));
  const drop = (id: string) => {
    setAreas((l) => l.filter((a) => a.id !== id));
    setPicked("");
  };
  const addMiddle = () => {
    const a: Area = { id: uid(), x: 0.35, y: 0.4, w: 0.3, h: 0.2, style, shape };
    setAreas((l) => [...l, a]);
    setPicked(a.id);
  };
  const choose = (patch: { style?: Style; shape?: Shape }) => {
    if (patch.style) setStyle(patch.style);
    if (patch.shape) setShape(patch.shape);
    if (chosen) edit(chosen.id, patch);
  };

  const where = (e: React.PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const down = (e: React.PointerEvent, mode: Drag["mode"], a?: Area) => {
    if (e.button || drag.current) return;
    e.stopPropagation();
    stage.current!.setPointerCapture(e.pointerId);
    const { x, y } = where(e);
    const from: Area = a ?? { id: uid(), x, y, w: 0, h: 0, style, shape };
    drag.current = { mode, id: from.id, x, y, from, made: !!a };
    setPicked(a?.id ?? "");
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = where(e);
    const f = d.from;
    if (d.mode === "move") return edit(d.id, { x: f.x + p.x - d.x, y: f.y + p.y - d.y });
    // Drawing and resizing both stretch between a fixed corner and the pointer.
    const cx = limit(p.x), cy = limit(p.y);
    const ax = d.mode === "draw" ? limit(d.x) : d.mode.endsWith("w") ? f.x + f.w : f.x;
    const ay = d.mode === "draw" ? limit(d.y) : d.mode.startsWith("n") ? f.y + f.h : f.y;
    const next = { x: Math.min(ax, cx), y: Math.min(ay, cy), w: Math.abs(cx - ax), h: Math.abs(cy - ay) };
    if (d.made) return edit(d.id, next);
    // A tap or a tiny slip isn't an area.
    if (next.w < 0.01 || next.h < 0.01) return;
    d.made = true;
    setAreas((l) => [...l, clampArea({ ...f, ...next })]);
    setPicked(d.id);
  };
  const up = () => {
    drag.current = null;
  };

  const keys = (e: React.KeyboardEvent, a: Area) => {
    const step = 0.01;
    const by: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      return drop(a.id);
    }
    const m = by[e.key];
    if (!m) return;
    e.preventDefault();
    edit(a.id, e.shiftKey ? { w: a.w + m[0], h: a.h + m[1] } : { x: a.x + m[0], y: a.y + m[1] });
  };

  const save = async () => {
    if (!photo || !file) return;
    setBusy(true);
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 30));
      const c = document.createElement("canvas");
      paint(c, photo.full.canvas, areas, strength, colour);
      const out = await savePhoto(c, file, "hidden");
      downloadBlob(out.blob, out.name);
    } catch (e) {
      setError((e as Error).message || "The photo couldn't be saved.");
    } finally {
      setBusy(false);
    }
  };

  if (!photo)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={IMAGE_ACCEPT} multiple={false} title="Add a photo" hint="JPG · PNG · WebP · HEIC" />
        {busy && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const active = chosen?.style ?? style;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold">Drag across the photo to hide a part of it.</p>
        <div className="grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink bg-sunken">
          <div ref={stage} className="relative max-w-full cursor-crosshair touch-none select-none" onPointerDown={(e) => down(e, "draw")} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <canvas ref={canvas} className="block max-h-[68vh] max-w-full" role="img" aria-label={`${file?.name ?? "Photo"} with ${areas.length} hidden ${areas.length === 1 ? "area" : "areas"}`} />
            {areas.map((a, i) => (
              <div
                key={a.id}
                role="button"
                tabIndex={0}
                aria-pressed={a.id === picked}
                aria-label={`Hidden area ${i + 1}. Arrow keys move it, Shift and arrow keys resize it, Delete removes it.`}
                className={`absolute cursor-move border-2 ${a.shape === "oval" ? "rounded-[50%]" : ""} ${a.id === picked ? "border-white outline-2 outline-[#111]" : "border-dashed border-white/80"}`}
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, width: `${a.w * 100}%`, height: `${a.h * 100}%` }}
                onPointerDown={(e) => down(e, "move", a)}
                onFocus={() => setPicked(a.id)}
                onKeyDown={(e) => keys(e, a)}
              />
            ))}
            {chosen &&
              corners.map((c) => (
                <span
                  key={c}
                  data-corner={c}
                  aria-hidden="true"
                  onPointerDown={(e) => down(e, c, chosen)}
                  className={`absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#111] bg-white before:absolute before:-inset-3 before:content-[''] ${c === "nw" || c === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"}`}
                  style={{ left: `${(chosen.x + (c.endsWith("e") ? chosen.w : 0)) * 100}%`, top: `${(chosen.y + (c.startsWith("s") ? chosen.h : 0)) * 100}%` }}
                />
              ))}
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <div>
          <span className="field-label">{chosen ? "Hide the selected area with" : "Hide with"}</span>
          <Segmented<Style> label="Hide with" value={active} onChange={(v) => choose({ style: v })} options={[{ value: "blur", label: "Blur" }, { value: "pixelate", label: "Pixels" }, { value: "solid", label: "Solid" }]} />
          <p className="mt-2 text-xs text-subtle">
            {active === "solid" ? "Replaces everything underneath, so it can't be recovered from the saved photo." : "Fine for faces and backgrounds. For text, numbers and codes, use Solid."}
          </p>
        </div>
        <div>
          <span className="field-label">Shape</span>
          <Segmented<Shape> label="Shape" value={chosen?.shape ?? shape} onChange={(v) => choose({ shape: v })} options={[{ value: "box", label: "Box" }, { value: "oval", label: "Oval" }]} />
        </div>
        {active === "solid" ? (
          <label className="block">
            <span className="field-label">Colour for solid areas</span>
            <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} />
          </label>
        ) : (
          <div>
            <span className="field-label">Strength for blur and pixels</span>
            <Segmented label="Strength" value={String(strength)} onChange={(v) => setStrength(Number(v) as Strength)} options={[{ value: "1", label: "Strong" }, { value: "2", label: "Stronger" }, { value: "3", label: "Strongest" }]} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm" onClick={addMiddle}>
            <Icon d={icons.plus} /> Add an area
          </button>
          <button type="button" className="btn btn-sm" disabled={!chosen} onClick={() => chosen && drop(chosen.id)}>
            <Icon d={icons.trash} /> Remove
          </button>
        </div>
        <div className="flex flex-wrap gap-3 border-t-2 border-ink pt-4">
          <button type="button" className="btn btn-primary" disabled={!areas.length || busy} onClick={() => void save()}>
            {busy ? <Spinner /> : <Icon d={icons.download} />} Download photo
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => { setPhoto(null); setFile(null); setAreas([]); setPicked(""); }}>
            Another photo
          </button>
        </div>
        {!areas.length && <p className="text-sm font-semibold" role="status">Mark at least one area to download.</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    </div>
  );
}
