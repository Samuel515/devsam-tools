// Walks JPEG, PNG and WebP files block by block, so metadata can be listed
// and removed without re-encoding the pixels.

export type Format = "jpeg" | "png" | "webp" | "gif" | "heic" | "avif" | "tiff" | "bmp" | "other";

export type BlockKind =
  | "exif"
  | "xmp"
  | "iptc"
  | "icc"
  | "c2pa"
  | "comment"
  | "text"
  | "time"
  | "mpf"
  | "thumbnail"
  | "trailer"
  | "other";

export type Block = { kind: BlockKind; size: number; label: string };

export type PngText = { key: string; value: string };

export type Container = {
  format: Format;
  blocks: Block[];
  /** TIFF bytes of the EXIF block, if any. */
  tiff?: Uint8Array;
  xmp: string[];
  texts: PngText[];
  /** Estimated JPEG quality (1–100). */
  quality?: number;
  progressive?: boolean;
  /** Raw APP13 bytes, for IPTC markers like Facebook's FBMD. */
  app13?: Uint8Array;
};

const ascii = (b: Uint8Array, start: number, len: number) => {
  let s = "";
  for (let i = start; i < start + len && i < b.length; i++) s += String.fromCharCode(b[i]!);
  return s;
};

const startsWith = (b: Uint8Array, at: number, text: string) => ascii(b, at, text.length) === text;

export function sniff(b: Uint8Array): Format {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (startsWith(b, 0, "\x89PNG\r\n\x1a\n")) return "png";
  if (startsWith(b, 0, "RIFF") && startsWith(b, 8, "WEBP")) return "webp";
  if (startsWith(b, 0, "GIF8")) return "gif";
  if (startsWith(b, 0, "II*\0") || startsWith(b, 0, "MM\0*")) return "tiff";
  if (startsWith(b, 0, "BM")) return "bmp";
  if (startsWith(b, 4, "ftyp")) {
    const brands = ascii(b, 8, 24);
    if (/avi[fs]/.test(brands)) return "avif";
    if (/hei[cfsx]|mif1|msf1|hevc/.test(brands)) return "heic";
  }
  return "other";
}

/** Whether lossless stripping is supported for this format. */
export const losslessFormats: Format[] = ["jpeg", "png", "webp"];

// ---------- byte helpers ----------

const u16be = (b: Uint8Array, i: number) => (b[i]! << 8) | b[i + 1]!;
const u32be = (b: Uint8Array, i: number) => ((b[i]! << 24) | (b[i + 1]! << 16) | (b[i + 2]! << 8) | b[i + 3]!) >>> 0;
const u32le = (b: Uint8Array, i: number) => (b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)) >>> 0;

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const latin1 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]!);
  return s;
};
const utf8 = (b: Uint8Array) => new TextDecoder().decode(b);

async function inflate(b: Uint8Array) {
  const stream = new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// ---------- TIFF (EXIF) ----------

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

function tiffReader(t: Uint8Array) {
  const le = t[0] === 0x49;
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const u16 = (i: number) => v.getUint16(i, le);
  const u32 = (i: number) => v.getUint32(i, le);
  return { le, v, u16, u32 };
}

/** Value of a SHORT tag in IFD0, e.g. 0x0112 for orientation. */
export function readIfd0Short(t: Uint8Array, tag: number): number | undefined {
  try {
    const { u16, u32 } = tiffReader(t);
    const ifd = u32(4);
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (u16(e) === tag) return u16(e + 8);
    }
  } catch {}
  return undefined;
}

