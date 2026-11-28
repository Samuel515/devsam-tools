import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { baseName } from "@devsam/ui/lib/files";
import { renderPage } from "@devsam/ui/lib/pdf";
import { cropPages, type CropRect } from "../../lib/pageops";
import { ErrorNote, FileBar, PageImage, PdfDrop, savePdf, usePdf, useWidth } from "./common";

type Handle = "move" | "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

const HANDLES: { h: Exclude<Handle, "move">; left: string; top: string }[] = [
  { h: "nw", left: "0%", top: "0%" },
  { h: "n", left: "50%", top: "0%" },
  { h: "ne", left: "100%", top: "0%" },
  { h: "e", left: "100%", top: "50%" },
  { h: "se", left: "100%", top: "100%" },
  { h: "s", left: "50%", top: "100%" },
  { h: "sw", left: "0%", top: "100%" },
  { h: "w", left: "0%", top: "50%" },
];

export default function Crop() {
  const { loaded, error, busy, open, reset } = usePdf();
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState({ w: 595, h: 842 });
  const [rect, setRect] = useState<CropRect | null>(null);
  const [scope, setScope] = useState<"all" | "one">("all");
  const [working, setWorking] = useState(false);
  const [trimming, setTrimming] = useState(false);
  const [saveError, setSaveError] = useState("");
  const { ref, width } = useWidth<HTMLDivElement>();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loaded) return;
    loaded.doc.getPage(index + 1).then((pg) => {
      const vp = pg.getViewport({ scale: 1 });
      setSize({ w: vp.width, h: vp.height });
      setRect((r) => r ?? { x: vp.width * 0.08, y: vp.height * 0.08, w: vp.width * 0.84, h: vp.height * 0.84 });
    });
  }, [loaded, index]);

  if (!loaded) return <PdfDrop open={open} busy={busy} error={error} title="Drop a PDF to crop" />;

  const n = loaded.doc.numPages;
  const view = Math.min(width, 560);
  const k = view / size.w;

  const drag = (e: RPointerEvent, h: Handle) => {
    if (!rect) return;
    e.preventDefault();
    e.stopPropagation();
    const start = { x: e.clientX, y: e.clientY };
    const o = { ...rect };
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.x) / k;
      const dy = (ev.clientY - start.y) / k;
      let { x, y, w, h: hh } = o;
      if (h === "move") {
        x = Math.min(size.w - w, Math.max(0, o.x + dx));
        y = Math.min(size.h - hh, Math.max(0, o.y + dy));
      } else {
        if (h.includes("e")) w = Math.min(size.w - o.x, Math.max(20, o.w + dx));
        if (h.includes("w")) { const nx = Math.min(o.x + o.w - 20, Math.max(0, o.x + dx)); w = o.w + (o.x - nx); x = nx; }
        if (h.includes("s")) hh = Math.min(size.h - o.y, Math.max(20, o.h + dy));
        if (h.startsWith("n")) { const ny = Math.min(o.y + o.h - 20, Math.max(0, o.y + dy)); hh = o.h + (o.y - ny); y = ny; }
      }
      setRect({ x, y, w, h: hh });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /** Finds the content on the current page and fits the box to it, with a small margin. */
  const autoTrim = async () => {
    setTrimming(true);
    try {
      const pg = await loaded.doc.getPage(index + 1);
      const c = await renderPage(pg, 1);
      const { data, width: w, height: h } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i]! < 235 || data[i + 1]! < 235 || data[i + 2]! < 235) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      if (x1 < 0) return;
      const s = size.w / w;
      const pad = 12;
      const x = Math.max(0, x0 * s - pad), y = Math.max(0, y0 * s - pad);
      setRect({ x, y, w: Math.min(size.w - x, (x1 - x0) * s + pad * 2), h: Math.min(size.h - y, (y1 - y0) * s + pad * 2) });
    } finally {
      setTrimming(false);
    }
  };

  const run = async () => {
    if (!rect) return;
    setWorking(true);
    setSaveError("");
    try {
      savePdf(await cropPages(loaded.buf, loaded.doc, rect, index, scope === "all"), `${baseName(loaded.file.name)}-cropped.pdf`);
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileBar file={loaded.file} pages={n} onReset={reset} />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div ref={ref} className="min-w-0">
          <div className="mb-3 flex items-center justify-center gap-2">
            <button type="button" className="btn btn-sm" disabled={index === 0} onClick={() => setIndex(index - 1)} aria-label="Previous page">
              <Icon d={icons.left} />
            </button>
            <span className="font-mono text-xs text-subtle">
              Page {index + 1} of {n}
            </span>
            <button type="button" className="btn btn-sm" disabled={index === n - 1} onClick={() => setIndex(index + 1)} aria-label="Next page">
              <Icon d={icons.right} />
            </button>
          </div>
          {view > 0 && (
            <div ref={box} className="relative mx-auto touch-none select-none shadow-sm ring-1 ring-black/10" style={{ width: view }}>
              <PageImage doc={loaded.doc} pageNumber={index + 1} width={view} />
              {rect && (
                <>
                  {/* Dim everything outside the crop box. */}
                  <div className="pointer-events-none absolute inset-0 bg-black/45" style={{ clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${rect.x * k}px ${rect.y * k}px, ${rect.x * k}px ${(rect.y + rect.h) * k}px, ${(rect.x + rect.w) * k}px ${(rect.y + rect.h) * k}px, ${(rect.x + rect.w) * k}px ${rect.y * k}px, ${rect.x * k}px ${rect.y * k}px)` }} />
                  <div className="absolute cursor-move border-2 border-accent" style={{ left: rect.x * k, top: rect.y * k, width: rect.w * k, height: rect.h * k }} onPointerDown={(e) => drag(e, "move")}>
                    {HANDLES.map((hd) => (
                      <span
                        key={hd.h}
                        onPointerDown={(e) => drag(e, hd.h)}
                        className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-white shadow before:absolute before:-inset-2 before:content-['']"
                        style={{ left: hd.left, top: hd.top, cursor: `${hd.h}-resize` }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <button type="button" className="btn w-full" onClick={() => void autoTrim()} disabled={trimming}>
            {trimming ? <Spinner /> : <Icon d="M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2" />} Trim white margins
          </button>
          <button type="button" className="btn btn-ghost btn-sm w-full" onClick={() => setRect({ x: 0, y: 0, w: size.w, h: size.h })}>
            Reset to full page
          </button>
          <div>
            <p className="field-label">Apply to</p>
            <Segmented<"all" | "one">
              label="Apply crop to"
              value={scope}
              onChange={setScope}
              options={[
                { value: "all", label: "All pages" },
                { value: "one", label: `Page ${index + 1}` },
              ]}
            />
          </div>
          <button type="button" className="btn btn-primary w-full" disabled={working || !rect} onClick={() => void run()}>
            {working ? <Spinner /> : <Icon d={icons.download} />} Crop PDF
          </button>
          <p className="text-xs leading-relaxed text-subtle">Drag the box or its handles. Content outside the box is hidden, not deleted. To remove private details for good, use Redact PDF.</p>
          {saveError && <ErrorNote>{saveError}</ErrorNote>}
        </div>
      </div>
    </div>
  );
}
