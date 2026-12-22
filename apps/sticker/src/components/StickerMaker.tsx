import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimPlayer } from "@devsam/ui/react/anim";
import { AI_NOTE, CutoutDownload, useCutoutDownload } from "@devsam/ui/react/cutout";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check, Colours, Field, Select, Slider } from "@devsam/ui/react/form";
import { JobButton, ResultCard, useBlobUrl, useJob } from "@devsam/ui/react/job";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { onCanvas, readAnimation } from "@devsam/ui/lib/anim";
import { clearColour, edgeColour, fromHex, toHex } from "@devsam/ui/lib/clear";
import { applyMask, loadCutout, segment } from "@devsam/ui/lib/cutout";
import { downloadBlob, formatBytes, baseName } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { loadMemeFont } from "@devsam/ui/lib/memefont";
import { firstPart, LONGEST } from "../lib/plan";
import { makeSticker, painter, SIDE, solidPart, type Look, type Made, type Shape } from "../lib/sticker";

const VideoPart = lazy(() => import("./VideoPart"));
const ACCEPT = `${IMAGE_ACCEPT},video/*,.mp4,.mov,.m4v,.webm,.mkv,.3gp`;
const isVideo = (f: File) => f.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv|3gp)$/i.test(f.name);

type Source = { name: string; frames: ImageData[]; times: number[]; shortened: boolean };
type Background = "keep" | "colour" | "ai";
const presets = [{ value: "#ffffff", name: "White" }, { value: "#ffe14d", name: "Yellow" }, { value: "#ff6fb1", name: "Pink" }, { value: "#111111", name: "Black" }];
const START: Look = { shape: "rounded", border: true, zoom: 1, x: 0, y: 0, text: "", place: "bottom", colour: "#ffffff" };

const dataOf = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
/** Twice the sticker's size leaves room to zoom in. Animations have many frames, so they get less. */
const shrink = (c: HTMLCanvasElement, max: number) => {
  const k = Math.min(1, max / Math.max(c.width, c.height));
  return resizeCanvas(c, Math.max(1, Math.round(c.width * k)), Math.max(1, Math.round(c.height * k)));
};

/** A picture with a clear corner has already been cut out. */
const isCutOut = ({ data, width, height }: ImageData) => [0, width - 1, width * (height - 1), width * height - 1].some((p) => data[p * 4 + 3]! < 128);