/** Removes the GPS IFD from a TIFF block in place. Returns true if one was found. */
export function removeGps(t: Uint8Array): boolean {
  try {
    const { v, le, u16, u32 } = tiffReader(t);
    const ifd = u32(4);
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (u16(e) !== 0x8825) continue;
      const gps = u32(e + 8);
      if (gps > 0 && gps + 2 <= t.length) {
        const m = u16(gps);
        for (let j = 0; j < m; j++) {
          const g = gps + 2 + j * 12;
          if (g + 12 > t.length) break;
          const size = (TYPE_SIZE[u16(g + 2)] ?? 1) * u32(g + 4);
          if (size > 4) {
            const at = u32(g + 8);
            if (at + size <= t.length) t.fill(0, at, at + size);
          }
        }
        t.fill(0, gps, Math.min(t.length, gps + 2 + m * 12 + 4));
      }
      // Drop the pointer entry, shifting the rest (and the next-IFD offset) back.
      const end = ifd + 2 + n * 12 + 4;
      t.copyWithin(e, e + 12, end);
      t.fill(0, end - 12, end);
      v.setUint16(ifd, n - 1, le);
      return true;
    }
  } catch {}
  return false;
}

/** A TIFF block holding only an orientation tag, so stripped photos stay upright. */
function orientationTiff(o: number) {
  return new Uint8Array([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0]);
}

// ---------- JPEG ----------

const ZIGZAG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const STD_LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];

/** IJG-style quality estimate from the first luminance table (zigzag order). */
function estimateQuality(q: number[]) {
  const scales = q.map((v, k) => (v * 100) / STD_LUMA[ZIGZAG[k]!]!).sort((a, b) => a - b);
  const s = scales[32]!;
  const quality = s <= 100 ? (200 - s) / 2 : 5000 / s;
  return Math.max(1, Math.min(100, Math.round(quality)));
}

type JpegSeg = { marker: number; start: number; end: number };

/** Segments up to the end of the image, plus where the image data ends. */
function jpegSegments(b: Uint8Array) {
  const segs: JpegSeg[] = [];
  let i = 2;
  let eoi = b.length;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) break;
    const marker = b[i + 1]!;
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0xd9) {
      eoi = i + 2;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const len = u16be(b, i + 2);
    const end = i + 2 + len;
    segs.push({ marker, start: i, end });
    if (marker !== 0xda) {
      i = end;
      continue;
    }
    // Entropy-coded data runs until the next real marker.
    let j = end;
    while (j + 1 < b.length) {
      if (b[j] === 0xff) {
        const n = b[j + 1]!;
        if (n === 0x00 || (n >= 0xd0 && n <= 0xd7) || n === 0xff) {
          j += n === 0xff ? 1 : 2;
          continue;
        }
        break;
      }
      j++;
    }
    segs.push({ marker: -1, start: end, end: j });
    i = j;
  }
  return { segs, eoi };
}

function classifyJpeg(b: Uint8Array, s: JpegSeg): { kind: BlockKind | "keep"; label?: string } {
  const p = s.start + 4;
  switch (s.marker) {
    case 0xe0:
      return startsWith(b, p, "JFXX") ? { kind: "thumbnail", label: "JFIF thumbnail" } : { kind: "keep" };
    case 0xe1:
      if (startsWith(b, p, "Exif\0")) return { kind: "exif", label: "EXIF" };
      if (startsWith(b, p, "http://ns.adobe.com/xap/1.0/\0")) return { kind: "xmp", label: "XMP" };
      if (startsWith(b, p, "http://ns.adobe.com/xmp/extension/\0")) return { kind: "xmp", label: "Extended XMP" };
      return { kind: "other", label: "APP1 data" };
    case 0xe2:
      if (startsWith(b, p, "ICC_PROFILE\0")) return { kind: "keep" };
      if (startsWith(b, p, "MPF\0")) return { kind: "mpf", label: "Multi-picture index" };
      return { kind: "other", label: "APP2 data" };
    case 0xeb:
      return { kind: "c2pa", label: "Content Credentials (C2PA)" };
    case 0xed:
      return { kind: "iptc", label: "IPTC / Photoshop" };
    case 0xee:
      // Adobe colour transform: needed to decode CMYK and some RGB files.
      return { kind: "keep" };
    case 0xfe:
      return { kind: "comment", label: "Comment" };
  }
  if (s.marker >= 0xe3 && s.marker <= 0xef) return { kind: "other", label: `APP${s.marker - 0xe0} data` };
  return { kind: "keep" };
}

