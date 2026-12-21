import { useMemo, useState } from "react";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import { barcodeSize, barcodeSvg, encode, startLook, symbologies, type Barcode, type Look, type Symbology } from "../lib/barcode";

const samples: Record<Symbology, string> = { ean13: "4006381333931", upca: "036000291452", ean8: "73513537", code128: "SKU-00123" };
const hints: Record<Symbology, string> = {
  ean13: "13 digits, used on retail products in most countries. Type 12 and the last digit is worked out.",
  upca: "12 digits, used on retail products in the US and Canada. Type 11 and the last digit is worked out.",
  ean8: "8 digits, for small packs. Type 7 and the last digit is worked out.",
  code128: "Letters, digits and symbols, for stock, parts and delivery labels.",
};
const MOST = 200;
const nameOf = (t: Symbology) => symbologies.find((s) => s.id === t)!.name;
const fileOf = (b: Barcode, ext: string) => `barcode-${b.value.replace(/[^\w-]+/g, "_")}.${ext}`;
const srcOf = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Draws the SVG so that every bar is a whole number of pixels wide. */
async function png(b: Barcode, look: Look, dots: number): Promise<Blob> {
  const { w, h } = barcodeSize(b, look);
  const c = document.createElement("canvas");
  c.width = w * dots;
  c.height = Math.round(h * dots);
  const img = new Image();
  img.src = srcOf(barcodeSvg(b, look).replace(/width="[^"]+mm" height="[^"]+mm"/, `width="${c.width}" height="${c.height}" preserveAspectRatio="none"`));
  await img.decode();
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error("Your browser couldn't make the image."))), "image/png"));
}

export default function BarcodeMaker() {
  const [type, setType] = useState<Symbology>("ean13");
  const [text, setText] = useState("");
  const [look, setLook] = useState<Look>(startLook);
  const [dots, setDots] = useState("8");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { codes, wrong, typed } = useMemo(() => {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const codes: Barcode[] = [], wrong: string[] = [];
    if (lines.length > MOST) wrong.push(`That's ${lines.length} barcodes. Make up to ${MOST} at a time.`);
    lines.slice(0, MOST).forEach((l, i) => {
      try {
        codes.push(encode(type, l));
      } catch (e) {
        wrong.push(`${lines.length > 1 ? `Line ${i + 1}: ` : ""}${(e as Error).message}`);
      }
    });
    return { codes, wrong, typed: lines.length > 0 };
  }, [type, text]);
  const shown = codes.length ? codes.slice(0, 6) : typed ? [] : [encode(type, samples[type])];
  const size = shown[0] && barcodeSize(shown[0], look);
  const ready = codes.length > 0 && !wrong.length && !busy;

  const save = async (ext: "png" | "svg") => {
    setBusy(true);
    setError("");
    try {
      const files: { name: string; blob: Blob }[] = [];
      for (const b of codes) files.push({ name: fileOf(b, ext), blob: ext === "svg" ? new Blob([barcodeSvg(b, look)], { type: "image/svg+xml" }) : await png(b, look, Number(dots)) });
      if (files.length === 1) downloadBlob(files[0]!.blob, files[0]!.name);
      else downloadBlob(await zipBlobs(files), "barcodes.zip");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-8">
      <div className="min-w-0 space-y-4">
        <Select<Symbology> className="max-w-72" label="Barcode type" value={type} onChange={setType} options={symbologies.map((s) => ({ value: s.id, label: s.name }))} />
        <Field
          label={type === "code128" ? "Text or number" : "Product number"}
          rows={4}
          value={text}
          onChange={setText}
          placeholder={samples[type]}
          hint={`${hints[type]} For several barcodes, put each on its own line.`}
        />
        <label className="block max-w-80">
          <span className="field-label">
            Printed size: {look.scale}%{size ? ` (${size.widthMm.toFixed(1)} × ${size.heightMm.toFixed(1)} mm)` : ""}
          </span>
          <input type="range" min={80} max={200} step={5} value={look.scale} onChange={(e) => setLook({ ...look, scale: Number(e.target.value) })} />
        </label>
        <label className="block max-w-80">
          <span className="field-label">Bar height: {look.height}%</span>
          <input type="range" min={40} max={100} step={5} value={look.height} onChange={(e) => setLook({ ...look, height: Number(e.target.value) })} />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={look.text} onChange={(e) => setLook({ ...look, text: e.target.checked })} /> Show the number under the bars
        </label>
      </div>

      <div className="min-w-0 space-y-4">
        <div className="grid gap-4 rounded-xl border-[2.5px] border-ink bg-white p-4">
          {shown.map((b, i) => (
            <img key={`${b.value}-${i}`} src={srcOf(barcodeSvg(b, look))} alt={`${nameOf(b.type)} barcode for ${b.value}`} className="mx-auto h-auto w-full max-w-72" />
          ))}
          {!shown.length && <p className="py-10 text-center text-sm font-semibold text-[#555]">Your barcode shows here.</p>}
          {codes.length > 6 && <p className="text-center text-sm font-semibold text-[#111]">and {codes.length - 6} more</p>}
        </div>
        <div>
          <span className="field-label">PNG sharpness</span>
          <Segmented label="PNG sharpness" value={dots} onChange={setDots} options={[{ value: "4", label: "Screen" }, { value: "8", label: "Print" }, { value: "16", label: "Large print" }]} />
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => void save("png")}>
            {busy ? <Spinner /> : <Icon d={icons.download} />} PNG
          </button>
          <button type="button" className="btn" disabled={!ready} onClick={() => void save("svg")}>
            <Icon d={icons.download} /> SVG
          </button>
        </div>
        {!typed && <p className="text-sm font-semibold" role="status">Showing a sample. Type your number to download.</p>}
        {wrong.length > 0 && (
          <ul className="text-sm font-semibold text-danger" role="alert">
            {wrong.slice(0, 5).map((w) => <li key={w}>{w}</li>)}
            {wrong.length > 5 && <li>and {wrong.length - 5} more</li>}
          </ul>
        )}
        {look.scale < 100 && <p className="text-xs text-subtle">Below 100%, print at high quality and test the barcode before a full run.</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    </div>
  );
}
