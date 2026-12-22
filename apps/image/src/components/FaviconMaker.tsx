import { useEffect, useMemo, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check, Field, Slider } from "@devsam/ui/react/form";
import { Icon, icons, Spinner, useCopy } from "@devsam/ui/react/ui";
import { baseName, downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import { decodeImage, encodeImage, IMAGE_ACCEPT, resizeCanvas, sniffKind } from "@devsam/ui/lib/image";
import { htmlTags, ICO_SIZES, ICONS, manifest, place, wrapSvg, type IconFile, type Setup } from "../lib/favicon";

type Logo = { name: string; canvas: HTMLCanvasElement; width: number; height: number; /** Data address of an SVG. */ svg: string };
type Shape = Pick<IconFile, "size" | "solid" | "safe">;

function draw(logo: Logo, s: Setup, { size, solid, safe }: Shape): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = out.height = size;
  const ctx = out.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  // Phones round the corners themselves. Rounding them here too would leave dark gaps.
  if (s.corners && !solid) {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, (size * s.corners) / 100);
    ctx.clip();
  }
  const fill = s.background || (solid ? "#ffffff" : "");
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
  }
  const p = place(logo, size, s.padding, safe);
  ctx.drawImage(resizeCanvas(logo.canvas, Math.max(1, Math.round(p.w)), Math.max(1, Math.round(p.h))), p.x, p.y, p.w, p.h);
  return out;
}

/** The part that isn't clear, so a logo with wide empty edges doesn't end up tiny. */
function trim(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = canvas;
  const d = canvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  let left = w, top = h, right = -1, bottom = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3]! > 8) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
  if (right < 0 || (left === 0 && top === 0 && right === w - 1 && bottom === h - 1)) return canvas;
  const out = document.createElement("canvas");
  out.width = right - left + 1;
  out.height = bottom - top + 1;
  out.getContext("2d")!.drawImage(canvas, -left, -top);
  return out;
}