function readJpeg(b: Uint8Array): Container {
  const c: Container = { format: "jpeg", blocks: [], xmp: [], texts: [] };
  const { segs, eoi } = jpegSegments(b);
  for (const s of segs) {
    if (s.marker === 0xdb && c.quality === undefined) {
      // First table: precision/id byte, then 64 values.
      const pq = b[s.start + 4]! >> 4;
      const q: number[] = [];
      for (let k = 0; k < 64; k++) q.push(pq ? u16be(b, s.start + 5 + k * 2) : b[s.start + 5 + k]!);
      c.quality = estimateQuality(q);
    }
    if (s.marker === 0xc2 || s.marker === 0xc6 || s.marker === 0xca || s.marker === 0xce) c.progressive = true;
    if (s.marker < 0) continue;
    const { kind, label } = classifyJpeg(b, s);
    if (kind === "keep") continue;
    const prev = c.blocks.at(-1);
    // Large blocks (C2PA, extended XMP) span several segments.
    if (prev && prev.kind === kind && prev.label === label) prev.size += s.end - s.start;
    else c.blocks.push({ kind, size: s.end - s.start, label: label! });
    if (kind === "exif" && !c.tiff) c.tiff = b.slice(s.start + 10, s.end);
    if (kind === "xmp" && label === "XMP") c.xmp.push(utf8(b.subarray(s.start + 4 + 29, s.end)));
    if (kind === "iptc") c.app13 = b.subarray(s.start + 4, s.end);
  }
  if (eoi < b.length && b.length - eoi > 16) c.blocks.push({ kind: "trailer", size: b.length - eoi, label: "Data after the image" });
  return c;
}

function stripJpeg(b: Uint8Array, mode: StripMode, orientation?: number) {
  const { segs } = jpegSegments(b);
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let injected = mode === "location" || !orientation || orientation === 1;
  const inject = () => {
    if (injected) return;
    injected = true;
    const tiff = orientationTiff(orientation!);
    const len = 2 + 6 + tiff.length;
    out.push(new Uint8Array([0xff, 0xe1, len >> 8, len & 0xff, 0x45, 0x78, 0x69, 0x66, 0, 0]), tiff);
  };
  for (const s of segs) {
    const seg = b.subarray(s.start, s.end);
    if (s.marker < 0) {
      out.push(seg);
      continue;
    }
    const { kind } = classifyJpeg(b, s);
    if (s.marker !== 0xe0) inject();
    if (kind === "keep") {
      out.push(seg);
    } else if (mode === "location") {
      if (kind === "exif") {
        const copy = seg.slice();
        removeGps(copy.subarray(10));
        out.push(copy);
      } else if (kind === "comment" || kind === "thumbnail" || kind === "other") {
        out.push(seg);
      }
    }
  }
  inject();
  out.push(new Uint8Array([0xff, 0xd9]));
  return concat(out);
}

// ---------- PNG ----------

type PngChunk = { type: string; start: number; end: number; data: Uint8Array };

function pngChunks(b: Uint8Array) {
  const chunks: PngChunk[] = [];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = u32be(b, i);
    const type = ascii(b, i + 4, 4);
    const end = i + 12 + len;
    if (end > b.length) break;
    chunks.push({ type, start: i, end, data: b.subarray(i + 8, i + 8 + len) });
    i = end;
    if (type === "IEND") break;
  }
  return chunks;
}

const PNG_KEEP = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP", "sBIT", "sRGB", "bKGD", "hIST", "pHYs", "sPLT", "acTL", "fcTL", "fdAT", "cICP", "mDCV", "cLLI"]);

function pngKind(type: string): { kind: BlockKind | "keep"; label: string } {
  if (PNG_KEEP.has(type)) return { kind: "keep", label: type };
  if (type === "eXIf") return { kind: "exif", label: "EXIF" };
  if (type === "tEXt" || type === "zTXt" || type === "iTXt") return { kind: "text", label: `Text (${type})` };
  if (type === "tIME") return { kind: "time", label: "Last modified time" };
  if (type === "caBX") return { kind: "c2pa", label: "Content Credentials (C2PA)" };
  // Unknown critical chunks (uppercase first letter) must stay.
  if (type[0]! >= "A" && type[0]! <= "Z") return { kind: "keep", label: type };
  return { kind: "other", label: `${type} chunk` };
}

