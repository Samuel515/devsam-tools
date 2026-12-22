import { useEffect, useMemo, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Select, Slider } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner, useCopy } from "@devsam/ui/react/ui";
import { baseName, downloadBlob } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { contrast, exportAs, fromHex, mainColours, textOn, toHex, write, type Export, type Notation, type Rgb } from "../lib/palette";

type EyeDropperLike = new () => { open: () => Promise<{ sRGBHex: string }> };
const PREVIEW = 1400;

function Swatch({ rgb, as, share, onRemove }: { rgb: Rgb; as: Notation; share?: number; onRemove?: () => void }) {
  const { copied, copy } = useCopy();
  const ink = textOn(rgb), code = write(rgb, as);
  return (
    <li className="relative">
      <button type="button" className="flex h-24 w-full flex-col justify-end rounded-xl border-[2.5px] border-ink p-2.5 text-left" style={{ backgroundColor: toHex(rgb), color: ink }} aria-label={`Copy ${code}`} onClick={() => void copy(code)}>
        <span className="font-mono text-sm font-bold break-all">{copied ? "Copied" : code}</span>
        <span className="text-xs">{share !== undefined ? `${share < 0.01 ? "under 1" : Math.round(share * 100)}% of the picture` : "Picked by you"}</span>
        <span className="text-xs">{ink === "#000000" ? "Black" : "White"} text on it: {contrast(rgb, fromHex(ink)).toFixed(1)} to 1</span>
      </button>
      {onRemove && (
        <button type="button" className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-lg" style={{ color: ink }} aria-label={`Remove ${code}`} onClick={onRemove}>
          <Icon d={icons.close} />
        </button>
      )}
    </li>
  );
}

