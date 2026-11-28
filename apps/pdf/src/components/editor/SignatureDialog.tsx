import { useEffect, useRef, useState } from "react";
import "@fontsource/dancing-script/600.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/caveat/600.css";
import "@fontsource/sacramento/400.css";
import { Icon, icons, Segmented, Spinner, useStored } from "@devsam/ui/react/ui";
import { decodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { removePaper } from "@devsam/ui/lib/ink";

export type Signature = { src: string; w: number; h: number };

type Tab = "upload" | "draw" | "type";

const INK = [
  { label: "Black", value: "#111111" },
  { label: "Blue", value: "#1d3fbf" },
  { label: "Red", value: "#c81e1e" },
];

const HANDS = [
  { family: "Dancing Script", weight: 600 },
  { family: "Great Vibes", weight: 400 },
  { family: "Caveat", weight: 600 },
  { family: "Sacramento", weight: 400 },
];

/** Crops transparent margins (with a little padding) and returns a PNG. */
function trim(c: HTMLCanvasElement, pad = 6): Signature | null {
  const ctx = c.getContext("2d")!;
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! > 10) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(width - 1, x1 + pad);
  y1 = Math.min(height - 1, y1 + pad);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d")!.drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { src: out.toDataURL("image/png"), w: out.width, h: out.height };
}

/** Recolours every visible pixel, keeping its transparency. */
function recolor(c: HTMLCanvasElement, color: string) {
  const ctx = c.getContext("2d")!;
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = "source-over";
}