async function pngText(c: PngChunk): Promise<PngText | null> {
  const d = c.data;
  const nul = d.indexOf(0);
  if (nul < 0) return null;
  const key = latin1(d.subarray(0, nul));
  try {
    if (c.type === "tEXt") return { key, value: latin1(d.subarray(nul + 1)) };
    if (c.type === "zTXt") return { key, value: latin1(await inflate(d.subarray(nul + 2))) };
    const compressed = d[nul + 1] === 1;
    let p = nul + 3;
    p = d.indexOf(0, p) + 1; // language
    p = d.indexOf(0, p) + 1; // translated keyword
    const body = d.subarray(p);
    return { key, value: utf8(compressed ? await inflate(body) : body) };
  } catch {
    return { key, value: "(unreadable)" };
  }
}

async function readPng(b: Uint8Array): Promise<Container> {
  const c: Container = { format: "png", blocks: [], xmp: [], texts: [] };
  for (const ch of pngChunks(b)) {
    const { kind, label } = pngKind(ch.type);
    if (kind === "keep") continue;
    c.blocks.push({ kind, size: ch.end - ch.start, label });
    if (kind === "exif" && !c.tiff) c.tiff = ch.data.slice();
    if (kind === "text") {
      const t = await pngText(ch);
      if (!t) continue;
      if (t.key === "XML:com.adobe.xmp") {
        c.xmp.push(t.value);
        c.blocks[c.blocks.length - 1]!.kind = "xmp";
        c.blocks[c.blocks.length - 1]!.label = "XMP";
      } else c.texts.push(t);
    }
  }
  const last = pngChunks(b).at(-1);
  if (last && b.length - last.end > 16) c.blocks.push({ kind: "trailer", size: b.length - last.end, label: "Data after the image" });
  return c;
}

function pngChunk(type: string, data: Uint8Array) {
  const head = new Uint8Array(8);
  new DataView(head.buffer).setUint32(0, data.length);
  for (let i = 0; i < 4; i++) head[4 + i] = type.charCodeAt(i);
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32(concat([head.subarray(4), data])));
  return concat([head, data, crc]);
}

function isXmpText(ch: PngChunk) {
  return ch.type === "iTXt" && startsWith(ch.data, 0, "XML:com.adobe.xmp\0");
}

function stripPng(b: Uint8Array, mode: StripMode, orientation?: number) {
  const out: Uint8Array[] = [b.subarray(0, 8)];
  let injected = mode === "location" || !orientation || orientation === 1;
  for (const ch of pngChunks(b)) {
    const { kind } = pngKind(ch.type);
    if (!injected && ch.type === "IDAT") {
      out.push(pngChunk("eXIf", orientationTiff(orientation!)));
      injected = true;
    }
    if (kind === "keep") out.push(b.subarray(ch.start, ch.end));
    else if (mode === "location") {
      if (kind === "exif") {
        const t = ch.data.slice();
        removeGps(t);
        out.push(pngChunk("eXIf", t));
      } else if (kind === "c2pa" || isXmpText(ch)) {
        continue;
      } else out.push(b.subarray(ch.start, ch.end));
    }
  }
  return concat(out);
}

// ---------- WebP ----------

type RiffChunk = { id: string; start: number; end: number; data: Uint8Array };

function webpChunks(b: Uint8Array) {
  const chunks: RiffChunk[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const id = ascii(b, i, 4);
    const size = u32le(b, i + 4);
    const end = Math.min(b.length, i + 8 + size + (size & 1));
    chunks.push({ id, start: i, end, data: b.subarray(i + 8, i + 8 + size) });
    i = end;
  }
  return chunks;
}

const WEBP_KEEP = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

function webpKind(id: string): { kind: BlockKind | "keep"; label: string } {
  if (WEBP_KEEP.has(id)) return { kind: "keep", label: id };
  if (id === "EXIF") return { kind: "exif", label: "EXIF" };
  if (id === "XMP ") return { kind: "xmp", label: "XMP" };
  if (id === "C2PA") return { kind: "c2pa", label: "Content Credentials (C2PA)" };
  return { kind: "other", label: `${id.trim()} chunk` };
}

