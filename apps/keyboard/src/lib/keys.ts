// The keys of a full-size keyboard, by physical position (KeyboardEvent.code), so any language layout works.
export type Key = { code: string; label: string; /** Width in key units. */ w?: number; /** Rows it covers. */ h?: number; /** Empty space before it. */ gap?: number };

const k = (code: string, label = code, w?: number, gap?: number): Key => ({ code, label, w, gap });
const letters = (s: string) => [...s].map((c) => k(`Key${c}`, c));
const digits = [..."1234567890"].map((c) => k(`Digit${c}`, c));

export const main: Key[][] = [
  [k("Escape", "Esc"), k("F1", "F1", 1, 1), k("F2"), k("F3"), k("F4"), k("F5", "F5", 1, 0.5), k("F6"), k("F7"), k("F8"), k("F9", "F9", 1, 0.5), k("F10"), k("F11"), k("F12")],
  [k("Backquote", "`"), ...digits, k("Minus", "-"), k("Equal", "="), k("Backspace", "Backspace", 2)],
  [k("Tab", "Tab", 1.5), ...letters("QWERTYUIOP"), k("BracketLeft", "["), k("BracketRight", "]"), k("Backslash", "\\", 1.5)],
  [k("CapsLock", "Caps", 1.75), ...letters("ASDFGHJKL"), k("Semicolon", ";"), k("Quote", "'"), k("Enter", "Enter", 2.25)],
  [k("ShiftLeft", "Shift", 2.25), ...letters("ZXCVBNM"), k("Comma", ","), k("Period", "."), k("Slash", "/"), k("ShiftRight", "Shift", 2.75)],
  [k("ControlLeft", "Ctrl", 1.25), k("MetaLeft", "Win", 1.25), k("AltLeft", "Alt", 1.25), k("Space", "Space", 6.25), k("AltRight", "Alt", 1.25), k("MetaRight", "Win", 1.25), k("ContextMenu", "Menu", 1.25), k("ControlRight", "Ctrl", 1.25)],
];
export const middle: Key[][] = [
  [k("PrintScreen", "PrtSc"), k("ScrollLock", "ScrLk"), k("Pause", "Pause")],
  [k("Insert", "Ins"), k("Home"), k("PageUp", "PgUp")],
  [k("Delete", "Del"), k("End"), k("PageDown", "PgDn")],
  [],
  [k("ArrowUp", "↑", 1, 1)],
  [k("ArrowLeft", "←"), k("ArrowDown", "↓"), k("ArrowRight", "→")],
];
export const numbers: Key[][] = [
  [],
  [k("NumLock", "Num"), k("NumpadDivide", "/"), k("NumpadMultiply", "*"), k("NumpadSubtract", "-")],
  [k("Numpad7", "7"), k("Numpad8", "8"), k("Numpad9", "9"), { code: "NumpadAdd", label: "+", h: 2 }],
  [k("Numpad4", "4"), k("Numpad5", "5"), k("Numpad6", "6")],
  [k("Numpad1", "1"), k("Numpad2", "2"), k("Numpad3", "3"), { code: "NumpadEnter", label: "Enter", h: 2 }],
  [k("Numpad0", "0", 2), k("NumpadDecimal", ".")],
];

export type Size = "full" | "compact" | "laptop";
/** Keys a laptop usually lacks. */
const RARE = ["ScrollLock", "Pause", "MetaRight", "ContextMenu"];
export const blocks: Record<Size, Key[][][]> = { full: [main, middle, numbers], compact: [main, middle], laptop: [main, middle] };
export const expected = (size: Size): string[] => blocks[size].flat(2).map((x) => x.code).filter((c) => size !== "laptop" || !RARE.includes(c));
export const isExpected = (size: Size, code: string) => size !== "laptop" || !RARE.includes(code);

const names = new Map([main, middle, numbers].flat(2).map((x) => [x.code, x.code.startsWith("Numpad") && x.label.length < 6 ? `Number pad ${x.label}` : x.label]));
for (const [code, name] of [["ShiftLeft", "Left Shift"], ["ShiftRight", "Right Shift"], ["ControlLeft", "Left Ctrl"], ["ControlRight", "Right Ctrl"], ["AltLeft", "Left Alt"], ["AltRight", "Right Alt"], ["MetaLeft", "Left Windows or Command"], ["MetaRight", "Right Windows or Command"], ["IntlBackslash", "Key beside left Shift"], ["CapsLock", "Caps Lock"], ["PrintScreen", "Print Screen"], ["PageUp", "Page Up"], ["PageDown", "Page Down"], ["ArrowUp", "Up arrow"], ["ArrowDown", "Down arrow"], ["ArrowLeft", "Left arrow"], ["ArrowRight", "Right arrow"], ["ContextMenu", "Menu"], ["Delete", "Delete"], ["Insert", "Insert"], ["Escape", "Escape"], ["NumLock", "Num Lock"], ["ScrollLock", "Scroll Lock"]] as const) names.set(code, name);
/** What to call a key in words. */
export const nameOf = (code: string) => names.get(code) ?? code.replace(/([a-z])([A-Z0-9])/g, "$1 $2");

export type Test = { seen: string[]; held: string[]; most: number; last: { code: string; key: string } | null; presses: Record<string, number> };
export const fresh = (): Test => ({ seen: [], held: [], most: 0, last: null, presses: {} });

export function down(t: Test, code: string, key: string, repeat = false): Test {
  if (!code || repeat || t.held.includes(code)) return t;
  const held = [...t.held, code];
  return { seen: t.seen.includes(code) ? t.seen : [...t.seen, code], held, most: Math.max(t.most, held.length), last: { code, key }, presses: { ...t.presses, [code]: (t.presses[code] ?? 0) + 1 } };
}
/** Print Screen often reports only that it was let go, so that counts as a press too. */
export function up(t: Test, code: string, key: string): Test {
  if (!code) return t;
  const n = t.held.includes(code) ? t : down(t, code, key);
  return { ...n, most: t.held.includes(code) ? n.most : t.most, held: n.held.filter((c) => c !== code) };
}
/** On a Mac, letting go of Command hides that other keys were let go. */
export const release = (t: Test): Test => (t.held.length ? { ...t, held: [] } : t);
export const left = (t: Test, size: Size) => expected(size).filter((c) => !t.seen.includes(c));
export const extra = (t: Test, size: Size) => t.seen.filter((c) => !blocks[size].flat(2).some((x) => x.code === c));
