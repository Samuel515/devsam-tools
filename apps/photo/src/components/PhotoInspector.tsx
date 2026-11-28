import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Segmented, Spinner, useCopy, useStored } from "@devsam/ui/react/ui";
import { downloadBlob, formatBytes, uid, uniqueNames, zipBlobs } from "@devsam/ui/lib/files";
import { IMAGE_ACCEPT } from "@devsam/ui/lib/image";
import { inspect, releaseReport, type Clue, type Report } from "../lib/inspect";
import { clean, type Cleaned, type StripMode } from "../lib/strip";
import type { Credentials } from "../lib/credentials";

type Creds = { status: "loading" } | { status: "done"; data: Credentials | null } | { status: "error"; message: string };

type Item = {
  id: string;
  file: File;
  status: "queued" | "working" | "done" | "error";
  report?: Report;
  error?: string;
  creds?: Creds;
  cleaned?: Cleaned & { mode: StripMode };
};

const paths = {
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
  shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  share: "M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v13M7 8l5-5 5 5",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  edit: icons.edit,
  phone: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-5M12 8h.01",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
};

const TAGS: Record<Clue["tag"], { icon: string; tone: string; label: string }> = {
  ai: { icon: paths.spark, tone: "text-violet-500 bg-violet-500/12", label: "AI" },
  shared: { icon: paths.share, tone: "text-sky-500 bg-sky-500/12", label: "Shared" },
  edited: { icon: paths.edit, tone: "text-amber-500 bg-amber-500/12", label: "Edited" },
  camera: { icon: paths.camera, tone: "text-emerald-500 bg-emerald-500/12", label: "Camera" },
  author: { icon: paths.user, tone: "text-teal-500 bg-teal-500/12", label: "Author" },
  screenshot: { icon: paths.phone, tone: "text-slate-500 bg-slate-500/12", label: "Screenshot" },
  privacy: { icon: paths.lock, tone: "text-rose-500 bg-rose-500/12", label: "Privacy" },
  none: { icon: paths.info, tone: "text-subtle bg-hover", label: "" },
};

const LEVEL: Record<Clue["level"], string> = { strong: "In the file", hint: "Likely", info: "Note" };

const FORMAT_LABEL: Record<string, string> = { jpeg: "JPG", png: "PNG", webp: "WebP", gif: "GIF", heic: "HEIC", avif: "AVIF", tiff: "TIFF", bmp: "BMP", other: "Image" };

