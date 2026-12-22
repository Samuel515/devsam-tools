import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check, Colours, Field, Slider } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { baseName, downloadBlob, uid } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { loadMemeFont, MEME_FONT, PLAIN_FONT } from "@devsam/ui/lib/memefont";
import { bottomBlock, drawMeme, sizeWith, topBlock, type Block, type Look } from "../lib/draw";

const PREVIEW = 1200;
const SAVE = 4096;
const presets = [{ value: "#ffffff", name: "White" }, { value: "#111111", name: "Black" }, { value: "#ffe14d", name: "Yellow" }, { value: "#ff4d4d", name: "Red" }];
type Style = "on" | "above";
type Drag = { id: string; x: number; y: number; from: Block; resize: boolean };

const start = (): Block[] => [{ id: "top", text: "", ...topBlock }, { id: "bottom", text: "", ...bottomBlock }];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const tidy = (b: Block): Block => {
  const w = clamp(b.w, 0.1, 1), h = clamp(b.h, 0.06, 1);
  return { ...b, w, h, x: clamp(b.x, 0, 1 - w), y: clamp(b.y, 0, 1 - h) };
};
const scaled = (c: HTMLCanvasElement, max: number) => {
  const k = Math.min(1, max / Math.max(c.width, c.height));
  return resizeCanvas(c, Math.max(1, Math.round(c.width * k)), Math.max(1, Math.round(c.height * k)));
};