export default function StickerMaker() {
  const [source, setSource] = useState<Source | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [background, setBackground] = useState<Background>("keep");
  const [colour, setColour] = useState("#ffffff");
  const [reach, setReach] = useState(30);
  const [inside, setInside] = useState(false);
  const [cut, setCut] = useState<ImageData | null>(null);
  const [cutting, setCutting] = useState(false);
  const [look, setLook] = useState<Look>(START);
  const [font, setFont] = useState(0);
  const [seconds, setSeconds] = useState(LONGEST / 1000);
  const ai = useCutoutDownload();
  const job = useJob<Made>();
  const url = useBlobUrl(job.result?.blob);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const opened = useRef(0);
  const set = (patch: Partial<Look>) => setLook((l) => ({ ...l, ...patch }));

  const begin = (s: Source) => {
    opened.current++;
    const edge = edgeColour(s.frames[0]!);
    setSource(s);
    setSeconds(LONGEST / 1000);
    setVideo(null);
    setCut(null);
    setCutting(false);
    setBackground("keep");
    if (edge) setColour(toHex(edge));
    // A picture that's already cut out keeps its own outline.
    setLook({ ...START, shape: isCutOut(s.frames[0]!) ? "free" : "rounded" });
    job.reset();
  };

  const open = async (files: File[]) => {
    const f = files[0]!;
    setError("");
    if (isVideo(f)) return setVideo(f);
    setOpening(true);
    try {
      const a = await readAnimation(f);
      if (a && a.frames.length > 1) {
        const times = firstPart(a.frames.map((x) => x.ms));
        begin({ name: f.name, times, shortened: times.length < a.frames.length, frames: a.frames.slice(0, times.length).map((x) => dataOf(shrink(onCanvas(x.image), SIDE))) });
      } else begin({ name: f.name, times: [1000], shortened: false, frames: [dataOf(shrink((await decodeImage(f)).canvas, SIDE * 2))] });
    } catch (e) {
      setError((e as Error).message || "This file couldn't be opened.");
    } finally {
      setOpening(false);
    }
  };

  const moving = (source?.frames.length ?? 0) > 1;
  const full = (source?.times.reduce((a, b) => a + b, 0) ?? 0) / 1000;
  const times = useMemo(() => firstPart(source?.times ?? [], seconds * 1000), [source, seconds]);

  const cutOut = async () => {
    if (!source) return;
    const mine = opened.current;
    setBackground("ai");
    if (cut) return set({ shape: "free" });
    setCutting(true);
    setError("");
    loadCutout();
    try {
      const c = onCanvas(source.frames[0]!);
      const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error())), "image/png"));
      const r = await segment(blob);
      if (mine !== opened.current) return;
      setCut(dataOf(applyMask(c, r.mask, r.width, r.height)));
      set({ shape: "free", zoom: 1, x: 0, y: 0 });
    } catch {
      if (mine !== opened.current) return;
      setError("The background couldn't be removed. Check your connection, or try One colour.");
      setBackground("keep");
    } finally {
      if (mine === opened.current) setCutting(false);
    }
  };

  // The pictures with their background dealt with. Each is worked out when it's first needed, so sliders stay quick on long GIFs.
  const ready = useMemo(() => {
    if (!source) return null;
    const list = background === "ai" && cut ? [cut] : source.frames;
    const rgb = fromHex(colour);
    const cleared = (i: number) => {
      const f = list[i]!;
      if (background !== "colour") return f;
      const copy = new ImageData(new Uint8ClampedArray(f.data), f.width, f.height);
      clearColour(copy, rgb, reach, inside);
      return copy;
    };
    const done = new Map<number, HTMLCanvasElement>();
    const picture = (i: number) => {
      i = Math.min(i, list.length - 1);
      let c = done.get(i);
      if (!c) done.set(i, (c = onCanvas(cleared(i))));
      return c;
    };
    const some = Array.from({ length: Math.min(8, list.length) }, (_, i, count = Math.min(8, list.length)) => Math.round((i * (list.length - 1)) / Math.max(1, count - 1)));
    const whole = { x: 0, y: 0, w: list[0]!.width, h: list[0]!.height };
    return { picture, part: background === "keep" && look.shape !== "free" ? whole : solidPart(some.map(cleared)) };
  }, [source, background, cut, colour, reach, inside, look.shape]);

  const paint = useMemo(() => (source ? painter() : null), [source]);
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, i: number) => {
      if (ready && paint) paint(ctx, ready.picture(i), ready.part, look);
    },
    // `font` changes when the lettering has loaded, which redraws the text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, paint, look, font],
  );

  useEffect(() => {
    if (look.text.trim()) void loadMemeFont(look.text).then(() => setFont((n) => n + 1));
  }, [look.text]);

  if (video)
    return (
      <Suspense fallback={<p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}>
        <VideoPart file={video} onClose={() => setVideo(null)} onFrames={(frames, ms) => begin({ name: video.name, frames, times: firstPart(frames.map(() => ms)), shortened: false })} />
      </Suspense>
    );
  if (!source || !ready)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={ACCEPT} multiple={false} title="Add a photo, GIF or short video" hint="JPG · PNG · HEIC · GIF · WebP · MP4 · MOV" />
        {opening && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const name = baseName(source.name);
  const savePng = async () => {
    const c = document.createElement("canvas");
    c.width = c.height = SIDE;
    await loadMemeFont(look.text);
    draw(c.getContext("2d")!, 0);
    downloadBlob(await encodeImage(c, "png"), `${name}-sticker.png`);
  };
  const nudge = (dx: number, dy: number) => setLook((l) => ({ ...l, x: Math.min(1, Math.max(-1, l.x + dx)), y: Math.min(1, Math.max(-1, l.y + dy)) }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 truncate font-bold">{source.name}</p>
        <button type="button" className="btn btn-sm" disabled={job.busy} onClick={() => { opened.current++; setSource(null); setError(""); job.reset(); }}>
          Another file
        </button>
      </div>
      {source.shortened && <p className="card p-3 text-sm font-semibold" role="status">A sticker can last {LONGEST / 1000} seconds at most, so only the first {LONGEST / 1000} seconds are used.</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div
          className="min-w-0 touch-none"
          role="group"
          tabIndex={0}
          aria-label="Sticker preview. Drag, or use the arrow keys, to move the picture."
          onPointerDown={(e) => {
            if (e.button || job.busy || !(e.target instanceof HTMLCanvasElement)) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const w = e.currentTarget.querySelector("canvas")!.getBoundingClientRect().width;
            nudge((e.clientX - drag.current.x) / w, (e.clientY - drag.current.y) / w);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const by: Record<string, [number, number]> = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] };
            if (e.target !== e.currentTarget || !by[e.key] || job.busy) return;
            e.preventDefault();
            nudge(...by[e.key]!);
          }}
        >
          <AnimPlayer width={SIDE} height={SIDE} times={times} draw={draw} label="Your sticker" className="cursor-move" />
          <p className="mt-2 text-xs text-subtle">Drag the picture to move it.</p>
        </div>
        <fieldset disabled={job.busy || cutting} className="min-w-0 space-y-4">
          <div>
            <span className="field-label">Background</span>
            <Segmented<Background>
              label="Background"
              value={background}
              onChange={(v) => {
                if (v === "ai") return void cutOut();
                setBackground(v);
                set({ shape: v === "colour" || isCutOut(source.frames[0]!) ? "free" : "rounded", x: 0, y: 0, zoom: 1 });
              }}
              options={[{ value: "keep", label: "Keep" }, { value: "colour", label: "One colour" }, ...(moving ? [] : [{ value: "ai" as const, label: "Remove with AI" }])]}
            />
            {moving ? (
              <p className="mt-2 text-xs text-subtle">
                To cut a person or object out of a GIF, use <a className="font-semibold underline" href="https://devsamtools.com/background-remover/gif/">GIF Background Remover</a> first, then open the result here.
              </p>
            ) : (
              <p className="mt-2 text-xs text-subtle">{AI_NOTE}</p>
            )}
            {cutting && (
              <div className="mt-2 space-y-1">
                <CutoutDownload download={ai.download} />
                {!ai.download && !ai.error && <p className="flex items-center gap-2 text-sm font-semibold" role="status"><Spinner /> Removing the background…</p>}
              </div>
            )}
            {ai.error && <p className="mt-2 text-sm font-semibold text-danger" role="alert">{ai.error}</p>}
          </div>
          {background === "colour" && (
            <>
              <label className="block">
                <span className="field-label">Colour to remove</span>
                <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} />
              </label>
              <Slider label="How close a match" min={4} max={120} value={reach} onChange={setReach} hint="Raise it if some background is left. Lower it if parts of the picture disappear." />
              <Check label="Remove it inside the picture too" checked={inside} onChange={setInside} />
            </>
          )}
          <Select<Shape> label="Shape" value={look.shape} onChange={(shape) => set({ shape })} options={[{ value: "free", label: "Its own shape" }, { value: "rounded", label: "Rounded square" }, { value: "circle", label: "Circle" }]} />
          <Slider label="Zoom" unit="%" min={40} max={400} step={5} value={Math.round(look.zoom * 100)} onChange={(z) => set({ zoom: z / 100 })} />
          <Check label="White border" checked={look.border} onChange={(border) => set({ border })} />
          <Field label="Text" value={look.text} onChange={(text) => set({ text })} maxLength={80} placeholder="Optional" />
          {look.text.trim() && (
            <>
              <Segmented label="Text position" value={look.place} onChange={(place) => set({ place })} options={[{ value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }]} />
              <Colours label="Text colour" value={look.colour} onChange={(c) => set({ colour: c })} presets={presets} />
            </>
          )}
          {moving && full > 1 && <Slider label="Use the first" unit=" s" min={0.5} max={Math.ceil(full * 2) / 2} step={0.5} value={Math.min(seconds, Math.ceil(full * 2) / 2)} onChange={setSeconds} />}
          {(look.x || look.y || look.zoom !== 1) ? (
            <button type="button" className="btn btn-sm" onClick={() => set({ x: 0, y: 0, zoom: 1 })}>Reset position</button>
          ) : null}
        </fieldset>
      </div>
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap items-start gap-3">
        <JobButton job={job} disabled={cutting} onStart={() => void job.start(async (j) => { await loadMemeFont(look.text); return makeSticker(draw, times, j); })}>
          Make sticker
        </JobButton>
        {!moving && !job.busy && (
          <button type="button" className="btn" disabled={cutting} onClick={() => void savePng()}>
            <Icon d={icons.download} /> Download PNG
          </button>
        )}
      </div>
      {job.result && (
        <ResultCard title={`Your sticker is ready (${formatBytes(job.result.blob.size)}, ${SIDE} × ${SIDE})`} label="Download sticker" onDownload={() => downloadBlob(job.result!.blob, `${name}-sticker.webp`)}>
          {url && <img src={url} alt="The finished sticker" className="checker size-48 rounded-xl border-2 border-ink" />}
          {job.result.frames < job.result.of && <p className="text-sm">To stay under WhatsApp's 500 KB limit, it uses {job.result.frames} of {job.result.of} frames. For smoother movement, make it shorter.</p>}
        </ResultCard>
      )}
    </div>
  );
}
