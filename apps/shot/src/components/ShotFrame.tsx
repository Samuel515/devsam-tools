import { useEffect, useMemo, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Field, Select, Slider } from "@devsam/ui/react/form";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { celebrateResult } from "@devsam/ui/lib/celebrate";
import { baseName, downloadBlob } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { drawShot, type Look } from "../lib/draw";
import { layout, type Frame, type Ratio } from "../lib/layout";

const PREVIEW = 1400;
const BACKGROUNDS: { name: string; colours: string[] }[] = [
  { name: "Sunset", colours: ["#ff9a5a", "#e0457b"] },
  { name: "Ocean", colours: ["#38bdf8", "#3b3fd8"] },
  { name: "Mint", colours: ["#a7f3d0", "#2dd4bf"] },
  { name: "Grape", colours: ["#c084fc", "#6d28d9"] },
  { name: "Peach", colours: ["#ffe8d6", "#ffc9b5"] },
  { name: "Night", colours: ["#3b3f5c", "#12131c"] },
  { name: "Light grey", colours: ["#eceef2"] },
  { name: "White", colours: ["#ffffff"] },
  { name: "Yellow", colours: ["#ffe14d"] },
  { name: "See-through", colours: [] },
];

export default function ShotFrame() {
  const [file, setFile] = useState<File | null>(null);
  const [shot, setShot] = useState<{ full: HTMLCanvasElement; small: HTMLCanvasElement } | null>(null);
  const [frame, setFrame] = useState<Frame>("window-light");
  const [address, setAddress] = useState("");
  const [background, setBackground] = useState(BACKGROUNDS[0]!.colours);
  const [padding, setPadding] = useState(8);
  const [corners, setCorners] = useState(2);
  const [shadow, setShadow] = useState(50);
  const [ratio, setRatio] = useState<Ratio>("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const look: Look = useMemo(() => ({ frame, background, shadow, address }), [frame, background, shadow, address]);
  const l = useMemo(() => shot && layout(shot.full, frame, padding, corners, ratio), [shot, frame, padding, corners, ratio]);
  const k = l ? Math.min(1, PREVIEW / Math.max(l.width, l.height)) : 1;

  useEffect(() => {
    if (!shot || !l) return;
    const id = requestAnimationFrame(() => {
      const c = canvas.current;
      if (!c) return;
      c.width = Math.round(l.width * k);
      c.height = Math.round(l.height * k);
      drawShot(c.getContext("2d")!, shot.small, l, look, k);
    });
    return () => cancelAnimationFrame(id);
  }, [shot, l, look, k]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const open = async (files: File[]) => {
    setBusy(true);
    setError("");
    try {
      const { canvas: full } = await decodeImage(files[0]!);
      const f = Math.min(1, PREVIEW / Math.max(full.width, full.height));
      setShot({ full, small: f < 1 ? resizeCanvas(full, Math.max(1, Math.round(full.width * f)), Math.max(1, Math.round(full.height * f))) : full });
      setFile(files[0]!);
      // Tall screenshots are nearly always from a phone.
      setFrame((old) => (full.height > full.width * 1.6 ? "phone" : old === "phone" ? "window-light" : old));
    } catch (e) {
      setError((e as Error).message || "This picture couldn't be opened.");
    } finally {
      setBusy(false);
    }
  };

  if (!shot || !file || !l)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={IMAGE_ACCEPT} multiple={false} title="Add a screenshot" hint="PNG · JPG · WebP · or paste one straight after taking it" />
        {busy && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const draw = () => {
    const c = document.createElement("canvas");
    c.width = l.width;
    c.height = l.height;
    drawShot(c.getContext("2d")!, shot.full, l, look);
    return c;
  };
  const run = async (work: () => Promise<void>, message: string) => {
    setBusy(true);
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 30));
      await work();
    } catch {
      setError(message);
    } finally {
      setBusy(false);
    }
  };
  const save = (format: "png" | "jpeg") =>
    run(async () => downloadBlob(await encodeImage(draw(), format, { quality: 0.94 }), `${baseName(file.name)}-framed.${format === "png" ? "png" : "jpg"}`), "The picture couldn't be saved. Your device may be low on memory.");
  const copy = async () => {
    setError("");
    try {
      // The picture is passed as a promise, because Safari only allows copying straight after a press.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": encodeImage(draw(), "png") })]);
      setCopied(true);
      celebrateResult();
    } catch {
      setError("This browser didn't allow copying the picture. Download it instead.");
    }
  };
  const own = background.length === 1 ? background[0]! : "#1f4fd8";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <div className={`grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink ${background.length ? "bg-sunken" : "checker"}`}>
          <canvas ref={canvas} className="block max-h-[68vh] max-w-full" role="img" aria-label="Your screenshot in its frame" />
        </div>
        <p className="mt-2 font-mono text-xs text-subtle">{l.width} × {l.height} pixels</p>
      </div>
      <div className="min-w-0 space-y-4">
        <Select<Frame> label="Frame" value={frame} onChange={setFrame} options={[{ value: "window-light", label: "Window, light" }, { value: "window-dark", label: "Window, dark" }, { value: "browser-light", label: "Browser, light" }, { value: "browser-dark", label: "Browser, dark" }, { value: "phone", label: "Phone" }, { value: "none", label: "No frame" }]} />
        {frame.startsWith("browser") && <Field label="Address to show" value={address} onChange={setAddress} placeholder="example.com" maxLength={120} />}
        <div role="group" aria-label="Background">
          <span className="field-label">Background</span>
          <div className="flex flex-wrap items-center gap-2">
            {BACKGROUNDS.map((b) => (
              <button key={b.name} type="button" className={`size-9 rounded-lg border-[2.5px] border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-bg ${b.colours.length ? "" : "checker"}`} style={b.colours.length ? { background: b.colours.length > 1 ? `linear-gradient(135deg, ${b.colours.join(", ")})` : b.colours[0] } : undefined} aria-label={b.name} aria-pressed={b.colours.join() === background.join()} onClick={() => setBackground(b.colours)} />
            ))}
            <input type="color" value={own} aria-label="Another colour" onChange={(e) => setBackground([e.target.value])} />
          </div>
        </div>
        <Slider label="Space around it" unit="%" min={0} max={30} value={padding} onChange={setPadding} />
        {frame !== "phone" && <Slider label="Round corners" min={0} max={10} step={0.5} value={corners} onChange={setCorners} />}
        <Slider label="Shadow" min={0} max={100} step={5} value={shadow} onChange={setShadow} />
        <Select<Ratio> label="Shape" value={ratio} onChange={setRatio} options={[{ value: "auto", label: "Fit the screenshot" }, { value: "16:9", label: "Wide, 16:9" }, { value: "4:3", label: "Slide, 4:3" }, { value: "1:1", label: "Square, 1:1" }, { value: "4:5", label: "Portrait, 4:5" }, { value: "9:16", label: "Tall, 9:16" }]} />
        <div className="flex flex-wrap gap-3 border-t-2 border-ink pt-4">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void save("png")}>{busy ? <Spinner /> : <Icon d={icons.download} />} Download PNG</button>
          {/* JPG can't be see-through. */}
          {background.length > 0 && <button type="button" className="btn" disabled={busy} onClick={() => void save("jpeg")}>JPG</button>}
          <button type="button" className="btn" disabled={busy} onClick={() => void copy()}><Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy"}</button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setShot(null); setFile(null); setError(""); }}>Another screenshot</button>
        </div>
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    </div>
  );
}
