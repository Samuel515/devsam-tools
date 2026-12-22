// UUIDs as described in RFC 9562.
export type Version = "4" | "7";
export type Style = { upper: boolean; hyphens: boolean; wrap: "none" | "quotes" | "braces" };

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const hyphenate = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

function random(count: number): Uint8Array {
  const out = new Uint8Array(count);
  // The browser gives at most this much at once.
  for (let i = 0; i < count; i += 65_536) crypto.getRandomValues(out.subarray(i, i + 65_536));
  return out;
}

/** Version 7 IDs from one call sort in the order they were made, even within the same millisecond. */
export function make(version: Version, count: number, now = Date.now()): string[] {
  const bytes = random(count * 16);
  // A counter fills the 12 bits after the time. It starts low, so there's room to count up.
  let time = now, counter = ((bytes[6] ?? 0) & 7) * 256 + (bytes[7] ?? 0);
  return Array.from({ length: count }, (_, i) => {
    const b = bytes.subarray(i * 16, i * 16 + 16);
    if (version === "7") {
      if (i && ++counter > 4095) {
        counter = 0;
        time++;
      }
      for (let k = 0; k < 6; k++) b[k] = Math.floor(time / 2 ** (8 * (5 - k))) % 256;
      b[6] = counter >> 8;
      b[7] = counter & 255;
    }
    b[6] = (b[6]! & 15) | (Number(version) << 4);
    b[8] = (b[8]! & 63) | 128;
    return hyphenate(hex(b));
  });
}

export function style(id: string, s: Style): string {
  let t = s.hyphens ? id : id.replaceAll("-", "");
  if (s.upper) t = t.toUpperCase();
  return s.wrap === "quotes" ? `"${t}"` : s.wrap === "braces" ? `{${t}}` : t;
}

export type Facts = { id: string; title: string; note: string; time?: Date };
const ABOUT: Record<number, string> = {
  1: "Made from the time and the computer's network address.",
  2: "A rare version for DCE security.",
  3: "Made from a name with MD5. The same name always gives the same ID.",
  4: "Random. It holds no information.",
  5: "Made from a name with SHA-1. The same name always gives the same ID.",
  6: "Like version 1, but it sorts by time.",
  7: "Starts with the time, so it sorts by when it was made. The rest is random.",
  8: "A custom layout. Only the system that made it knows what it means.",
};

export function inspect(text: string): Facts | null {
  const h = text.trim().replace(/^urn:uuid:/i, "").replace(/^["'{(]+|["'}),;]+$/g, "").toLowerCase();
  if (!/^([0-9a-f]{32}|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.test(h)) return null;
  const x = h.replaceAll("-", ""), id = hyphenate(x);
  if (/^0+$/.test(x)) return { id, title: "Nil UUID", note: "All zeros. It usually means that no ID has been set." };
  if (/^f+$/.test(x)) return { id, title: "Max UUID", note: "Every digit is f. It's used to mark the end of a range." };
  if (!/[89ab]/.test(x[16]!)) return { id, title: "Not a standard UUID", note: "It has the right length, but the digit that marks a standard UUID is different. It may be an older Microsoft GUID, or just 32 random digits." };
  const v = parseInt(x[12]!, 16);
  if (!ABOUT[v]) return { id, title: `Unknown version ${x[12]}`, note: "It has the right length, but no standard describes this version." };
  let time: Date | undefined;
  if (v === 7) time = new Date(parseInt(x.slice(0, 12), 16));
  // These count steps of 100 nanoseconds from 15 October 1582.
  const old = v === 1 ? x.slice(13, 16) + x.slice(8, 12) + x.slice(0, 8) : v === 6 ? x.slice(0, 12) + x.slice(13, 16) : "";
  if (old) time = new Date(Number(BigInt(`0x${old}`) / 10_000n - 12_219_292_800_000n));
  return { id, title: `Version ${v}`, note: ABOUT[v], time: time && !Number.isNaN(+time) ? time : undefined };
}
