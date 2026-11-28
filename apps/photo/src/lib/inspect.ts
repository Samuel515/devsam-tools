// Reads everything a photo says about itself and turns it into a report.
import exifr from "exifr";
import { decodeImage } from "@devsam/ui/lib/image";
import { hasC2paBytes, includesAscii, readContainer, readIfd0Short, type Block, type Container, type Format, type PngText } from "./container";

export type Gps = { lat: number; lon: number; altitude?: number; direction?: number };

export type Clue = {
  /** strong: the file says so. hint: a likely guess. info: worth knowing. */
  level: "strong" | "hint" | "info";
  tag: "ai" | "shared" | "edited" | "camera" | "author" | "screenshot" | "privacy" | "none";
  title: string;
  body: string;
};

export type Row = [string, string];
export type Group = { id: string; label: string; rows: Row[] };

export type Report = {
  file: File;
  bytes: Uint8Array;
  format: Format;
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
  preview: string;
  container: Container;
  orientation?: number;
  gps?: Gps;
  camera?: string;
  lens?: string;
  taken?: string;
  software?: string;
  author?: string;
  groups: Group[];
  xmp: Record<string, string>;
  texts: PngText[];
  thumb?: { url: string; mismatch: boolean };
  c2pa: boolean;
  clues: Clue[];
  /** Blocks of metadata, excluding colour profiles. */
  blocks: Block[];
};

// ---------- XMP ----------

/** Flattens XMP packets into "prefix:Name" → value. */
export function parseXmp(packets: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof DOMParser === "undefined") return out;
  for (const packet of packets) {
    const start = packet.indexOf("<x:xmpmeta");
    const end = packet.lastIndexOf("</x:xmpmeta>");
    const xml = start >= 0 && end > start ? packet.slice(start, end + 12) : packet;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) continue;
    const descs = doc.getElementsByTagNameNS("http://www.w3.org/1999/02/22-rdf-syntax-ns#", "Description");
    for (const d of Array.from(descs)) {
      for (const a of Array.from(d.attributes)) {
        if (a.prefix === "xmlns" || a.name === "xmlns" || a.name === "rdf:about") continue;
        out[a.name] = a.value;
      }
      for (const el of Array.from(d.children)) {
        const lis = el.getElementsByTagNameNS("http://www.w3.org/1999/02/22-rdf-syntax-ns#", "li");
        if (lis.length) {
          out[el.tagName] = Array.from(lis)
            .map((li) => {
              const attrs = Array.from(li.attributes).filter((x) => !x.name.startsWith("xml"));
              if (li.children.length || attrs.length) {
                const parts = attrs.map((x) => `${x.localName}: ${x.value}`);
                for (const c of Array.from(li.getElementsByTagName("*"))) if (!c.children.length && c.textContent?.trim()) parts.push(`${c.localName}: ${c.textContent.trim()}`);
                return parts.join(", ");
              }
              return li.textContent?.trim() ?? "";
            })
            .filter(Boolean)
            .join(" | ");
        } else if (!el.children.length) {
          const t = el.textContent?.trim();
          if (t) out[el.tagName] = t;
          const res = el.getAttributeNS("http://www.w3.org/1999/02/22-rdf-syntax-ns#", "resource");
          if (!t && res) out[el.tagName] = res;
        }
      }
    }
  }
  return out;
}

// ---------- formatting ----------

const LABELS: Record<string, string> = {
  ifd0: "Image and device",
  exif: "Camera and exposure",
  gps: "Location (GPS)",
  ifd1: "Embedded thumbnail",
  iptc: "IPTC (captions and credits)",
  interop: "Interoperability",
};

function show(v: unknown): string | null {
  if (v === undefined || v === null || v === "") return null;
  if (v instanceof Date) return isNaN(+v) ? null : v.toLocaleString();
  if (v instanceof Uint8Array || v instanceof ArrayBuffer) return `${v.byteLength} bytes of binary data`;
  if (Array.isArray(v)) {
    if (v.length > 16 && typeof v[0] === "number") return `${v.length} values`;
    return v.map((x) => show(x)).filter(Boolean).join(", ");
  }
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(+v.toFixed(6));
  if (typeof v === "object") return JSON.stringify(v);
  const s = String(v).replace(/\0+$/, "").trim();
  return s || null;
}

const spaced = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2");