export function SignatureDialog({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (s: Signature) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("upload");
  const [saved, setSaved] = useStored<Signature[]>("pdf-signatures", []);
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const use = (s: Signature | null) => {
    if (!s) return;
    if (remember && !saved.some((x) => x.src === s.src)) setSaved([s, ...saved].slice(0, 4));
    onPick(s);
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="sig-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="confirm-dialog m-auto w-[min(36rem,calc(100vw-1.5rem))] rounded-2xl border border-line-strong bg-elev p-0 text-fg shadow-2xl"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="sig-title" className="text-lg font-semibold tracking-tight">
            Add your signature
          </h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <Icon d={icons.close} />
          </button>
        </div>

        {saved.length > 0 && (
          <div className="mt-4">
            <p className="field-label">Saved in this browser</p>
            <div className="flex flex-wrap gap-2">
              {saved.map((s, i) => (
                <div key={i} className="group relative">
                  <button type="button" onClick={() => onPick(s)} className="checker relative block h-14 w-32 overflow-hidden rounded-lg border border-line hover:border-accent" aria-label={`Use saved signature ${i + 1}`}>
                    <img src={s.src} alt="" className="absolute inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)] object-contain" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSaved(saved.filter((_, j) => j !== i))}
                    className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full border border-line bg-elev text-subtle opacity-0 group-hover:opacity-100 focus:opacity-100"
                    aria-label="Delete saved signature"
                  >
                    <Icon d={icons.close} className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          <Segmented<Tab>
            label="Signature method"
            value={tab}
            onChange={setTab}
            options={[
              { value: "upload", label: "Upload" },
              { value: "draw", label: "Draw" },
              { value: "type", label: "Type" },
            ]}
          />
        </div>

        <div className="mt-4">
          {tab === "upload" && <UploadTab onUse={use} />}
          {tab === "draw" && <DrawTab onUse={use} />}
          {tab === "type" && <TypeTab onUse={use} />}
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Save for next time (stored only in this browser)
        </label>
      </div>
    </dialog>
  );
}

function InkPicker({ value, onChange, original }: { value: string; onChange: (v: string) => void; original?: boolean }) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Ink colour">
      {original && (
        <button type="button" onClick={() => onChange("")} className={`btn btn-sm h-7 ${value === "" ? "border-accent" : ""}`}>
          Original
        </button>
      )}
      {INK.map((c) => (
        <button
          key={c.value}
          type="button"
          onClick={() => onChange(c.value)}
          aria-label={c.label}
          title={c.label}
          className={`size-7 rounded-full border-2 ${value === c.value ? "border-accent" : "border-line"}`}
          style={{ background: c.value }}
        />
      ))}
    </div>
  );
}

function UploadTab({ onUse }: { onUse: (s: Signature | null) => void }) {
  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [clean, setClean] = useState(true);
  const [strength, setStrength] = useState(0.6);
  const [ink, setInk] = useState("");
  const [result, setResult] = useState<Signature | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!source) return;
    const t = setTimeout(() => {
      let c: HTMLCanvasElement;
      if (clean) c = removePaper(source, strength);
      else {
        c = document.createElement("canvas");
        c.width = source.width;
        c.height = source.height;
        c.getContext("2d")!.drawImage(source, 0, 0);
      }
      if (ink) recolor(c, ink);
      setResult(trim(c) ?? { src: c.toDataURL("image/png"), w: c.width, h: c.height });
    }, 120);
    return () => clearTimeout(t);
  }, [source, clean, strength, ink]);

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const d = await decodeImage(file);
      const s = Math.min(1, 1600 / Math.max(d.width, d.height));
      setSource(s < 1 ? resizeCanvas(d.canvas, Math.round(d.width * s), Math.round(d.height * s)) : d.canvas);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {!source ? (
        <label className="dropzone flex cursor-pointer flex-col items-center gap-2 rounded-xl px-4 py-8 text-center">
          {busy ? <Spinner className="size-5 text-accent" /> : <Icon d={icons.plus} className="size-5 text-accent" />}
          <span className="text-sm font-medium">Choose a photo or scan of your signature</span>
          <span className="text-xs text-subtle">Sign on white paper and take a clear photo. The paper is removed automatically.</span>
          <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
      ) : (
        <div className="space-y-3">
          <div className="checker relative h-36 overflow-hidden rounded-xl border border-line">
            {result ? <img src={result.src} alt="Signature preview" className="absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] object-contain" /> : <Spinner className="absolute top-1/2 left-1/2 size-5 -translate-1/2 text-accent" />}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={clean} onChange={(e) => setClean(e.target.checked)} />
            Remove paper background
          </label>
          {clean && (
            <div>
              <input type="range" min={0} max={1} step={0.05} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="w-full accent-[var(--accent)]" aria-label="Clean-up strength" />
              <div className="flex justify-between text-xs text-subtle">
                <span>Keep faint strokes</span>
                <span>Remove more</span>
              </div>
            </div>
          )}
          <InkPicker value={ink} onChange={setInk} original />
          <div className="flex justify-between gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSource(null); setResult(null); }}>
              Choose another
            </button>
            <button type="button" className="btn btn-primary" disabled={!result} onClick={() => onUse(result)}>
              Use signature
            </button>
          </div>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

function DrawTab({ onUse }: { onUse: (s: Signature | null) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ink, setInk] = useState(INK[0]!.value);
  const [empty, setEmpty] = useState(true);
  const strokes = useRef<{ x: number; y: number }[][]>([]);

  const redraw = () => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6 * (c.width / c.clientWidth);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes.current) {
      ctx.beginPath();
      ctx.moveTo(s[0]!.x, s[0]!.y);
      if (s.length === 1) ctx.lineTo(s[0]!.x + 0.1, s[0]!.y);
      for (let i = 1; i < s.length - 1; i++) {
        const mx = (s[i]!.x + s[i + 1]!.x) / 2;
        const my = (s[i]!.y + s[i + 1]!.y) / 2;
        ctx.quadraticCurveTo(s[i]!.x, s[i]!.y, mx, my);
      }
      if (s.length > 1) ctx.lineTo(s.at(-1)!.x, s.at(-1)!.y);
      ctx.stroke();
    }
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1) * 1.5;
    c.width = Math.round(c.clientWidth * dpr);
    c.height = Math.round(c.clientHeight * dpr);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(redraw, [ink]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <canvas
          ref={canvas}
          className="h-44 w-full touch-none rounded-xl border border-line bg-white"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            strokes.current.push([point(e)]);
            setEmpty(false);
            redraw();
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            strokes.current.at(-1)!.push(point(e));
            redraw();
          }}
          aria-label="Draw your signature"
        />
        {empty && <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-neutral-400">Sign here with your finger or mouse</p>}
        <div className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-dashed border-neutral-300" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <InkPicker value={ink} onChange={setInk} />
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { strokes.current = []; setEmpty(true); redraw(); }}>
            Clear
          </button>
          <button type="button" className="btn btn-primary" disabled={empty} onClick={() => canvas.current && onUse(trim(canvas.current, 8))}>
            Use signature
          </button>
        </div>
      </div>
    </div>
  );
}

function TypeTab({ onUse }: { onUse: (s: Signature | null) => void }) {
  const [name, setName] = useState("");
  const [hand, setHand] = useState(0);
  const [ink, setInk] = useState(INK[0]!.value);

  const make = async () => {
    const h = HANDS[hand]!;
    const font = `${h.weight} 140px "${h.family}"`;
    await document.fonts.load(font, name);
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    ctx.font = font;
    c.width = Math.ceil(ctx.measureText(name).width + 80);
    c.height = 260;
    ctx.font = font;
    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    ctx.fillText(name, 40, 130);
    onUse(trim(c, 10));
  };

  return (
    <div className="space-y-3">
      <input className="input w-full" placeholder="Type your name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" autoFocus />
      <div className="grid grid-cols-2 gap-2">
        {HANDS.map((h, i) => (
          <button
            key={h.family}
            type="button"
            onClick={() => setHand(i)}
            aria-pressed={hand === i}
            className={`truncate rounded-xl border-2 bg-white px-3 py-2 text-left text-2xl ${hand === i ? "border-accent" : "border-line"}`}
            style={{ fontFamily: `"${h.family}"`, fontWeight: h.weight, color: ink }}
          >
            {name || "Your Name"}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <InkPicker value={ink} onChange={setInk} />
        <button type="button" className="btn btn-primary" disabled={!name.trim()} onClick={() => void make()}>
          Use signature
        </button>
      </div>
    </div>
  );
}