export default function MemeMaker() {
  const [file, setFile] = useState<File | null>(null);
  const [picture, setPicture] = useState<{ full: HTMLCanvasElement; small: HTMLCanvasElement } | null>(null);
  const [style, setStyle] = useState<Style>("on");
  const [caption, setCaption] = useState("");
  const [blocks, setBlocks] = useState<Block[]>(start);
  const [font, setFont] = useState<"meme" | "plain">("meme");
  const [upper, setUpper] = useState(true);
  const [colour, setColour] = useState("#ffffff");
  const [outline, setOutline] = useState(true);
  const [size, setSize] = useState(14);
  const [picked, setPicked] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const look: Look = {
    font: font === "meme" ? MEME_FONT : PLAIN_FONT,
    bold: font === "plain",
    upper,
    colour,
    outline: outline ? (parseInt(colour.slice(1, 3), 16) * 0.3 + parseInt(colour.slice(3, 5), 16) * 0.59 + parseInt(colour.slice(5, 7), 16) * 0.11 > 90 ? "#000000" : "#ffffff") : null,
    size: size / 100,
    strip: style === "above" ? 0.22 : 0,
  };
  const words = [caption, ...blocks.map((b) => b.text)].join(" ");
  const hasText = blocks.some((b) => b.text.trim()) || (style === "above" && !!caption.trim());

  const open = async (files: File[]) => {
    setBusy(true);
    setError("");
    try {
      const d = await decodeImage(files[0]!);
      const full = scaled(d.canvas, SAVE);
      setPicture({ full, small: scaled(full, PREVIEW) });
      setFile(files[0]!);
    } catch (e) {
      setError((e as Error).message || "This picture couldn't be opened.");
    } finally {
      setBusy(false);
    }
  };

  const key = JSON.stringify([look, blocks, caption]);
  useEffect(() => {
    if (!picture) return;
    let gone = false;
    void (async () => {
      if (font === "meme") await loadMemeFont(words + words.toUpperCase());
      const c = canvas.current;
      if (gone || !c) return;
      Object.assign(c, sizeWith(picture.small, look.strip));
      drawMeme(c.getContext("2d")!, picture.small, blocks, caption, look);
    })();
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picture, key]);

  const edit = (id: string, patch: Partial<Block>) => setBlocks((l) => l.map((b) => (b.id === id ? tidy({ ...b, ...patch }) : b)));
  const add = () => {
    const b: Block = { id: uid(), text: "Your text", x: 0.2, y: 0.4, w: 0.6, h: 0.2, place: "middle" };
    setBlocks((l) => [...l, b]);
    setPicked(b.id);
  };
  const down = (e: React.PointerEvent, b: Block, resize = false) => {
    if (e.button || drag.current) return;
    e.stopPropagation();
    stage.current!.setPointerCapture(e.pointerId);
    drag.current = { id: b.id, x: e.clientX, y: e.clientY, from: b, resize };
    setPicked(b.id);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const r = stage.current!.getBoundingClientRect();
    const dx = (e.clientX - d.x) / r.width, dy = (e.clientY - d.y) / r.height;
    edit(d.id, d.resize ? { w: Math.min(d.from.w + dx, 1 - d.from.x), h: Math.min(d.from.h + dy, 1 - d.from.y) } : { x: d.from.x + dx, y: d.from.y + dy });
  };
  const keys = (e: React.KeyboardEvent, b: Block) => {
    const by: Record<string, [number, number]> = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] };
    const m = by[e.key];
    if (!m) return;
    e.preventDefault();
    edit(b.id, e.shiftKey ? { w: b.w + m[0], h: b.h + m[1] } : { x: b.x + m[0], y: b.y + m[1] });
  };

  const save = async (format: "jpeg" | "png") => {
    if (!picture || !file) return;
    setBusy(true);
    setError("");
    try {
      if (font === "meme") await loadMemeFont(words + words.toUpperCase());
      const c = document.createElement("canvas");
      Object.assign(c, sizeWith(picture.full, look.strip));
      drawMeme(c.getContext("2d")!, picture.full, blocks, caption, look);
      downloadBlob(await encodeImage(c, format, { quality: 0.92 }), `${baseName(file.name)}-meme.${format === "png" ? "png" : "jpg"}`);
    } catch {
      setError("The picture couldn't be saved. Try a smaller one.");
    } finally {
      setBusy(false);
    }
  };

  if (!picture)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void open(f)} accept={IMAGE_ACCEPT} multiple={false} title="Add a picture" hint="JPG · PNG · WebP · HEIC" />
        {busy && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Opening…</p>}
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const nameOf = (b: Block, i: number) => (b.id === "top" ? "Top text" : b.id === "bottom" ? "Bottom text" : `Extra text ${i - 1}`);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold">Type your text, then drag it where you want it.</p>
        <div className="grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink bg-sunken">
          <div className="relative max-w-full select-none">
            <canvas ref={canvas} className="block max-h-[68vh] max-w-full" role="img" aria-label={`Your picture with the text: ${words.trim() || "none yet"}`} />
            <div ref={stage} className="absolute inset-x-0 bottom-0" style={{ top: `${(look.strip / (1 + look.strip)) * 100}%` }} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)} onPointerDown={() => setPicked("")}>
              {blocks.map((b, i) =>
                b.text.trim() ? (
                  <div
                    key={b.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={b.id === picked}
                    aria-label={`${nameOf(b, i)}. Arrow keys move it, Shift and arrow keys resize it.`}
                    className={`absolute cursor-move touch-none border-2 ${b.id === picked ? "border-white outline-2 outline-[#111]" : "border-transparent hover:border-dashed hover:border-white"}`}
                    style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
                    onPointerDown={(e) => down(e, b)}
                    onFocus={() => setPicked(b.id)}
                    onKeyDown={(e) => keys(e, b)}
                  >
                    {b.id === picked && <span data-corner aria-hidden="true" onPointerDown={(e) => down(e, b, true)} className="absolute -right-2 -bottom-2 size-4 cursor-nwse-resize rounded-full border-2 border-[#111] bg-white before:absolute before:-inset-3 before:content-['']" />}
                  </div>
                ) : null,
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <Segmented<Style> label="Style" value={style} onChange={setStyle} options={[{ value: "on", label: "On the picture" }, { value: "above", label: "White strip above" }]} />
        {style === "above" && <Field label="Text in the strip" value={caption} onChange={setCaption} rows={2} />}
        {blocks.map((b, i) => (
          <div key={b.id} className="flex items-end gap-2">
            <Field className="flex-1" label={nameOf(b, i)} value={b.text} onChange={(text) => edit(b.id, { text })} rows={i < 2 ? 2 : 1} />
            {i > 1 && (
              <button type="button" className="btn btn-sm btn-icon mb-1" aria-label={`Remove ${nameOf(b, i).toLowerCase()}`} onClick={() => setBlocks((l) => l.filter((x) => x.id !== b.id))}>
                <Icon d={icons.trash} />
              </button>
            )}
          </div>
        ))}
        <button type="button" className="btn btn-sm" onClick={add}>
          <Icon d={icons.plus} /> Add more text
        </button>
        <div>
          <span className="field-label">Lettering</span>
          <Segmented label="Lettering" value={font} onChange={setFont} options={[{ value: "meme", label: "Classic" }, { value: "plain", label: "Plain" }]} />
        </div>
        <Slider label="Largest size" min={5} max={30} value={size} onChange={setSize} hint="Longer text shrinks to fit its box." />
        <Colours label="Colour" value={colour} onChange={setColour} presets={presets} />
        <Check label="Outline" checked={outline} onChange={setOutline} />
        <Check label="ALL CAPITALS" checked={upper} onChange={setUpper} />
        <div className="flex flex-wrap gap-3 border-t-2 border-ink pt-4">
          <button type="button" className="btn btn-primary" disabled={busy || !hasText} onClick={() => void save("jpeg")}>
            {busy ? <Spinner /> : <Icon d={icons.download} />} Download JPG
          </button>
          <button type="button" className="btn" disabled={busy || !hasText} onClick={() => void save("png")}>
            PNG
          </button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setPicture(null); setFile(null); setBlocks(start()); setCaption(""); setPicked(""); }}>
            Another picture
          </button>
        </div>
        {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      </div>
    </div>
  );
}