function groupsFrom(meta: Record<string, unknown> | undefined): Group[] {
  if (!meta) return [];
  const groups: Group[] = [];
  for (const [id, block] of Object.entries(meta)) {
    if (!block || typeof block !== "object" || block instanceof Uint8Array) continue;
    const rows: Row[] = [];
    for (const [k, v] of Object.entries(block as Record<string, unknown>)) {
      const s = show(v);
      if (s !== null) rows.push([spaced(k), s.length > 600 ? s.slice(0, 600) + "…" : s]);
    }
    if (rows.length) groups.push({ id, label: LABELS[id] ?? id.toUpperCase(), rows });
  }
  return groups;
}

const dateText = (v: unknown, offset?: unknown) => {
  if (!(v instanceof Date) || isNaN(+v)) return typeof v === "string" ? v : undefined;
  const s = v.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  return typeof offset === "string" ? `${s} (UTC${offset})` : s;
};

// ---------- clues ----------

const day = (y: string, m: string, d: string) => {
  const t = new Date(+y, +m - 1, +d);
  return isNaN(+t) ? `${y}-${m}-${d}` : t.toLocaleDateString(undefined, { dateStyle: "medium" });
};

function nameClues(name: string): Clue[] {
  const n = name.replace(/\.[^.]+$/, "");
  const c: Clue[] = [];
  const shared = (app: string, body: string): Clue => ({ level: "hint", tag: "shared", title: `File name points to ${app}`, body });
  let m: RegExpMatchArray | null;
  if ((m = n.match(/^IMG-(\d{4})(\d{2})(\d{2})-WA\d+/i))) c.push(shared("WhatsApp", `Android saves WhatsApp photos with names like this. It was received or saved on ${day(m[1]!, m[2]!, m[3]!)}.`));
  else if ((m = n.match(/^WhatsApp Image (\d{4})-(\d{2})-(\d{2})/i))) c.push(shared("WhatsApp", `WhatsApp names downloads like this. It was saved on ${day(m[1]!, m[2]!, m[3]!)}.`));
  else if ((m = n.match(/^photo_(\d{4})-(\d{2})-(\d{2})_/))) c.push(shared("Telegram", `Telegram Desktop names saved photos like this, dated ${day(m[1]!, m[2]!, m[3]!)}.`));
  else if ((m = n.match(/^FB_IMG_(\d{13})/))) {
    const t = new Date(+m[1]!);
    c.push(shared("Facebook", `The Facebook app names saved photos like this. The number is the time it was saved: ${t.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.`));
  } else if (/^received_\d+/.test(n)) c.push(shared("Facebook Messenger", "Messenger on Android names received photos like this."));
  else if ((m = n.match(/^signal-(\d{4})-(\d{2})-(\d{2})/))) c.push(shared("Signal", `Signal names saved photos like this, dated ${day(m[1]!, m[2]!, m[3]!)}.`));
  else if (/^Snapchat-\d+/i.test(n)) c.push(shared("Snapchat", "Snapchat names saved photos like this."));
  else if (/^(Screenshot|Screen ?Shot|Capture d.écran|Bildschirmfoto)/i.test(n)) c.push({ level: "hint", tag: "screenshot", title: "File name says screenshot", body: "This looks like a screenshot rather than a photo from a camera." });
  else if (/^DALL[·.\s-]?E/i.test(n) || /^ChatGPT Image/i.test(n)) c.push({ level: "strong", tag: "ai", title: "File name points to ChatGPT / DALL·E", body: "OpenAI names generated images like this. File names can be changed, so check the other clues too." });
  else if (/^Gemini_Generated_Image/i.test(n)) c.push({ level: "strong", tag: "ai", title: "File name points to Google Gemini", body: "Gemini names generated images like this. File names can be changed, so check the other clues too." });
  else if (/^Firefly/i.test(n)) c.push({ level: "hint", tag: "ai", title: "File name points to Adobe Firefly", body: "Firefly names generated images like this." });
  else if (/_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(n) && /_/.test(n.slice(0, -37))) c.push({ level: "hint", tag: "ai", title: "File name looks like Midjourney", body: "Midjourney names images as user_prompt-words_id. Other sites use similar names, so treat this as a weak hint." });
  else if (/^(PXL_\d{8}|IMG_\d{8}_\d{6}|\d{8}_\d{6}|IMG_\d{4}$|DSC_?\d{4}|_DSC\d{4}|DSCF\d{4}|P\d{7})/i.test(n)) c.push({ level: "hint", tag: "camera", title: "Camera-style file name", body: "Phones and cameras name original photos like this. It may be the original file, or a copy that kept its name." });
  return c;
}