export default function PhotoInspector({ focus }: { focus?: "remove" | "location" | "ai" }) {
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useStored<StripMode>("photo-strip-mode", "all");
  const [zipping, setZipping] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const running = useRef(false);

  const patch = useCallback((id: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x))), []);

  const loadCreds = useCallback(
    async (id: string, r: Report) => {
      if (!r.c2pa) return;
      patch(id, { creds: { status: "loading" } });
      try {
        const { readCredentials } = await import("../lib/credentials");
        const data = await readCredentials(r.file, r.file.type || `image/${r.format}`);
        patch(id, { creds: { status: "done", data } });
      } catch (e) {
        patch(id, { creds: { status: "error", message: (e as Error).message || "Couldn't read the Content Credentials." } });
      }
    },
    [patch],
  );

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      for (;;) {
        const next = itemsRef.current.find((x) => x.status === "queued");
        if (!next) break;
        patch(next.id, { status: "working" });
        itemsRef.current = itemsRef.current.map((x) => (x.id === next.id ? { ...x, status: "working" } : x));
        try {
          const report = await inspect(next.file);
          patch(next.id, { status: "done", report });
          itemsRef.current = itemsRef.current.map((x) => (x.id === next.id ? { ...x, status: "done", report } : x));
          void loadCreds(next.id, report);
        } catch (e) {
          patch(next.id, { status: "error", error: (e as Error).message || "This image couldn't be read." });
          itemsRef.current = itemsRef.current.map((x) => (x.id === next.id ? { ...x, status: "error" } : x));
        }
      }
    } finally {
      running.current = false;
    }
  }, [patch, loadCreds]);

  const add = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      const fresh = files.map((file) => ({ id: uid(), file, status: "queued" as const }));
      setItems((xs) => [...xs, ...fresh]);
      itemsRef.current = [...itemsRef.current, ...fresh];
      setSelected((s) => s ?? fresh[0]!.id);
      if (files.length === 1) setSelected(fresh[0]!.id);
      void pump();
    },
    [pump],
  );

  const remove = (id: string) => {
    const it = items.find((x) => x.id === id);
    if (it?.report) releaseReport(it.report);
    const rest = items.filter((x) => x.id !== id);
    setItems(rest);
    itemsRef.current = rest;
    if (selected === id) setSelected(rest[0]?.id ?? null);
  };

  const reset = () => {
    items.forEach((x) => x.report && releaseReport(x.report));
    setItems([]);
    itemsRef.current = [];
    setSelected(null);
  };

  useEffect(() => () => itemsRef.current.forEach((x) => x.report && releaseReport(x.report)), []);

  const cleanOne = async (it: Item) => {
    if (!it.report) return;
    const c = await clean(it.report, mode);
    patch(it.id, { cleaned: { ...c, mode } });
    return c;
  };

  const download = async (it: Item) => {
    const c = await cleanOne(it);
    if (c) downloadBlob(c.blob, c.name);
  };

  const zipAll = async () => {
    setZipping(true);
    try {
      const done = items.filter((x) => x.report);
      const outs: Cleaned[] = [];
      for (const it of done) {
        const c = await cleanOne(it);
        if (c) outs.push(c);
      }
      const names = uniqueNames(outs.map((o) => o.name));
      downloadBlob(await zipBlobs(outs.map((o, i) => ({ name: names[i]!, blob: o.blob }))), "photos-clean.zip");
    } finally {
      setZipping(false);
    }
  };

  const inspectCleaned = (it: Item) => {
    if (!it.cleaned) return;
    add([new File([it.cleaned.blob], it.cleaned.name, { type: it.cleaned.blob.type })]);
  };

  const current = items.find((x) => x.id === selected) ?? items[0];

  if (!items.length) {
    return (
      <Dropzone
        onFiles={add}
        accept={IMAGE_ACCEPT}
        title={focus === "remove" ? "Drop photos to remove their metadata" : "Drop a photo to inspect it"}
        hint="JPG, PNG, WebP, HEIC and more · never uploaded"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setSelected(it.id)}
              aria-pressed={it.id === current?.id}
              title={it.file.name}
              className={`relative size-14 shrink-0 overflow-hidden rounded-lg border bg-sunken ${it.id === current?.id ? "border-accent ring-2 ring-accent/30" : "border-line"}`}
            >
              {it.report ? <img src={it.report.preview} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center">{it.status === "error" ? <Icon d={icons.close} /> : <Spinner />}</span>}
              <span className="sr-only">{it.file.name}</span>
            </button>
          ))}
          <label className="grid size-14 shrink-0 cursor-pointer place-items-center rounded-lg border border-dashed border-line text-muted hover:text-fg" title="Add photos">
            <Icon d={icons.plus} />
            <span className="sr-only">Add photos</span>
            <input type="file" accept={IMAGE_ACCEPT} multiple className="sr-only" onChange={(e) => (add(Array.from(e.target.files ?? [])), (e.target.value = ""))} />
          </label>
        </div>
        {items.length > 1 && (
          <button type="button" className="btn btn-sm" onClick={zipAll} disabled={zipping || !items.some((x) => x.report)}>
            {zipping ? <Spinner /> : <Icon d={icons.download} />} Clean all ({items.filter((x) => x.report).length}) as ZIP
          </button>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
          Start over
        </button>
      </div>

      {current && <ItemView key={current.id} it={current} mode={mode} setMode={setMode} focus={focus} onDownload={() => download(current)} onInspectClean={() => inspectCleaned(current)} onRemove={() => remove(current.id)} />}
    </div>
  );
}

