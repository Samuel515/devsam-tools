// Barcodes for product labels: EAN-13, EAN-8, UPC-A and Code 128.
export type Symbology = "ean13" | "ean8" | "upca" | "code128";

export const symbologies: { id: Symbology; name: string; digits?: number }[] = [
  { id: "ean13", name: "EAN-13", digits: 13 },
  { id: "upca", name: "UPC-A", digits: 12 },
  { id: "ean8", name: "EAN-8", digits: 8 },
  { id: "code128", name: "Code 128" },
];

/** `bits` has one character per module: 1 is a bar. Margins are in modules. */
export type Barcode = { type: Symbology; value: string; bits: string; left: number; right: number; guards: [number, number][] };

/** The last digit of a retail number, worked out from the others. */
export function checkDigit(digits: string): string {
  let sum = 0;
  // From the right, digits count three times and once in turn.
  [...digits].reverse().forEach((d, i) => (sum += Number(d) * (i % 2 ? 1 : 3)));
  return String((10 - (sum % 10)) % 10);
}

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map((p) => p.replace(/./g, (b) => (b === "1" ? "0" : "1")));
const G = R.map((p) => [...p].reverse().join(""));
const FIRST = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

function retail(left: string, right: string, mix: string) {
  return `101${[...left].map((d, i) => (mix[i] === "G" ? G : L)[Number(d)]).join("")}01010${[...right].map((d) => R[Number(d)]).join("")}101`;
}

// Widths of the bars and gaps for each Code 128 value. 103 to 105 are the start codes, 106 is the stop.
const C128 =
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");

/** Code 128 values for plain text. Runs of digits are packed two to a symbol, which makes the code shorter. */
export function code128(text: string): number[] {
  const out: number[] = [];
  let set: "B" | "C" | "" = "";
  let i = 0;
  while (i < text.length) {
    const run = text.slice(i).match(/^\d+/)?.[0].length ?? 0;
    const whole = run === text.length - i && i === 0;
    // Switching costs a symbol each way, so short runs stay as they are.
    const worth = run >= 6 || (run >= 4 && (i === 0 || i + run === text.length)) || (whole && run === 2);
    if (set === "C" ? run >= 2 : worth && (run % 2 === 0 || set === "")) {
      if (set !== "C") out.push(set ? 99 : 105);
      set = "C";
      out.push(Number(text.slice(i, i + 2)));
      i += 2;
      continue;
    }
    if (set !== "B") out.push(set ? 100 : 104);
    set = "B";
    out.push(text.charCodeAt(i) - 32);
    i++;
  }
  const check = out.reduce((n, v, k) => n + v * Math.max(1, k), 0) % 103;
  return [...out, check, 106];
}

/** Makes the barcode, adding a missing check digit. Throws an explanation when the value won't work. */
export function encode(type: Symbology, raw: string): Barcode {
  if (type === "code128") {
    const value = raw.trim();
    if (!value) throw new Error("Type something to encode.");
    if (!/^[\x20-\x7e]+$/.test(value)) throw new Error("Code 128 takes plain letters, digits and symbols, without accents.");
    if (value.length > 48) throw new Error("Keep it to 48 characters or fewer, or the barcode gets too wide to scan.");
    const bits = code128(value).map((v) => [...C128[v]!].map((n, i) => (i % 2 ? "0" : "1").repeat(Number(n))).join("")).join("");
    return { type, value, bits, left: 10, right: 10, guards: [] };
  }
  const info = symbologies.find((s) => s.id === type)!;
  const n = info.digits!;
  let value = raw.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(value)) throw new Error(`${info.name} uses digits only.`);
  if (value.length !== n && value.length !== n - 1) throw new Error(`${info.name} needs ${n} digits, or ${n - 1} and the last one is worked out. This has ${value.length}.`);
  const want = checkDigit(value.slice(0, n - 1));
  if (value.length === n && value[n - 1] !== want) throw new Error(`The last digit should be ${want}, not ${value[n - 1]}. Check the number for a typing mistake.`);
  value = value.slice(0, n - 1) + want;
  if (type === "ean8") return { type, value, bits: retail(value.slice(0, 4), value.slice(4), "LLLL"), left: 7, right: 7, guards: [[0, 3], [31, 36], [64, 67]] };
  if (type === "upca") return { type, value, bits: retail(value.slice(0, 6), value.slice(6), "LLLLLL"), left: 9, right: 9, guards: [[0, 10], [45, 50], [85, 95]] };
  return { type, value, bits: retail(value.slice(1, 7), value.slice(7), FIRST[Number(value[0])]!), left: 11, right: 7, guards: [[0, 3], [45, 50], [92, 95]] };
}

export type Look = { /** Size in percent of the standard 0.33 mm module. */ scale: number; text: boolean; height: number };
export const startLook: Look = { scale: 100, text: true, height: 100 };
export const MODULE = 0.33;
/** Standard bar height, in modules: 22.85 mm for the larger retail codes, 18.23 mm for EAN-8. */
const TALL: Record<Symbology, number> = { ean13: 69.24, upca: 69.24, ean8: 55.24, code128: 46 };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function barcodeSize(b: Barcode, look: Look) {
  const m = (MODULE * look.scale) / 100;
  const w = b.left + b.bits.length + b.right;
  const bar = (TALL[b.type] * look.height) / 100;
  const h = bar + (look.text ? 11 : 2) + 1;
  return { w, h, bar, widthMm: w * m, heightMm: h * m };
}

/** Black bars on white, sized in millimetres so it prints at the right size. */
export function barcodeSvg(b: Barcode, look: Look): string {
  const { w, h, bar, widthMm, heightMm } = barcodeSize(b, look);
  const tall = (i: number) => look.text && b.guards.some(([from, to]) => i >= from && i < to);
  let path = "";
  for (let i = 0; i < b.bits.length; ) {
    if (b.bits[i] === "0") { i++; continue; }
    let n = 1;
    while (b.bits[i + n] === "1" && tall(i + n) === tall(i)) n++;
    path += `M${b.left + i} 1h${n}v${+(bar + (tall(i) ? 5 : 0)).toFixed(2)}h-${n}z`;
    i += n;
  }
  const y = 1 + bar + 9;
  const t = (s: string, x: number, width: number, size = 10) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle"${s.length > 1 ? ` textLength="${width}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(s)}</text>`;
  let text = "";
  if (look.text) {
    const v = b.value, x = b.left;
    if (b.type === "ean13") text = t(v[0]!, x - 6, 6) + t(v.slice(1, 7), x + 24, 38) + t(v.slice(7), x + 71, 38);
    else if (b.type === "ean8") text = t(v.slice(0, 4), x + 17, 25) + t(v.slice(4), x + 50, 25);
    else if (b.type === "upca") text = t(v[0]!, x - 5, 6, 8) + t(v.slice(1, 6), x + 27.5, 31) + t(v.slice(6, 11), x + 67.5, 31) + t(v[11]!, x + 100, 6, 8);
    else text = `<text x="${w / 2}" y="${y}" font-size="${Math.min(9, (w / v.length) * 1.5)}" text-anchor="middle" xml:space="preserve">${esc(v)}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm.toFixed(2)}mm" height="${heightMm.toFixed(2)}mm" viewBox="0 0 ${w} ${+h.toFixed(2)}"><rect width="${w}" height="${+h.toFixed(2)}" fill="#fff"/><path d="${path}" fill="#000" shape-rendering="crispEdges"/><g font-family="Arial, Helvetica, sans-serif" fill="#000">${text}</g></svg>`;
}
