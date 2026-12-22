/** Reads a text file in the encodings people really have. Gives null for files that aren't text. */
export function decode(bytes: Uint8Array): string | null {
  // Excel and Windows PowerShell often save UTF-16, which starts with one of these marks.
  const wide = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : "";
  if (wide) return new TextDecoder(wide).decode(bytes);
  if (bytes.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older Windows programs.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