export default function PalettePicker() {
  const [file, setFile] = useState<File | null>(null);
  const [picture, setPicture] = useState<{ shown: HTMLCanvasElement; tiny: Uint8ClampedArray } | null>(null);
  const [count, setCount] = useState(6);
  const [as, setAs] = useState<Notation>("hex");
  const [picked, setPicked] = useState<string[]>([]);
  const [kind, setKind] = useState<Export>("css");
  const [spot, setSpot] = useState<{ x: number; y: number; hex: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dropper, setDropper] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { copied, copy } = useCopy();
  useEffect(() => setDropper("EyeDropper" in window), []);

  const main = useMemo(() => (picture ? mainColours(picture.tiny, count) : []), [picture, count]);
  // A picked colour that's also a main colour is only listed once.
  const extra = picked.filter((h) => !main.some((c) => c.hex === h));
  const all = [...main.map((c) => c.rgb), ...extra.map(fromHex)];

  useEffect(() => {
    const c = canvas.current;
    if (!c || !picture) return;
    c.width = picture.shown.width;
    c.height = picture.shown.height;
    c.getContext("2d", { willReadFrequently: true })!.drawImage(picture.shown, 0, 0);
  }, [picture]);

  const open = async (files: File[]) => {
    setBusy(true);
    setError("");
    try {
      const { canvas: full } = await decodeImage(files[0]!);
      const fit = (max: number) => {
        const k = Math.min(1, max / Math.max(full.width, full.height));
        return k < 1 ? resizeCanvas(full, Math.max(1, Math.round(full.width * k)), Math.max(1, Math.round(full.height * k))) : full;
      };
      const t = fit(240);
      setPicture({ shown: fit(PREVIEW), tiny: t.getContext("2d")!.getImageData(0, 0, t.width, t.height).data });
      setFile(files[0]!);
      setPicked([]);
      setSpot(null);
    } catch (e) {
      setError((e as Error).message || "This picture couldn't be opened.");
    } finally {
      setBusy(false);
    }
  };

  if (!picture || !file)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={IMAGE_ACCEPT} multiple={false} title="Add a picture" hint="Photo, logo or screenshot · JPG · PNG · SVG · WebP · HEIC" />
        {busy && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const add = (hex: string) => setPicked((l) => (l.includes(hex) ? l : [...l, hex].slice(-24)));
  /** Reads the pixel at a place in the picture. Clear pixels have no colour. */
  const read = (x: number, y: number) => {
    const c = canvas.current!;
    const px = Math.min(c.width - 1, Math.max(0, Math.floor(x))), py = Math.min(c.height - 1, Math.max(0, Math.floor(y)));
    const [r, g, b, a] = c.getContext("2d")!.getImageData(px, py, 1, 1).data;
    const hex = a! < 128 ? "" : toHex([r!, g!, b!]);
    setSpot({ x: px, y: py, hex });
    return hex;
  };
  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return read(((e.clientX - r.left) / r.width) * picture.shown.width, ((e.clientY - r.top) / r.height) * picture.shown.height);
  };
  const anywhere = async () => {
    try {
      add((await new (window as unknown as { EyeDropper: EyeDropperLike }).EyeDropper().open()).sRGBHex.toLowerCase());
    } catch {
      // Closed without picking.
    }
  };
  const swatches = async () => {
    const c = document.createElement("canvas"), w = 260, h = 340;
    c.width = w * all.length;
    c.height = h;
    const ctx = c.getContext("2d")!;
    all.forEach((rgb, i) => {
      ctx.fillStyle = toHex(rgb);
      ctx.fillRect(i * w, 0, w, h);
      ctx.fillStyle = textOn(rgb);
      ctx.font = "bold 26px ui-monospace, Consolas, monospace";
      ctx.fillText(write(rgb, "hex"), i * w + 20, h - 58);
      ctx.font = "17px ui-monospace, Consolas, monospace";
      ctx.fillText(write(rgb, "rgb"), i * w + 20, h - 28);
    });
    downloadBlob(await encodeImage(c, "png"), `${baseName(file.name)}-palette.png`);
  };
  const code = exportAs(all, kind, as);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 truncate font-bold">{file.name}</p>
        <button type="button" className="btn btn-sm" onClick={() => { setPicture(null); setFile(null); }}>Another picture</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="checker relative grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink">
            <div className="relative max-w-full">
              <canvas
                ref={canvas}
                className="block max-h-[56vh] max-w-full cursor-crosshair"
                tabIndex={0}
                role="application"
                aria-label="Your picture. Press a spot to pick its colour. With a keyboard, move with the arrow keys and press Enter."
                onPointerMove={(e) => void at(e)}
                onClick={(e) => { const hex = at(e as unknown as React.PointerEvent); if (hex) add(hex); }}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 25 : 5;
                  const by: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
                  const p = spot ?? { x: picture.shown.width / 2, y: picture.shown.height / 2, hex: "" };
                  if (by[e.key]) {
                    e.preventDefault();
                    read(p.x + by[e.key]![0], p.y + by[e.key]![1]);
                  } else if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    const hex = read(p.x, p.y);
                    if (hex) add(hex);
                  }
                }}
              />
              {spot && <span aria-hidden="true" className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white [box-shadow:0_0_0_2px_#111]" style={{ left: `${((spot.x + 0.5) / picture.shown.width) * 100}%`, top: `${((spot.y + 0.5) / picture.shown.height) * 100}%` }} />}
            </div>
          </div>
          <div className="flex min-h-10 flex-wrap items-center gap-3 text-sm">
            {spot?.hex ? (
              <span className="flex items-center gap-2 font-mono font-bold"><span className="size-7 rounded-md border-2 border-ink" style={{ backgroundColor: spot.hex }} /> {write(fromHex(spot.hex), as)}</span>
            ) : (
              <span>Press the picture to pick a colour.</span>
            )}
            {dropper && <button type="button" className="btn btn-sm" onClick={() => void anywhere()}>Pick from anywhere on screen</button>}
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Slider label="Main colours" min={3} max={12} value={count} onChange={setCount} />
            <div>
              <span className="field-label">Write them as</span>
              <Segmented<Notation> label="Write them as" value={as} onChange={setAs} options={[{ value: "hex", label: "HEX" }, { value: "rgb", label: "RGB" }, { value: "hsl", label: "HSL" }]} />
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Colours">
            {main.map((c) => <Swatch key={c.hex} rgb={c.rgb} as={as} share={c.share} />)}
            {extra.map((h) => <Swatch key={`p${h}`} rgb={fromHex(h)} as={as} onRemove={() => setPicked(picked.filter((x) => x !== h))} />)}
          </ul>
          {!all.length && <p className="text-sm font-semibold">This picture is completely see-through.</p>}
          {main.length > 0 && main.length < count && <p className="text-xs text-subtle">Only {main.length} {main.length === 1 ? "colour covers" : "colours cover"} enough of this picture to count. Press the picture to add others.</p>}
          <p className="text-xs text-subtle">Press a colour to copy its code. Text is easy to read from about 4.5 to 1.</p>
        </div>
      </div>
      {all.length > 0 && (
        <div className="space-y-3 border-t-2 border-ink pt-5">
          <div className="flex flex-wrap items-end gap-3">
            <Select<Export> className="w-56" label="Use them in" value={kind} onChange={setKind} options={[{ value: "css", label: "CSS variables" }, { value: "tailwind", label: "Tailwind CSS 4 theme" }, { value: "json", label: "JSON" }, { value: "list", label: "Plain list" }]} />
            <button type="button" className="btn btn-primary" onClick={() => void copy(code)}><Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy all"}</button>
            <button type="button" className="btn" onClick={() => void swatches()}><Icon d={icons.download} /> Swatch picture</button>
          </div>
          <pre tabIndex={0} className="max-h-72 overflow-auto rounded-xl border-[2.5px] border-ink bg-elev p-3 font-mono text-[13px]">{code}</pre>
        </div>
      )}
    </div>
  );
}
