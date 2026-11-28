import { useEffect, useState } from "react";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { baseName } from "@devsam/ui/lib/files";
import { addPageNumbers, numberLabel, type NumberFormat, type NumberOptions, type NumberPosition } from "../../lib/pageops";
import { ErrorNote, FileBar, PageImage, PdfDrop, savePdf, usePdf, useWidth } from "./common";

const POSITIONS: { value: NumberPosition; label: string }[] = [
  { value: "tl", label: "Top left" },
  { value: "tc", label: "Top centre" },
  { value: "tr", label: "Top right" },
  { value: "bl", label: "Bottom left" },
  { value: "bc", label: "Bottom centre" },
  { value: "br", label: "Bottom right" },
];
const FORMATS: { value: NumberFormat; label: string }[] = [
  { value: "n", label: "1" },
  { value: "page-n", label: "Page 1" },
  { value: "n-of", label: "1 of 9" },
  { value: "page-n-of", label: "Page 1 of 9" },
];

export default function PageNumbers() {
  const { loaded, error, busy, open, reset } = usePdf();
  const [o, setO] = useState<NumberOptions>({ position: "bc", format: "n", fromPage: 1, firstNumber: 1, size: 11, margin: 28, color: "#111111" });
  const [page, setPage] = useState({ w: 595, h: 842 });
  const [working, setWorking] = useState(false);
  const [saveError, setSaveError] = useState("");
  const { ref, width } = useWidth<HTMLDivElement>();
  const set = (p: Partial<NumberOptions>) => setO((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (!loaded) return;
    loaded.doc
      .getPage(Math.min(o.fromPage, loaded.doc.numPages))
      .then((pg) => {
        const vp = pg.getViewport({ scale: 1 });
        setPage({ w: vp.width, h: vp.height });
      })
      .catch(() => {});
  }, [loaded, o.fromPage]);

  if (!loaded) return <PdfDrop open={open} busy={busy} error={error} title="Drop a PDF to number its pages" />;

  const n = loaded.doc.numPages;
  const k = width / page.w;
  const total = o.firstNumber + (n - o.fromPage);
  const label = numberLabel(o, o.firstNumber, total);

  const run = async () => {
    setWorking(true);
    setSaveError("");
    try {
      savePdf(await addPageNumbers(loaded.buf, o), `${baseName(loaded.file.name)}-numbered.pdf`);
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileBar file={loaded.file} pages={n} onReset={reset} />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="space-y-5">
          <div>
            <p className="field-label">Position</p>
            <div className="grid w-56 grid-cols-3 gap-1.5 rounded-xl border border-line bg-sunken p-1.5" role="radiogroup" aria-label="Position">
              {POSITIONS.map((pos, i) => (
                <button
                  key={pos.value}
                  type="button"
                  role="radio"
                  aria-checked={o.position === pos.value}
                  aria-label={pos.label}
                  title={pos.label}
                  onClick={() => set({ position: pos.value })}
                  className={`grid h-10 rounded-lg px-2 ${pos.value[1] === "l" ? "justify-items-start" : pos.value[1] === "c" ? "justify-items-center" : "justify-items-end"} ${i < 3 ? "items-start pt-1" : "items-end pb-1"} ${o.position === pos.value ? "bg-accent text-accent-fg" : "bg-elev text-subtle hover:text-fg"}`}
                >
                  <span className="font-mono text-[10px]">1</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="field-label">Style</p>
            <Segmented<NumberFormat> label="Number style" value={o.format} onChange={(format) => set({ format })} options={FORMATS} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label>
              <span className="field-label">Start on page</span>
              <input type="number" min={1} max={n} className="input w-full" value={o.fromPage} onChange={(e) => set({ fromPage: Math.min(n, Math.max(1, Number(e.target.value) || 1)) })} />
            </label>
            <label>
              <span className="field-label">First number</span>
              <input type="number" min={0} className="input w-full" value={o.firstNumber} onChange={(e) => set({ firstNumber: Math.max(0, Number(e.target.value) || 0) })} />
            </label>
            <label>
              <span className="field-label">Size</span>
              <select className="select w-full" value={o.size} onChange={(e) => set({ size: Number(e.target.value) })}>
                {[8, 9, 10, 11, 12, 14, 16, 20].map((s) => (
                  <option key={s} value={s}>
                    {s} pt
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="field-label">Margin</span>
              <select className="select w-full" value={o.margin} onChange={(e) => set({ margin: Number(e.target.value) })}>
                <option value={18}>Small</option>
                <option value={28}>Normal</option>
                <option value={42}>Large</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <span className="field-label mb-0">Colour</span>
            {["#111111", "#6b7280", "#1d4ed8"].map((c) => (
              <button key={c} type="button" aria-label={c} onClick={() => set({ color: c })} className={`size-7 rounded-full border-2 ${o.color === c ? "border-accent" : "border-line"}`} style={{ background: c }} />
            ))}
          </div>
          <button type="button" className="btn btn-primary" disabled={working} onClick={() => void run()}>
            {working ? <Spinner /> : <Icon d={icons.download} />} Add page numbers
          </button>
          {saveError && <ErrorNote>{saveError}</ErrorNote>}
        </div>

        <div>
          <p className="field-label">Preview · page {o.fromPage}</p>
          <div ref={ref} className="relative overflow-hidden rounded-lg border border-line shadow-sm">
            {width > 0 && <PageImage doc={loaded.doc} pageNumber={Math.min(o.fromPage, n)} width={width} />}
            {width > 0 && (
              <span
                className="absolute whitespace-nowrap"
                style={{
                  fontSize: o.size * k,
                  fontFamily: "Arial, Helvetica, sans-serif",
                  color: o.color,
                  lineHeight: 1,
                  [o.position[0] === "t" ? "top" : "bottom"]: (o.position[0] === "t" ? o.margin : o.margin - o.size * 0.2) * k,
                  ...(o.position[1] === "l" ? { left: o.margin * k } : o.position[1] === "r" ? { right: o.margin * k } : { left: "50%", transform: "translateX(-50%)" }),
                }}
              >
                {label}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
