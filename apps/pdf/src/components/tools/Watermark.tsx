import { useEffect, useMemo, useState } from "react";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { baseName } from "@devsam/ui/lib/files";
import { decodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { addWatermark, watermarkCentres, type WatermarkOptions } from "../../lib/pageops";
import { ErrorNote, FileBar, PageImage, PdfDrop, savePdf, usePdf, useWidth } from "./common";

const measure = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;

export default function Watermark() {
  const { loaded, error, busy, open, reset } = usePdf();
  const [o, setO] = useState<WatermarkOptions>({ kind: "text", text: "CONFIDENTIAL", size: 56, imageScale: 0.4, color: "#dc2626", opacity: 0.25, angle: 45, tiled: false });
  const [img, setImg] = useState<{ url: string; w: number; h: number } | null>(null);
  const [page, setPage] = useState({ w: 595, h: 842 });
  const [working, setWorking] = useState(false);
  const [saveError, setSaveError] = useState("");
  const { ref, width } = useWidth<HTMLDivElement>();
  const set = (p: Partial<WatermarkOptions>) => setO((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (!loaded) return;
    loaded.doc.getPage(1).then((pg) => {
      const vp = pg.getViewport({ scale: 1 });
      setPage({ w: vp.width, h: vp.height });
    });
  }, [loaded]);

  // Mark size in page units, matching what the export draws.
  const mark = useMemo(() => {
    if (o.kind === "image") return img ? { w: page.w * o.imageScale, h: (page.w * o.imageScale * img.h) / img.w } : { w: 0, h: 0 };
    if (!measure) return { w: o.text.length * o.size * 0.6, h: o.size * 0.72 };
    measure.font = `bold ${o.size}px Arial, Helvetica, sans-serif`;
    return { w: measure.measureText(o.text).width, h: o.size * 0.72 };
  }, [o.kind, o.text, o.size, o.imageScale, img, page.w]);

  if (!loaded) return <PdfDrop open={open} busy={busy} error={error} title="Drop a PDF to watermark" />;

  const k = width / page.w;
  const centres = watermarkCentres(page.w, page.h, mark.w, mark.h, o.angle, o.tiled);

  const pickImage = async (file?: File) => {
    if (!file) return;
    const d = await decodeImage(file);
    const s = Math.min(1, 1600 / Math.max(d.width, d.height));
    const c = s < 1 ? resizeCanvas(d.canvas, Math.round(d.width * s), Math.round(d.height * s)) : d.canvas;
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    setImg({ url: URL.createObjectURL(blob), w: c.width, h: c.height });
    set({ kind: "image", image: { bytes: new Uint8Array(await blob.arrayBuffer()), png: true } });
  };

  const run = async () => {
    setWorking(true);
    setSaveError("");
    try {
      if (o.kind === "text" && !o.text.trim()) throw new Error("Type the watermark text first.");
      if (o.kind === "image" && !o.image) throw new Error("Choose an image for the watermark first.");
      savePdf(await addWatermark(loaded.buf, o), `${baseName(loaded.file.name)}-watermarked.pdf`);
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileBar file={loaded.file} pages={loaded.doc.numPages} onReset={reset} />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="space-y-5">
          <Segmented<"text" | "image">
            label="Watermark type"
            value={o.kind}
            onChange={(kind) => set({ kind })}
            options={[
              { value: "text", label: "Text" },
              { value: "image", label: "Image" },
            ]}
          />
          {o.kind === "text" ? (
            <>
              <label className="block">
                <span className="field-label">Text</span>
                <input className="input w-full" value={o.text} onChange={(e) => set({ text: e.target.value })} maxLength={80} />
              </label>
              <div className="flex flex-wrap gap-2">
                {["CONFIDENTIAL", "DRAFT", "COPY", "SAMPLE", "DO NOT COPY"].map((t) => (
                  <button key={t} type="button" className="pill hover:text-fg" onClick={() => set({ text: t })}>
                    {t}
                  </button>
                ))}
              </div>
              <Range label="Size" value={o.size} min={12} max={140} step={2} onChange={(size) => set({ size })} unit=" pt" />
              <div className="flex items-center gap-2">
                <span className="field-label mb-0">Colour</span>
                {["#dc2626", "#6b7280", "#111111", "#1d4ed8", "#16a34a"].map((c) => (
                  <button key={c} type="button" aria-label={c} onClick={() => set({ color: c })} className={`size-7 rounded-full border-2 ${o.color === c ? "border-accent" : "border-line"}`} style={{ background: c }} />
                ))}
              </div>
            </>
          ) : (
            <>
              <label className="btn w-fit cursor-pointer">
                <Icon d={icons.plus} /> {img ? "Change image" : "Choose an image"}
                <input type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => void pickImage(e.target.files?.[0])} />
              </label>
              <Range label="Width" value={Math.round(o.imageScale * 100)} min={10} max={100} step={5} onChange={(v) => set({ imageScale: v / 100 })} unit="% of page" />
            </>
          )}
          <Range label="Transparency" value={Math.round(o.opacity * 100)} min={5} max={100} step={5} onChange={(v) => set({ opacity: v / 100 })} unit="% visible" />
          <Range label="Angle" value={o.angle} min={-90} max={90} step={5} onChange={(angle) => set({ angle })} unit="°" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={o.tiled} onChange={(e) => set({ tiled: e.target.checked })} />
            Repeat across the page
          </label>
          <button type="button" className="btn btn-primary" disabled={working} onClick={() => void run()}>
            {working ? <Spinner /> : <Icon d={icons.download} />} Add watermark
          </button>
          {saveError && <ErrorNote>{saveError}</ErrorNote>}
        </div>

        <div>
          <p className="field-label">Preview · page 1</p>
          <div ref={ref} className="relative overflow-hidden rounded-lg border border-line shadow-sm">
            {width > 0 && <PageImage doc={loaded.doc} pageNumber={1} width={width} />}
            {width > 0 &&
              centres.map((c, i) => (
                <div
                  key={i}
                  className="pointer-events-none absolute"
                  style={{
                    left: c.x * k,
                    top: c.y * k,
                    width: mark.w * k,
                    height: mark.h * k,
                    transform: `translate(-50%, -50%) rotate(${-o.angle}deg)`,
                    opacity: o.opacity,
                  }}
                >
                  {o.kind === "text" ? (
                    <span className="block whitespace-nowrap font-bold" style={{ fontFamily: "Arial, Helvetica, sans-serif", fontSize: o.size * k, color: o.color, lineHeight: `${mark.h * k}px`, marginTop: -o.size * k * 0.02 }}>
                      {o.text}
                    </span>
                  ) : (
                    img && <img src={img.url} alt="" className="h-full w-full" />
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Range({ label, value, min, max, step, onChange, unit }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; unit: string }) {
  return (
    <label className="block">
      <span className="field-label flex justify-between">
        <span>{label}</span>
        <span className="font-mono normal-case">
          {value}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
    </label>
  );
}