function ItemView({
  it,
  mode,
  setMode,
  focus,
  onDownload,
  onInspectClean,
  onRemove,
}: {
  it: Item;
  mode: StripMode;
  setMode: (m: StripMode) => void;
  focus?: string;
  onDownload: () => Promise<void>;
  onInspectClean: () => void;
  onRemove: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (it.status === "error") {
    return (
      <div className="rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger" role="alert">
        <p className="font-medium">{it.file.name}</p>
        <p className="mt-1">{it.error}</p>
        <button type="button" className="btn btn-sm mt-3" onClick={onRemove}>
          Remove
        </button>
      </div>
    );
  }
  const r = it.report;
  if (!r) {
    return (
      <p className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
        <Spinner /> Reading {it.file.name}…
      </p>
    );
  }
  const metaBytes = r.blocks.reduce((n, b) => n + b.size, 0);
  const cleaned = it.cleaned?.mode === mode ? it.cleaned : undefined;
  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      await onDownload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const removePanel = (
    <Panel title="Remove metadata" icon={paths.shield}>
      <Segmented
        label="What to remove"
        value={mode}
        onChange={setMode}
        options={[
          { value: "all", label: "Everything" },
          { value: "location", label: "Location only" },
        ]}
      />
      <p className="mt-2 text-sm text-muted">
        {mode === "all"
          ? "Removes location, camera, dates, software, captions and Content Credentials. Keeps the colour profile and which way up the photo goes."
          : "Removes the GPS location, plus XMP, IPTC and Content Credentials, which can repeat it. Keeps camera and date details."}
      </p>
      {!r.blocks.length && <p className="mt-2 text-sm text-success">This photo has no metadata to remove.</p>}
      <button type="button" className="btn btn-primary mt-3 w-full" onClick={run} disabled={busy}>
        {busy ? <Spinner /> : <Icon d={icons.download} />} Download clean copy
      </button>
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
      {cleaned && (
        <div className="mt-3 rounded-lg bg-sunken p-3 text-sm">
          <p>
            <span className="font-medium">{cleaned.name}</span> · {formatBytes(cleaned.blob.size)}
            {r.file.size > cleaned.blob.size && cleaned.lossless && <span className="text-muted"> ({formatBytes(r.file.size - cleaned.blob.size)} removed)</span>}
          </p>
          <p className="mt-1 text-muted">{cleaned.lossless ? "The pixels are untouched: only the metadata was taken out." : `Saved as ${cleaned.name.endsWith(".png") ? "PNG" : "JPG"}, because ${FORMAT_LABEL[r.format]} metadata can't be removed without re-saving.`}</p>
          <button type="button" className="mt-2 inline-flex items-center gap-1 font-medium text-accent hover:underline" onClick={onInspectClean}>
            <Icon d={paths.search} className="size-3.5" /> Check the clean copy
          </button>
        </div>
      )}
    </Panel>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-line bg-sunken">
          <div className="checker grid max-h-[60vh] place-items-center">
            <img src={r.preview} alt={r.file.name} className="max-h-[60vh] w-auto max-w-full object-contain" />
          </div>
          <div className="flex items-center gap-2 border-t border-line px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{r.file.name}</p>
              <p className="font-mono text-xs text-subtle">
                {FORMAT_LABEL[r.format]} · {r.width} × {r.height} · {formatBytes(r.file.size)}
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-icon" onClick={onRemove} title="Remove this photo">
              <Icon d={icons.trash} />
              <span className="sr-only">Remove this photo</span>
            </button>
          </div>
        </div>
        {removePanel}
        <div className="hidden lg:block">
          <SearchPanel r={r} />
        </div>
      </div>

      <div className="space-y-4">
        <Summary r={r} metaBytes={metaBytes} creds={it.creds} />
        {focus === "location" && <LocationPanel r={r} />}
        <CluesPanel r={r} creds={it.creds} />
        {focus !== "location" && <LocationPanel r={r} />}
        <CredentialsPanel r={r} creds={it.creds} />
        {r.thumb && <ThumbPanel r={r} />}
        <AllMetadata r={r} />
        <div className="lg:hidden">
          <SearchPanel r={r} />
        </div>
      </div>
    </div>
  );
}

function Panel({ title, icon, children, aside }: { title: string; icon: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-elev p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-md bg-accent-soft text-accent">
          <Icon d={icon} className="size-4" />
        </span>
        <h3 className="flex-1 text-sm font-semibold">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Summary({ r, metaBytes, creds }: { r: Report; metaBytes: number; creds?: Creds }) {
  const credText = !r.c2pa ? "None" : creds?.status === "done" ? (creds.data ? (creds.data.ai ? "Found · AI-generated" : "Found") : "Unreadable") : creds?.status === "error" ? "Unreadable" : "Reading…";
  const facts: [string, ReactNode, boolean][] = [
    ["Taken", r.taken ?? "Not in file", Boolean(r.taken)],
    ["Camera", r.camera ? `${r.camera}${r.lens && !r.lens.includes(r.camera) ? ` · ${r.lens}` : ""}` : "Not in file", Boolean(r.camera)],
    ["Location", r.gps ? <a href="#location" className="text-accent hover:underline">Found · see map</a> : "Not in file", Boolean(r.gps)],
    ["Software", r.software ?? "Not in file", Boolean(r.software)],
    ["Content Credentials", credText, r.c2pa],
    ["Metadata", r.blocks.length ? `${r.blocks.length} ${r.blocks.length === 1 ? "block" : "blocks"}${metaBytes ? ` · ${formatBytes(metaBytes)}` : ""}` : "None", r.blocks.length > 0],
  ];
  if (r.author) facts.splice(4, 0, ["Author", r.author, true]);
  return (
    <section className="rounded-xl border border-line bg-elev p-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {facts.map(([k, v, found]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs text-subtle">{k}</dt>
            <dd className={`mt-0.5 truncate text-sm ${found ? "font-medium" : "text-muted"}`} title={typeof v === "string" ? v : undefined}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CluesPanel({ r, creds }: { r: Report; creds?: Creds }) {
  const clues = [...r.clues];
  if (creds?.status === "done" && creds.data?.ai && !clues.some((c) => c.tag === "ai" && c.level === "strong")) {
    clues.unshift({ level: "strong", tag: "ai", title: "Content Credentials say AI was used", body: "The signed record inside the file says generative AI made or changed this image. See Content Credentials below." });
  }
  const order = ["ai", "author", "shared", "edited", "screenshot", "camera", "privacy", "none"];
  clues.sort((a, b) => order.indexOf(a.tag) - order.indexOf(b.tag) || ["strong", "hint", "info"].indexOf(a.level) - ["strong", "hint", "info"].indexOf(b.level));
  return (
    <Panel title="Where it's been" icon={paths.search}>
      {clues.length ? (
        <ul className="space-y-3">
          {clues.map((c, i) => {
            const t = TAGS[c.tag];
            return (
              <li key={i} className="flex gap-3">
                <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${t.tone}`}>
                  <Icon d={t.icon} className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {c.title} <span className="ml-1 rounded bg-hover px-1.5 py-0.5 align-middle text-[11px] font-normal text-subtle">{LEVEL[c.level]}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{c.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">No clues in this file: no camera, app, author or AI details. That's normal for photos that were downloaded from social media, because those sites remove them. Try searching the web for other copies.</p>
      )}
      <p className="mt-4 border-t border-line pt-3 text-xs text-subtle">Metadata can be removed or faked. These clues show what the file says about itself, not proof of where it came from.</p>
    </Panel>
  );
}

function LocationPanel({ r }: { r: Report }) {
  const [map, setMap] = useState(false);
  const { copied, copy } = useCopy();
  if (!r.gps) {
    return (
      <Panel title="Location" icon={paths.pin}>
        <p className="text-sm text-muted">No GPS location in this file. {r.camera ? "Location may have been off on the camera, or removed by an app." : "Most apps remove it when a photo is shared."}</p>
      </Panel>
    );
  }
  const { lat, lon, altitude, direction } = r.gps;
  const d = 0.006;
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d},${lon + d},${lat + d}&layer=mapnik&marker=${lat},${lon}`;
  const coords = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  return (
    <div id="location" className="scroll-mt-24">
      <Panel title="Location" icon={paths.pin}>
        <p className="font-mono text-sm">
          {coords}
          <button type="button" className="btn btn-ghost btn-sm ml-1 align-middle" onClick={() => copy(coords)}>
            <Icon d={copied ? icons.check : icons.copy} className="size-3.5" /> {copied ? "Copied" : "Copy"}
          </button>
        </p>
        {(altitude !== undefined || direction !== undefined) && (
          <p className="mt-1 text-sm text-muted">
            {altitude !== undefined && `Altitude ${Math.round(altitude)} m`}
            {altitude !== undefined && direction !== undefined && " · "}
            {direction !== undefined && `Facing ${Math.round(direction)}° (${compass(direction)})`}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {!map && (
            <button type="button" className="btn btn-sm" onClick={() => setMap(true)}>
              <Icon d={paths.pin} className="size-3.5" /> Show on map
            </button>
          )}
          <a className="btn btn-sm" href={`https://www.google.com/maps?q=${lat},${lon}`} target="_blank" rel="noopener noreferrer">
            Google Maps <Icon d={paths.external} className="size-3.5" />
          </a>
          <a className="btn btn-sm" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`} target="_blank" rel="noopener noreferrer">
            OpenStreetMap <Icon d={paths.external} className="size-3.5" />
          </a>
        </div>
        {map ? (
          <iframe title="Where the photo was taken" src={embed} className="mt-3 h-72 w-full rounded-lg border border-line" loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <p className="mt-2 text-xs text-subtle">The map loads from OpenStreetMap, so these coordinates are sent there when you open it. Nothing else is.</p>
        )}
        <p className="mt-3 text-xs text-subtle">This is where the device was when the photo was saved. Phones can be off by a few metres indoors, and locations can be edited.</p>
      </Panel>
    </div>
  );
}

const compass = (deg: number) => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((deg % 360) + 360) % 360 / 45) % 8];

function CredentialsPanel({ r, creds }: { r: Report; creds?: Creds }) {
  if (!r.c2pa) {
    return (
      <Panel title="Content Credentials" icon={paths.shield}>
        <p className="text-sm text-muted">None in this file. Content Credentials (C2PA) are a signed record of who made an image and how it was changed. ChatGPT, Adobe Firefly, Google, some newer cameras and phones add them, but most photos don't have them yet, and many sites remove them on upload. Having none doesn't mean the image is fake or real.</p>
      </Panel>
    );
  }
  if (!creds || creds.status === "loading") {
    return (
      <Panel title="Content Credentials" icon={paths.shield}>
        <p className="flex items-center gap-2 text-sm text-muted">
          <Spinner /> Reading Content Credentials. The reader downloads once (about 9 MB).
        </p>
      </Panel>
    );
  }
  if (creds.status === "error" || !creds.data) {
    return (
      <Panel title="Content Credentials" icon={paths.shield}>
        <p className="text-sm text-muted">This file seems to carry Content Credentials, but they couldn't be read{creds.status === "error" ? `: ${creds.message}` : "."}</p>
      </Panel>
    );
  }
  const c = creds.data;
  const ok = c.state === "Trusted" || c.state === "Valid";
  return (
    <Panel
      title="Content Credentials"
      icon={paths.shield}
      aside={
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ok ? "bg-success/15 text-success" : "bg-danger/15 text-danger"}`}>
          {c.state === "Trusted" ? "Signed by a trusted issuer" : ok ? "Signature valid" : c.state === "Invalid" ? "Doesn't match" : "Unverified"}
        </span>
      }
    >
      {c.ai && (
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-violet-500/12 px-3 py-2 text-sm font-medium text-violet-500">
          <Icon d={paths.spark} /> Made or changed with generative AI
        </p>
      )}
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
        {c.app && <Fact k="Made with" v={c.app} />}
        {c.signedBy && <Fact k="Signed by" v={c.signedBy} />}
        {c.signedAt && <Fact k="Signed" v={c.signedAt} />}
        {c.title && <Fact k="Title" v={c.title} />}
      </dl>
      {c.steps.length > 0 && (
        <ol className="mt-3 space-y-1.5 border-l border-line pl-4 text-sm">
          {c.steps.map((s, i) => (
            <li key={i}>
              <span className="font-medium">{s.action}</span>
              {s.source && <span className="text-muted"> · {s.source}</span>}
              {s.tool && <span className="text-muted"> · {s.tool}</span>}
              {s.when && <span className="text-subtle"> · {s.when}</span>}
            </li>
          ))}
        </ol>
      )}
      {c.ingredients.length > 0 && <p className="mt-3 text-sm text-muted">Made from: {c.ingredients.join(", ")}</p>}
      {c.history > 0 && <p className="mt-1 text-sm text-muted">{c.history} earlier {c.history === 1 ? "record" : "records"} in the history.</p>}
      {!ok && c.problems.length > 0 && <p className="mt-3 text-sm text-danger">{c.state === "Invalid" ? "The file was changed after it was signed, or the signature is broken. " : ""}{c.problems.join(" ")}</p>}
      <p className="mt-3 text-xs text-subtle">
        For the full record, upload the file to{" "}
        <a className="underline" href="https://contentcredentials.org/verify" target="_blank" rel="noopener noreferrer">
          contentcredentials.org/verify
        </a>
        .
      </p>
    </Panel>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-subtle">{k}</dt>
      <dd className="truncate" title={v}>
        {v}
      </dd>
    </div>
  );
}

const ENGINES = [
  { name: "Google Lens", url: "https://images.google.com/", tip: "Open “Exact matches” to see where the same photo appears." },
  { name: "TinEye", url: "https://tineye.com/", tip: "Sort by “Oldest” to find the earliest copy it knows about." },
  { name: "Bing", url: "https://www.bing.com/visualsearch", tip: "Often finds pages the others miss." },
  { name: "Yandex", url: "https://yandex.com/images/", tip: "Strong on places and older copies." },
];

function SearchPanel({ r }: { r: Report }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const canCopy = typeof ClipboardItem !== "undefined";
  const copyImage = async () => {
    try {
      const max = 2048;
      const s = Math.min(1, max / Math.max(r.canvas.width, r.canvas.height));
      const c = document.createElement("canvas");
      c.width = Math.round(r.canvas.width * s);
      c.height = Math.round(r.canvas.height * s);
      c.getContext("2d")!.drawImage(r.canvas, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error())), "image/png"));
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <Panel title="Find other copies online" icon={paths.search}>
      <p className="text-sm text-muted">Reverse image search shows where else a photo appears, which is the best way to trace it back. {canCopy ? "Copy the photo, open a search engine, then paste it in with Ctrl+V (or long-press on a phone)." : "Open a search engine and upload the photo there."}</p>
      {canCopy && (
        <button type="button" className="btn btn-sm mt-3" onClick={copyImage}>
          <Icon d={state === "copied" ? icons.check : icons.copy} className="size-3.5" /> {state === "copied" ? "Photo copied" : "Copy photo"}
        </button>
      )}
      {state === "failed" && <p className="mt-2 text-sm text-danger">Your browser blocked copying. Upload the file to the search engine instead.</p>}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {ENGINES.map((e) => (
          <li key={e.name}>
            <a href={e.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-line p-2.5 transition-colors hover:bg-hover">
              <span className="flex items-center gap-1 text-sm font-medium">
                {e.name} <Icon d={paths.external} className="size-3.5 text-subtle" />
              </span>
              <span className="mt-0.5 block text-xs text-muted">{e.tip}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-subtle">The photo is only sent to a search engine if you paste or upload it there yourself.</p>
    </Panel>
  );
}

function ThumbPanel({ r }: { r: Report }) {
  return (
    <Panel title="Embedded preview" icon={icons.eye}>
      <p className="text-sm text-muted">
        {r.thumb!.mismatch
          ? "The small preview the camera saved inside the file doesn't match the photo's shape, so the photo was probably cropped or edited later."
          : "Cameras save a small preview inside the file. It matches the photo's shape, so there's no sign of cropping."}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <figure>
          <img src={r.thumb!.url} alt="Embedded preview" className="max-h-40 rounded border border-line" />
          <figcaption className="mt-1 text-xs text-subtle">Stored preview</figcaption>
        </figure>
        <figure>
          <img src={r.preview} alt="The photo" className="max-h-40 rounded border border-line" />
          <figcaption className="mt-1 text-xs text-subtle">The photo</figcaption>
        </figure>
      </div>
    </Panel>
  );
}

function AllMetadata({ r }: { r: Report }) {
  const [q, setQ] = useState("");
  const { copied, copy } = useCopy();
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    return r.groups.map((g) => ({ ...g, rows: s ? g.rows.filter(([k, v]) => k.toLowerCase().includes(s) || v.toLowerCase().includes(s)) : g.rows })).filter((g) => g.rows.length);
  }, [r, q]);
  const total = r.groups.reduce((n, g) => n + g.rows.length, 0);
  const asText = () => r.groups.map((g) => `# ${g.label}\n${g.rows.map(([k, v]) => `${k}: ${v}`).join("\n")}`).join("\n\n");
  return (
    <Panel
      title={`All metadata${total ? ` (${total})` : ""}`}
      icon={icons.file}
      aside={
        total > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(asText())}>
            <Icon d={copied ? icons.check : icons.copy} className="size-3.5" /> {copied ? "Copied" : "Copy all"}
          </button>
        )
      }
    >
      {total === 0 ? (
        <p className="text-sm text-muted">No readable metadata.</p>
      ) : (
        <>
          <input className="input w-full" type="search" placeholder="Search fields, e.g. date, GPS, software" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search metadata" />
          <div className="mt-3 space-y-2">
            {groups.map((g, i) => (
              <details key={g.id} open={Boolean(q) || i === 0} className="rounded-lg border border-line">
                <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium">
                  {g.label} <span className="font-normal text-subtle">({g.rows.length})</span>
                </summary>
                <table className="w-full table-fixed border-t border-line text-sm">
                  <tbody>
                    {g.rows.map(([k, v]) => (
                      <tr key={k} className="border-b border-line last:border-0 align-top">
                        <th scope="row" className="w-2/5 px-3 py-1.5 text-left font-normal text-muted [overflow-wrap:anywhere]">
                          {k}
                        </th>
                        <td className="px-3 py-1.5 font-mono text-xs [overflow-wrap:anywhere] whitespace-pre-wrap">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            ))}
            {!groups.length && <p className="text-sm text-muted">Nothing matches “{q}”.</p>}
          </div>
        </>
      )}
      {r.blocks.length > 0 && (
        <p className="mt-3 text-xs text-subtle">
          Blocks in the file: {r.blocks.map((b) => `${b.label}${b.size ? ` (${formatBytes(b.size)})` : ""}`).join(", ")}.
        </p>
      )}
    </Panel>
  );
}