const exifPayload = (d: Uint8Array) => (startsWith(d, 0, "Exif\0\0") ? d.subarray(6) : d);

function readWebp(b: Uint8Array): Container {
  const c: Container = { format: "webp", blocks: [], xmp: [], texts: [] };
  for (const ch of webpChunks(b)) {
    const { kind, label } = webpKind(ch.id);
    if (kind === "keep") continue;
    c.blocks.push({ kind, size: ch.end - ch.start, label });
    if (kind === "exif" && !c.tiff) c.tiff = exifPayload(ch.data).slice();
    if (kind === "xmp") c.xmp.push(utf8(ch.data));
  }
  return c;
}

function riffChunk(id: string, data: Uint8Array) {
  const head = new Uint8Array(8);
  for (let i = 0; i < 4; i++) head[i] = id.charCodeAt(i);
  new DataView(head.buffer).setUint32(4, data.length, true);
  return concat(data.length & 1 ? [head, data, new Uint8Array(1)] : [head, data]);
}

function stripWebp(b: Uint8Array, mode: StripMode, orientation?: number) {
  const parts: Uint8Array[] = [];
  let hasExif = false;
  let vp8x: Uint8Array | null = null;
  for (const ch of webpChunks(b)) {
    const { kind } = webpKind(ch.id);
    if (kind === "keep") {
      const raw = b.slice(ch.start, ch.end);
      if (ch.id === "VP8X") vp8x = raw;
      parts.push(raw);
    } else if (mode === "location" && kind === "exif") {
      const t = exifPayload(ch.data).slice();
      removeGps(t);
      parts.push(riffChunk("EXIF", t));
      hasExif = true;
    } else if (mode === "location" && kind === "other") {
      parts.push(b.subarray(ch.start, ch.end));
    }
  }
  if (vp8x && mode === "all" && orientation && orientation !== 1) {
    parts.push(riffChunk("EXIF", orientationTiff(orientation)));
    hasExif = true;
  }
  if (vp8x) {
    // Flags byte: 0x08 EXIF, 0x04 XMP. XMP is always dropped.
    vp8x[8] = (vp8x[8]! & ~0x0c) | (hasExif ? 0x08 : 0);
  }
  const body = concat(parts);
  const head = new Uint8Array(12);
  head.set([0x52, 0x49, 0x46, 0x46]);
  new DataView(head.buffer).setUint32(4, body.length + 4, true);
  head.set([0x57, 0x45, 0x42, 0x50], 8);
  return concat([head, body]);
}

// ---------- public ----------

export type StripMode = "all" | "location";

export async function readContainer(b: Uint8Array): Promise<Container> {
  const format = sniff(b);
  if (format === "jpeg") return readJpeg(b);
  if (format === "png") return readPng(b);
  if (format === "webp") return readWebp(b);
  return { format, blocks: [], xmp: [], texts: [] };
}

/** Lossless copy without metadata. Colour profiles are kept. */
export function stripLossless(b: Uint8Array, format: Format, mode: StripMode, orientation?: number): Uint8Array {
  if (format === "jpeg") return stripJpeg(b, mode, orientation);
  if (format === "png") return stripPng(b, mode, orientation);
  if (format === "webp") return stripWebp(b, mode, orientation);
  throw new Error(`Can't strip ${format} losslessly.`);
}

/** Searches bytes for an ASCII string. */
export function includesAscii(b: Uint8Array, s: string) {
  const c0 = s.charCodeAt(0);
  outer: for (let i = b.indexOf(c0); i >= 0 && i <= b.length - s.length; i = b.indexOf(c0, i + 1)) {
    for (let k = 1; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) continue outer;
    return true;
  }
  return false;
}

/** Cheap check for an embedded C2PA manifest (JUMBF box labelled "c2pa"). */
export const hasC2paBytes = (b: Uint8Array) => includesAscii(b, "jumb") && includesAscii(b, "c2pa");
