import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Colours, Field, Select } from "@devsam/ui/react/form";
import { LogoField } from "@devsam/ui/react/LogoField";
import { Icon, icons, Segmented, Spinner, useStored } from "@devsam/ui/react/ui";
import { downloadBlob, uid, zipBlobs } from "@devsam/ui/lib/files";
import { decodeImage, IMAGE_ACCEPT, resizeCanvas, thumbnail } from "@devsam/ui/lib/image";
import { savePhoto } from "@devsam/ui/lib/photo";
import { problem, spots, startSettings, type Settings } from "../lib/place";
import { stamp } from "../lib/stamp";

/** `small` is a reduced copy for the preview. Full-size photos are opened one at a time when saving. */
type Photo = { id: string; file: File; small?: HTMLCanvasElement; thumb?: string; error?: string };

const PREVIEW = 1200;
const presets = [
  { value: "#ffffff", name: "White" },
  { value: "#111111", name: "Black" },
  { value: "#f2b705", name: "Yellow" },
  { value: "#d62828", name: "Red" },
];

function Slider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="block min-w-0">
      <span className="field-label">
        {label}: {value}
        {unit}
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function Watermarker() {
  const [stored, setStored] = useStored<Settings>("devsam-watermark", startSettings);
  const s = { ...startSettings, ...stored };
  const set = (patch: Partial<Settings>) => setStored((x) => ({ ...startSettings, ...x, ...patch }));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [current, setCurrent] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [view, setView] = useState("");
  const urls = useRef(new Set<string>());
  const stop = useRef(false);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const add = async (files: File[]) => {
    const fresh: Photo[] = files.map((file) => ({ id: uid(), file }));
    setPhotos((l) => [...l, ...fresh]);
    setCurrent((c) => c || fresh[0]!.id);
    for (const f of fresh) {
      let patch: Partial<Photo>;
      try {
        const d = await decodeImage(f.file);
        const k = Math.min(1, PREVIEW / Math.max(d.width, d.height));
        const small = resizeCanvas(d.canvas, Math.max(1, Math.round(d.width * k)), Math.max(1, Math.round(d.height * k)));
        const thumb = await thumbnail({ canvas: small, width: small.width, height: small.height });
        urls.current.add(thumb);
        patch = { small, thumb };
      } catch (e) {
        patch = { error: (e as Error).message || "This photo couldn't be opened." };
      }
      setPhotos((l) => l.map((p) => (p.id === f.id ? { ...p, ...patch } : p)));
    }
  };

  const remove = (id: string) => {
    const left = photos.filter((p) => p.id !== id);
    const gone = photos.find((p) => p.id === id);
    if (gone?.thumb) {
      URL.revokeObjectURL(gone.thumb);
      urls.current.delete(gone.thumb);
    }
    setPhotos(left);
    if (current === id) setCurrent(left[0]?.id ?? "");
  };

  const wrong = problem(s);
  const photo = photos.find((p) => p.id === current);
  const small = photo?.small;
  const key = JSON.stringify(s);
  useEffect(() => {
    if (!small) return setView("");
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const c = document.createElement("canvas");
        c.width = small.width;
        c.height = small.height;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(small, 0, 0);
        if (!wrong) await stamp(c, s);
        if (!stale) setView(c.toDataURL("image/jpeg", 0.88));
      } catch {
        if (!stale) setError("The preview couldn't be drawn. Try another logo.");
      }
    }, 80);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [small, key]);

  const good = photos.filter((p) => !p.error);
  const opening = good.some((p) => !p.small);
  const save = async () => {
    setError("");
    stop.current = false;
    const out: { name: string; blob: Blob }[] = [];
    const failed: string[] = [];
    try {
      for (const [i, p] of good.entries()) {
        if (stop.current) return;
        setProgress(good.length > 1 ? `Stamping ${i + 1} of ${good.length}…` : "Stamping…");
        try {
          const { canvas } = await decodeImage(p.file);
          await stamp(canvas, s);
          out.push(await savePhoto(canvas, p.file, "watermarked"));
        } catch {
          failed.push(p.file.name);
        }
        await new Promise((r) => setTimeout(r, 0));
      }
      if (failed.length) setError(`Couldn't stamp ${failed.join(", ")}.`);
      if (out.length === 1) downloadBlob(out[0]!.blob, out[0]!.name);
      else if (out.length) downloadBlob(await zipBlobs(out), "watermarked-photos.zip");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress("");
    }
  };

  if (!photos.length) return <Dropzone onFiles={(f) => void add(f)} accept={IMAGE_ACCEPT} title="Add your photos" hint="JPG · PNG · WebP · HEIC, one or many" />;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-4">
        <div className="grid min-h-48 place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink bg-sunken">
          {photo?.error ? (
            <p className="p-6 text-sm font-semibold text-danger" role="alert">{photo.error}</p>
          ) : view ? (
            <img src={view} alt={`Preview of ${photo?.file.name ?? "the photo"} with the watermark`} className="max-h-[60vh] w-auto max-w-full" />
          ) : (
            <Spinner />
          )}
        </div>
        <ul className="flex gap-3 overflow-x-auto p-1.5">
          {photos.map((p) => (
            <li key={p.id} className="relative shrink-0">
              <button
                type="button"
                className="checker grid size-16 place-items-center overflow-hidden rounded-lg border-2 border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-bg"
                aria-pressed={p.id === current}
                aria-label={`Show ${p.file.name}`}
                onClick={() => setCurrent(p.id)}
              >
                {p.thumb ? <img src={p.thumb} alt="" className="size-full object-cover" /> : p.error ? <span className="font-bold text-danger">!</span> : <Spinner />}
              </button>
              <button type="button" className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full border-2 border-[#111] bg-white text-[#111]" aria-label={`Remove ${p.file.name}`} onClick={() => remove(p.id)}>
                <Icon d={icons.close} className="size-3" />
              </button>
            </li>
          ))}
          <li className="shrink-0">
            <label className="grid size-16 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-ink" title="Add more photos">
              <Icon d={icons.plus} />
              <span className="sr-only">Add more photos</span>
              <input
                type="file"
                multiple
                accept={IMAGE_ACCEPT}
                className="sr-only"
                onChange={(e) => {
                  const f = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (f.length) void add(f);
                }}
              />
            </label>
          </li>
        </ul>
      </div>

      <div className="min-w-0 space-y-4">
        <Segmented label="Watermark type" value={s.kind} onChange={(kind) => set({ kind })} options={[{ value: "text", label: "Text" }, { value: "logo", label: "Logo" }]} />
        {s.kind === "text" ? (
          <>
            <Field label="Text" rows={2} value={s.text} onChange={(text) => set({ text })} placeholder="© Your name" />
            <Select label="Font" value={s.font} onChange={(font) => set({ font })} options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Typewriter" }]} />
            <Colours label="Colour" value={s.colour} onChange={(colour) => set({ colour })} presets={presets} />
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={s.shadow} onChange={(e) => set({ shadow: e.target.checked })} /> Shadow, so it shows on any background
            </label>
          </>
        ) : (
          <LogoField label="Logo" value={s.logo} onChange={(logo) => set({ logo })} max={1200} hint="A PNG with a see-through background looks best." />
        )}
        <div>
          <span className="field-label">Placement</span>
          <Segmented label="Placement" value={s.mode} onChange={(mode) => set({ mode })} options={[{ value: "once", label: "Once" }, { value: "repeat", label: "All over" }]} />
        </div>
        {s.mode === "once" && (
          <div role="group" aria-label="Position" className="grid w-36 grid-cols-3 gap-1.5">
            {spots.map((p) => (
              <button key={p.id} type="button" aria-label={p.name} aria-pressed={s.spot === p.id} onClick={() => set({ spot: p.id })} className="h-9 rounded-md border-2 border-[#111] bg-white aria-pressed:bg-[#111]" />
            ))}
          </div>
        )}
        <Slider label="Size" value={s.size} min={5} max={100} unit="%" onChange={(size) => set({ size })} />
        <Slider label="Opacity" value={s.opacity} min={5} max={100} unit="%" onChange={(opacity) => set({ opacity })} />
        <Slider label="Angle" value={s.angle} min={-90} max={90} unit="°" onChange={(angle) => set({ angle })} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" disabled={!!wrong || !!progress || opening || !good.length} onClick={() => void save()}>
            {progress || opening ? <Spinner /> : <Icon d={icons.download} />} {good.length > 1 ? `Download ${good.length} photos` : "Download photo"}
          </button>
          {progress.includes(" of ") && (
            <button type="button" className="btn" onClick={() => { stop.current = true; }}>
              Stop
            </button>
          )}
        </div>
        <p className="text-sm font-semibold" role="status">{progress || wrong}</p>
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    </div>
  );
}
