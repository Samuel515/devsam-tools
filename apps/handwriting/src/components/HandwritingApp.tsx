import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import { Check, Colours, Field, Select, Slider, Workbench } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner, useStored } from "@devsam/ui/react/ui";
import { eachPage, measure, paint, toPdf } from "../lib/draw";
import { loadHands } from "../lib/fonts";
import { formats, hand, hands, layout, MOST_PAGES, START, type HandId, type Laid, type Look, type PaperStyle } from "../lib/layout";

const inks = [
  { value: "#1a3a8f", name: "Blue" },
  { value: "#1c1c22", name: "Black" },
  { value: "#b3202c", name: "Red" },
  { value: "#1c6b3c", name: "Green" },
  { value: "#5b2a86", name: "Purple" },
];
const SAMPLE = `Dear Amina,

Thank you for the books. I finished the first one in two days and couldn't stop talking about it. The second one is even better.

We are coming to Ibadan in April. Mum says hello, and she wants your recipe for moin moin.

With love,
Tomi`;

export default function HandwritingApp() {
  const [stored, setStored, loaded] = useStored<{ text: string; look: Look }>("devsam-handwriting", { text: "", look: START });
  const look = useMemo<Look>(() => {
    const l = { ...START, ...stored.look };
    return { ...l, hand: hand(l.hand).id, format: l.format === "letter" ? "letter" : "a4" };
  }, [stored.look]);
  const set = (patch: Partial<Look>) => setStored((s) => ({ ...s, look: { ...START, ...s.look, ...patch } }));
  const own = !!stored.text.trim();
  const text = useDeferredValue(own ? stored.text : SAMPLE);
  const [laid, setLaid] = useState<{ pages: Laid; look: Look } | null>(null);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!loaded) return;
    let live = true;
    const t = setTimeout(() => {
      loadHands(look.hand, text).then(
        () => {
          if (!live) return;
          setLaid({ pages: layout(text, look, measure), look });
          setError("");
        },
        (e) => live && setError((e as Error).message),
      );
    }, 60);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [text, look, loaded]);

  // Drawn at the size it's shown, so the ruled lines stay even on a small screen.
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const o = new ResizeObserver(() => el.clientWidth && setWidth(Math.round(el.clientWidth * Math.min(3, window.devicePixelRatio || 1))));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  const n = laid?.pages.pages.length ?? 1, page = Math.min(at, n - 1);
  useEffect(() => {
    if (laid && canvas.current && width) paint(canvas.current, laid.pages.pages[page] ?? [], laid.look, width / formats[laid.look.format].w);
  }, [laid, page, width]);

  const ready = own && !!laid && !busy;
  const run = async (what: string, job: () => Promise<void>) => {
    setBusy(what);
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 30));
      await job();
    } catch (e) {
      setError((e as Error).message || "The pages couldn't be saved. Please try again.");
    } finally {
      setBusy("");
    }
  };
  // Always made from the newest text, even just after typing.
  const now = async () => {
    await loadHands(look.hand, stored.text);
    return layout(stored.text, look, measure).pages;
  };
  const pictures = () =>
    run("Saving…", async () => {
      const files: { name: string; blob: Blob }[] = [], pages = await now();
      await eachPage(pages, look, "image/png", (blob, i) => {
        files.push({ name: `handwriting-${i + 1}.png`, blob });
        if (pages.length > 1) setBusy(`Page ${i + 1} of ${pages.length}…`);
      });
      if (files.length === 1) downloadBlob(files[0]!.blob, "handwriting.png");
      else downloadBlob(await zipBlobs(files), "handwriting.zip");
    });
  const pdf = () =>
    run("Saving…", async () => {
      const pages = await now();
      downloadBlob(await toPdf(pages, look, (d) => pages.length > 1 && setBusy(`Page ${d} of ${pages.length}…`)), "handwriting.pdf");
    });

  const form = (
    <>
      <Field label="Your text" rows={10} value={stored.text} onChange={(v) => setStored((s) => ({ ...s, text: v }))} placeholder="Type or paste your text here" hint="Line breaks are kept. Start a line with spaces to move it in." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select<HandId> label="Handwriting" value={look.hand} onChange={(v) => set({ hand: v })} options={hands.map((h) => ({ value: h.id, label: h.name }))} />
        <Select label="Page" value={look.format} onChange={(format) => set({ format })} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
      </div>
      <Colours label="Ink" value={look.ink} onChange={(ink) => set({ ink })} presets={inks} />
      <div>
        <span className="field-label">Paper</span>
        <Segmented<PaperStyle> label="Paper" value={look.paper} onChange={(p) => set({ paper: p })} options={[{ value: "lined", label: "Lined" }, { value: "squared", label: "Squared" }, { value: "plain", label: "Plain" }]} />
      </div>
      {look.paper !== "plain" && <Check label="Red margin line" checked={look.margin} onChange={(margin) => set({ margin })} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Slider label="Letter size" value={look.size} onChange={(size) => set({ size })} min={80} max={120} step={5} unit="%" />
        <Slider label="Untidiness" value={look.mess} onChange={(mess) => set({ mess })} min={0} max={100} step={10} unit="%" />
      </div>
      <button type="button" className="btn btn-sm" disabled={!stored.text} onClick={() => setStored((s) => ({ ...s, text: "" }))}>
        Clear the text
      </button>
    </>
  );
  const preview = (
    <>
      <canvas ref={canvas} width={1050} height={1485} role="img" aria-label={own ? `Handwritten page ${page + 1} of ${n}` : "Sample page"} className="mx-auto block w-full rounded-lg border-2 border-ink lg:w-[min(100%,calc((100dvh-17rem)/1.42))]" style={{ aspectRatio: `${formats[look.format].w} / ${formats[look.format].h}` }} />
      <div className="flex flex-wrap items-center justify-center gap-3">
        {n > 1 && (
          <>
            <button type="button" className="btn btn-sm btn-icon" disabled={page === 0} onClick={() => setAt(page - 1)} aria-label="Previous page">
              <Icon d={icons.left} />
            </button>
            <span className="text-sm font-semibold">
              Page {page + 1} of {n}
            </span>
            <button type="button" className="btn btn-sm btn-icon" disabled={page >= n - 1} onClick={() => setAt(page + 1)} aria-label="Next page">
              <Icon d={icons.right} />
            </button>
          </>
        )}
        <button type="button" className="btn btn-sm" disabled={!look.mess} onClick={() => set({ seed: (look.seed % 9999) + 1 })}>
          <Icon d={icons.rotate} /> Write it again
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => void pdf()}>
          <Icon d={icons.download} /> Save PDF
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => void pictures()}>
          <Icon d={icons.download} /> {n > 1 ? "Save pictures (ZIP)" : "Save picture"}
        </button>
        {busy && (
          <span className="flex items-center gap-2 text-sm font-semibold" role="status">
            <Spinner /> {busy}
          </span>
        )}
      </div>
      <div className="space-y-1 text-sm font-semibold" role="status">
        {!own && <p>This is a sample. Type your own text to save it.</p>}
        {own && laid?.pages.cut && <p>Only the first {MOST_PAGES} pages are shown. Do the rest separately.</p>}
        {own && laid && laid.pages.missing.length > 0 && <p>No handwriting here has these, so they're drawn in a normal font: {laid.pages.missing.slice(0, 12).join(" ")}</p>}
      </div>
      {error && (
        <p className="text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </>
  );
  return <Workbench form={form} preview={preview} />;
}
