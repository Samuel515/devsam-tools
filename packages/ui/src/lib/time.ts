// Times as people write them. Separate from video.ts, so pages that only show a time don't load the video code.

/** 65.3 -> "1:05.3" */
export function formatTime(seconds: number, digits: 0 | 1 | 2 = 1) {
  const unit = 10 ** digits;
  const all = Math.round(Math.max(0, seconds) * unit);
  const whole = Math.floor(all / unit);
  const h = Math.floor(whole / 3600);
  const min = Math.floor(whole / 60) % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return `${h ? `${h}:${two(min)}` : min}:${two(whole % 60)}${digits ? `.${String(all % unit).padStart(digits, "0")}` : ""}`;
}

/** "1:05.3", "65.3" or "1:02:03" in seconds, or null when it isn't a time. */
export function parseTime(text: string): number | null {
  const parts = text.trim().replace(",", ".").split(":");
  if (parts.length > 3 || !parts.every((p, i) => (i === parts.length - 1 ? /^\d+(\.\d*)?$|^\.\d+$/ : /^\d+$/).test(p))) return null;
  return parts.reduce((sum, p) => sum * 60 + Number(p), 0);
}