const EDITORS = /photoshop|lightroom|gimp|snapseed|picsart|canva|facetune|vsco|pixelmator|affinity|luminar|meitu|beautyplus|remini|photoroom|capcut|instagram|snapchat|tiktok|paint\.net|krita|figma|photopea|fotor|polarr|darktable|capture one|acdsee|faststone|irfanview|picasa|preview|photos/i;
const AI_TOOLS = /midjourney|dall[·.\s-]?e|openai|chatgpt|firefly|stable diffusion|stability|comfyui|automatic1111|invokeai|imagen|gemini|google ai|leonardo|ideogram|flux|black forest|runway|nightcafe|dreamstudio|bing image creator|designer|grok|aurora|kling|seedream|recraft/i;
const AI_SOURCE = /trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia|algorithmicMedia|compositeSynthetic/i;

/** Long side in pixels that common apps resize to. */
const RESIZE_SIZES: Record<number, string> = {
  1600: "WhatsApp (standard quality)",
  1280: "Telegram or WhatsApp",
  1080: "Instagram",
  2048: "Facebook or X (Twitter)",
  4096: "WhatsApp HD or X (Twitter)",
  960: "Facebook",
  720: "Facebook or a messaging app",
};

type ClueInput = {
  file: File;
  c: Container;
  ifd0: Record<string, unknown>;
  exif: Record<string, unknown>;
  iptc: Record<string, unknown>;
  xmp: Record<string, string>;
  gps?: Gps;
  width: number;
  height: number;
  thumbMismatch: boolean;
  hasCamera: boolean;
  c2pa: boolean;
};