export default function FaviconMaker() {
  const [logo, setLogo] = useState<Logo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [clear, setClear] = useState(true);
  const [colour, setColour] = useState("#ffffff");
  const [padding, setPadding] = useState(0);
  const [corners, setCorners] = useState(0);
  const [name, setName] = useState("");
  const [theme, setTheme] = useState("#ffffff");
  const [folder, setFolder] = useState("/");
  const [views, setViews] = useState<Record<"tab" | "apple" | "android", string> | null>(null);
  const { copied, copy } = useCopy();

  const setup = useMemo<Setup>(() => ({ name, background: clear ? "" : colour, padding, corners, theme, folder }), [name, clear, colour, padding, corners, theme, folder]);

  const add = async ([f]: File[]) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      const d = await decodeImage(f);
      const svg = sniffKind(f) === "svg";
      // An SVG is used as it is, so its own empty edges have to stay in the other icons too.
      let canvas = svg ? d.canvas : trim(d.canvas);
      const longest = Math.max(canvas.width, canvas.height);
      if (longest > 1024) canvas = resizeCanvas(canvas, Math.max(1, Math.round((canvas.width * 1024) / longest)), Math.max(1, Math.round((canvas.height * 1024) / longest)));
      let data = "";
      if (svg) {
        const r = new FileReader();
        data = await new Promise<string>((ok, no) => {
          r.onload = () => ok(String(r.result).replace(/^data:[^;,]*/, "data:image/svg+xml"));
          r.onerror = () => no(new Error("This file couldn't be read."));
          r.readAsDataURL(f);
        });
      }
      setLogo({ name: f.name, canvas, width: canvas.width, height: canvas.height, svg: data });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const { background } = setup;
  useEffect(() => {
    if (!logo) return setViews(null);
    const t = setTimeout(() => {
      const s = { ...setup, background, padding, corners };
      const url = (shape: Shape) => draw(logo, s, shape).toDataURL();
      setViews({ tab: url({ size: 32, solid: false }), apple: url({ size: 180, solid: true }), android: url({ size: 192, solid: true, safe: true }) });
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logo, background, padding, corners]);

  const tags = htmlTags(setup, !!logo?.svg);
  const download = async () => {
    if (!logo) return;
    setBusy(true);
    setError("");
    try {
      const files = [{ name: "favicon.ico", blob: await encodeImage(draw(logo, setup, { size: 192, solid: false }), "ico", { icoSizes: ICO_SIZES }) }];
      for (const i of ICONS) files.push({ name: i.file, blob: await encodeImage(draw(logo, setup, i), "png") });
      if (logo.svg) files.push({ name: "favicon.svg", blob: new Blob([wrapSvg(logo.svg, logo, setup)], { type: "image/svg+xml" }) });
      files.push({ name: "site.webmanifest", blob: new Blob([manifest(setup)], { type: "application/manifest+json" }) });
      files.push({ name: "tags.html", blob: new Blob([`${tags}\n`], { type: "text/html" }) });
      downloadBlob(await zipBlobs(files), `${baseName(logo.name)}-favicon.zip`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!logo)
    return (
      <div className="space-y-3">
        <Dropzone onFiles={(f) => void add(f)} accept={IMAGE_ACCEPT} multiple={false} title={busy ? "Opening the picture…" : "Drop your logo here"} hint="SVG, PNG, JPG, WebP and more" />
        {error && <p className="font-semibold text-danger" role="alert">{error}</p>}
      </div>
    );

  const small = !logo.svg && Math.max(logo.width, logo.height) < 512;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 font-bold break-words">{logo.name}</p>
            <button type="button" className="btn btn-sm shrink-0" onClick={() => setLogo(null)}>Use another logo</button>
          </div>
          {small && <p className="text-sm font-semibold">This logo is only {Math.max(logo.width, logo.height)} pixels wide or tall, so the larger icons will look soft. Use one of 512 pixels or more if you have it.</p>}
          <div className="space-y-3">
            <Check label="Clear background" checked={clear} onChange={setClear} />
            {!clear && (
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} /> Background colour
              </label>
            )}
          </div>
          <Slider label="Space around the logo" value={padding} onChange={setPadding} min={0} max={30} unit="%" />
          <Slider label="Rounded corners" value={corners} onChange={setCorners} min={0} max={50} unit="%" hint="Phones round their own icons, so this only changes the others." />
          <Field label="Website or app name" value={name} onChange={setName} maxLength={45} hint="Shown under the icon on phones. Short names fit best." />
          <Field label="Folder on your website" value={folder} onChange={setFolder} hint="Leave / if the files go in the main folder. Otherwise type something like /icons/." />
          <label className="flex items-center gap-3 text-sm font-semibold">
            <input type="color" value={theme} onChange={(e) => setTheme(e.target.value)} /> Colour of the browser bar on phones
          </label>
        </div>

        <div className="min-w-0 space-y-5" aria-label="Preview" role="group">
          {views && (
            <>
              <div>
                <p className="field-label">Browser tab, light and dark</p>
                {[["#dfe3ea", "#ffffff", "#1c1c1f"], ["#1c1c1f", "#3a3a40", "#f5f5f5"]].map(([bar, tab, ink]) => (
                  <div key={bar} className="mb-2 rounded-xl border-[2.5px] border-ink px-3 pt-2" style={{ backgroundColor: bar }}>
                    <div className="flex w-52 max-w-full items-center gap-2 rounded-t-lg px-3 py-2 text-xs" style={{ backgroundColor: tab, color: ink }}>
                      <img src={views.tab} alt="" width={16} height={16} className="size-4 shrink-0" />
                      <span className="truncate">{name || "My website"}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <p className="field-label">Home screen</p>
                <div className="flex gap-6 rounded-xl border-[2.5px] border-ink bg-[linear-gradient(135deg,#3b6fb6,#7aa6c9)] p-5 text-center text-xs text-white">
                  {([["iPhone", views.apple, "rounded-[22%]"], ["Android", views.android, "rounded-full"]] as const).map(([phone, src, round]) => (
                    <figure key={phone} className="w-20 min-w-0">
                      <img src={src} alt={`Icon on ${phone}`} width={64} height={64} className={`mx-auto size-16 ${round}`} />
                      <figcaption className="mt-1.5 truncate">{name || phone}</figcaption>
                    </figure>
                  ))}
                </div>
                {!background && <p className="mt-1 text-xs text-subtle">Phone icons can't be clear, so they get a white background.</p>}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t-2 border-ink pt-5">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void download()}>
          {busy ? <Spinner /> : <Icon d={icons.download} />} Download all icons
        </button>
        <span className="text-sm text-muted">A ZIP with {ICONS.length + (logo.svg ? 4 : 3)} files</span>
      </div>
      {error && <p className="font-semibold text-danger" role="alert">{error}</p>}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="font-bold">Paste this between &lt;head&gt; and &lt;/head&gt;</h2>
          <button type="button" className="btn btn-sm" onClick={() => void copy(tags)}>
            <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-xl border-[2.5px] border-ink bg-elev p-3 font-mono text-[13px] leading-relaxed" tabIndex={0}>{tags}</pre>
      </div>
    </div>
  );
}
