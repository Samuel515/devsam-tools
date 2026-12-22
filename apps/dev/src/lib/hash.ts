import { createCRC32, createMD5, createSHA1, createSHA256, createSHA384, createSHA512 } from "hash-wasm";

export const ALGORITHMS = [
  { id: "md5", name: "MD5", length: 32 },
  { id: "sha1", name: "SHA-1", length: 40 },
  { id: "sha256", name: "SHA-256", length: 64 },
  { id: "sha384", name: "SHA-384", length: 96 },
  { id: "sha512", name: "SHA-512", length: 128 },
  { id: "crc32", name: "CRC32", length: 8 },
] as const;
export type Algorithm = (typeof ALGORITHMS)[number]["id"];
export type Hashes = Record<Algorithm, string>;

/** Works out every hash in one pass, so even a very large file is only read once and never held in memory. */
export async function hashAll(chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>, onRead?: (bytes: number) => void): Promise<Hashes> {
  const all = await Promise.all([createMD5(), createSHA1(), createSHA256(), createSHA384(), createSHA512(), createCRC32()]);
  let read = 0;
  for await (const c of chunks) {
    for (const h of all) h.update(c);
    read += c.length;
    onRead?.(read);
  }
  return Object.fromEntries(ALGORITHMS.map((a, i) => [a.id, all[i]!.digest("hex")])) as Hashes;
}

/** Finds the hash in what was pasted: on its own, or as "hash  file.zip", "SHA256 (file.zip) = hash" or "sha256:hash". */
export function findHash(text: string): string {
  const found = text.toLowerCase().match(/[0-9a-f]+/g)?.filter((x) => ALGORITHMS.some((a) => a.length === x.length)) ?? [];
  if (found.length) return found.sort((a, b) => b.length - a.length)[0]!;
  // Windows' certutil used to print a space between every two digits.
  const joined = text.replace(/\s/g, "").toLowerCase();
  return /^[0-9a-f]+$/.test(joined) && ALGORITHMS.some((a) => a.length === joined.length) ? joined : "";
}

export type Check = { state: "match" | "different"; name: string } | { state: "unknown" } | null;
export function compare(text: string, hashes: Hashes): Check {
  if (!text.trim()) return null;
  const want = findHash(text);
  const a = ALGORITHMS.find((x) => x.length === want.length);
  if (!want || !a) return { state: "unknown" };
  return { state: hashes[a.id] === want ? "match" : "different", name: a.name };
}