function buildClues(x: ClueInput): Clue[] {
  const clues: Clue[] = [];
  const { c, ifd0, exif, iptc, xmp } = x;
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

  // AI labels in metadata.
  const source = [xmp["Iptc4xmpExt:DigitalSourceType"], text(iptc.DigitalSourceType)].find((s) => s && AI_SOURCE.test(s));
  if (source) clues.push({ level: "strong", tag: "ai", title: "Labelled as AI-generated", body: `The file's IPTC "digital source type" says it was made by a generative AI model (${source.split("/").pop()}). Google, Meta, OpenAI and Adobe add this label.` });
  const credit = [text(iptc.Credit), xmp["photoshop:Credit"]].find((s) => s && /made with .*ai|ai generated/i.test(s));
  if (credit) clues.push({ level: "strong", tag: "ai", title: `Credit says "${credit}"`, body: "Google adds this line to images made or edited with its AI tools." });
  const params = c.texts.find((t) => t.key === "parameters" || t.key === "prompt" || t.key === "workflow" || t.key === "Dream" || t.key === "sd-metadata" || t.key === "invokeai_metadata");
  if (params) clues.push({ level: "strong", tag: "ai", title: "Contains AI generation settings", body: `The PNG has a "${params.key}" text field, which Stable Diffusion tools (Automatic1111, ComfyUI, InvokeAI) write with the prompt and settings used. See it under "All metadata".` });
  const tools = [text(ifd0.Software), xmp["xmp:CreatorTool"], ...c.texts.filter((t) => /software|source|author|description|comment/i.test(t.key)).map((t) => t.value)].filter(Boolean) as string[];
  const ai = tools.find((t) => AI_TOOLS.test(t));
  if (ai && !params) clues.push({ level: "strong", tag: "ai", title: "Made with an AI tool", body: `The file names the tool that made it: "${ai.slice(0, 120)}".` });

  // Where it's been.
  if (c.app13 && includesAscii(c.app13, "FBMD")) clues.push({ level: "strong", tag: "shared", title: "Downloaded from Facebook, Instagram or Messenger", body: "Meta's apps add an \"FBMD\" code to the photos they serve. This copy came from one of them, not straight from a camera." });
  clues.push(...nameClues(x.file.name));

  const software = text(ifd0.Software);
  const appleOs = /^apple/i.test(text(ifd0.Make)) && /^\d+(\.\d+)*$/.test(software);
  const editor = [software, xmp["xmp:CreatorTool"]].find((s) => s && !appleOs && EDITORS.test(s) && !AI_TOOLS.test(s));
  if (editor) clues.push({ level: "strong", tag: "edited", title: `Saved with ${editor}`, body: "The file was saved by this app, so it may have been edited, filtered or resized after it was taken." });
  const history = xmp["xmpMM:History"];
  if (history && /saved|converted|derived|edited|cropped/i.test(history)) clues.push({ level: "strong", tag: "edited", title: "Has an edit history", body: "Adobe apps keep a log of saves and edits in the file. See \"xmpMM:History\" under All metadata." });
  const taken = exif.DateTimeOriginal;
  const modified = ifd0.ModifyDate;
  if (taken instanceof Date && modified instanceof Date && Math.abs(+modified - +taken) > 2 * 60 * 1000) {
    clues.push({ level: "hint", tag: "edited", title: "Changed after it was taken", body: `Taken ${taken.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}, last saved ${modified.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.` });
  }
  if (x.thumbMismatch) clues.push({ level: "strong", tag: "edited", title: "Cropped after it was taken", body: "The small preview stored inside the file has a different shape from the photo itself. Some editors update the photo but leave the old preview behind. Compare them under \"Embedded preview\"." });
  if (text(exif.UserComment) === "Screenshot") clues.push({ level: "strong", tag: "screenshot", title: "iPhone screenshot", body: "iOS marks screenshots with this comment." });

  const people = [text(ifd0.Artist), text(ifd0.Copyright), text(iptc.Byline), text(iptc.Credit), text(iptc.CopyrightNotice), text(iptc.Source), xmp["dc:creator"], xmp["dc:rights"], xmp["photoshop:AuthorsPosition"]].filter(Boolean);
  const uniq = [...new Set(people)].filter((p) => !/made with .*ai/i.test(p));
  if (uniq.length) clues.push({ level: "strong", tag: "author", title: "Names an author or owner", body: `${uniq.slice(0, 4).join(" · ")}. Agencies and photographers add this, so it's a good lead for finding the original.` });

  const longSide = Math.max(x.width, x.height);
  if (!x.hasCamera) {
    const app = RESIZE_SIZES[longSide];
    if (app && c.format === "jpeg") clues.push({ level: "hint", tag: "shared", title: `Sized like a photo sent through ${app}`, body: `It's ${longSide} pixels on the long side with no camera details, which is what ${app} produces. Other apps use similar sizes, so this is only a hint.` });
    if (c.format === "jpeg" && !c.tiff && !x.c2pa) clues.push({ level: "info", tag: "shared", title: "No camera details", body: "Social media and messaging apps remove camera details and location when you upload, so this copy has most likely been shared or downloaded, not taken from the camera directly." });
  }
  if (c.format === "jpeg" && c.quality !== undefined && c.quality < 85) clues.push({ level: "hint", tag: "shared", title: `Heavily compressed (quality about ${c.quality})`, body: "Cameras save at quality 90 or above. Lower values usually mean the photo was re-saved or squeezed by an app on the way." });
  if (c.format === "png" && !x.hasCamera && x.height / x.width > 1.9 && x.width >= 640 && x.width <= 1600) clues.push({ level: "hint", tag: "screenshot", title: "Shaped like a phone screenshot", body: `A ${x.width} × ${x.height} PNG with no camera data is typical of a phone screenshot.` });

  // Privacy.
  if (x.gps) clues.push({ level: "strong", tag: "privacy", title: "Shows where it was taken", body: "The exact GPS position is stored in the file. Anyone you send the original file to can see it. Remove it below before sharing." });
  const serial = text(exif.BodySerialNumber) || text(exif.SerialNumber) || text(exif.LensSerialNumber) || text(ifd0.CameraSerialNumber);
  if (serial) clues.push({ level: "info", tag: "privacy", title: "Includes a camera serial number", body: "This can link photos to the same camera, and to its owner if the camera was registered." });
  const owner = text(exif.OwnerName) || text(exif.CameraOwnerName);
  if (owner) clues.push({ level: "info", tag: "privacy", title: `Camera owner: ${owner}`, body: "The camera stores its owner's name in every photo." });

  return clues;
}

// ---------- main ----------

async function previewOf(canvas: HTMLCanvasElement) {
  const max = 1400;
  const s = Math.min(1, max / Math.max(canvas.width, canvas.height));
  const c = document.createElement("canvas");
  c.width = Math.round(canvas.width * s);
  c.height = Math.round(canvas.height * s);
  c.getContext("2d")!.drawImage(canvas, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
  return URL.createObjectURL(blob!);
}

const imageSize = (blob: Blob) =>
  new Promise<{ w: number; h: number } | null>((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

export async function inspect(file: File): Promise<Report> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const container = await readContainer(bytes);
  const { format } = container;
  const iso = format === "heic" || format === "avif" || format === "tiff";
  // exifr reads the whole file for JPEG (IPTC) and ISO formats, and the EXIF block for PNG and WebP.
  const input: Uint8Array | undefined = format === "jpeg" || iso ? bytes : container.tiff;
  let meta: Record<string, Record<string, unknown>> | undefined;
  let gps: Gps | undefined;
  let thumbBytes: Uint8Array | undefined;
  if (input) {
    const opts = {
      tiff: true,
      ifd1: true,
      exif: true,
      gps: true,
      interop: false,
      iptc: format === "jpeg",
      xmp: iso,
      icc: false,
      jfif: false,
      ihdr: false,
      makerNote: false,
      userComment: true,
      mergeOutput: false,
      translateKeys: true,
      translateValues: true,
      reviveValues: true,
    };
    meta = await exifr.parse(input, opts).catch(() => undefined);
    const g = await exifr.gps(input).catch(() => undefined);
    if (g && Number.isFinite(g.latitude) && Number.isFinite(g.longitude) && !(g.latitude === 0 && g.longitude === 0)) {
      const raw = meta?.gps ?? {};
      gps = {
        lat: g.latitude,
        lon: g.longitude,
        altitude: typeof raw.GPSAltitude === "number" ? raw.GPSAltitude : undefined,
        direction: typeof raw.GPSImgDirection === "number" ? raw.GPSImgDirection : undefined,
      };
    }
    thumbBytes = await exifr.thumbnail(input).catch(() => undefined);
  }

  const decoded = await decodeImage(file);
  const ifd0 = (meta?.ifd0 ?? {}) as Record<string, unknown>;
  const exif = (meta?.exif ?? {}) as Record<string, unknown>;
  const iptc = (meta?.iptc ?? {}) as Record<string, unknown>;
  const xmp = parseXmp(container.xmp);
  const orientation = container.tiff ? readIfd0Short(container.tiff, 0x0112) : undefined;

  let thumb: Report["thumb"];
  if (thumbBytes?.length) {
    const blob = new Blob([thumbBytes as BlobPart], { type: "image/jpeg" });
    const size = await imageSize(blob);
    if (size) {
      // The thumbnail is stored unrotated, like the raw pixels.
      const rotated = orientation !== undefined && orientation >= 5;
      const pw = rotated ? decoded.height : decoded.width;
      const ph = rotated ? decoded.width : decoded.height;
      const mismatch = Math.abs(size.w / size.h - pw / ph) > 0.06 && size.w > 32;
      thumb = { url: URL.createObjectURL(blob), mismatch };
    }
  }

  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const make = str(ifd0.Make);
  const model = str(ifd0.Model);
  const camera = model ? (make && !model.toLowerCase().startsWith(make.toLowerCase().split(" ")[0]!) ? `${make} ${model}` : model) : make;
  const lens = str(exif.LensModel);
  const taken = dateText(exif.DateTimeOriginal, exif.OffsetTimeOriginal) ?? dateText(exif.CreateDate) ?? (str(xmp["photoshop:DateCreated"]) || str(xmp["xmp:CreateDate"]));
  const software = str(ifd0.Software) ?? str(xmp["xmp:CreatorTool"]);
  const author = str(ifd0.Artist) ?? str(xmp["dc:creator"]) ?? str(iptc.Byline);

  const groups = groupsFrom(meta);
  if (Object.keys(xmp).length) groups.push({ id: "xmp", label: "XMP", rows: Object.entries(xmp).map(([k, v]) => [k, v.length > 600 ? v.slice(0, 600) + "…" : v]) });
  if (container.texts.length) groups.push({ id: "png", label: "PNG text", rows: container.texts.map((t) => [t.key, t.value.length > 2000 ? t.value.slice(0, 2000) + "…" : t.value]) });

  const hasCamera = Boolean(make || model || exif.ExposureTime || exif.FNumber);
  const c2pa = container.blocks.some((b) => b.kind === "c2pa") || hasC2paBytes(bytes);
  const clues = buildClues({ file, c: container, ifd0, exif, iptc, xmp, gps, width: decoded.width, height: decoded.height, thumbMismatch: Boolean(thumb?.mismatch), hasCamera, c2pa });

  const blocks = container.blocks.length ? container.blocks : iso && meta ? [{ kind: "exif" as const, size: 0, label: "Embedded metadata" }] : [];

  return {
    file,
    bytes,
    format,
    width: decoded.width,
    height: decoded.height,
    canvas: decoded.canvas,
    preview: await previewOf(decoded.canvas),
    container,
    orientation,
    gps,
    camera,
    lens,
    taken,
    software,
    author,
    groups,
    xmp,
    texts: container.texts,
    thumb,
    c2pa,
    clues,
    blocks,
  };
}

export function releaseReport(r: Report) {
  URL.revokeObjectURL(r.preview);
  if (r.thumb) URL.revokeObjectURL(r.thumb.url);
}
