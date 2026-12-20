// A short burst of brutalist confetti from a button, once per finished job.
import { fills } from "../palette.ts";

/** Returns true the first time it sees a key. */
export function createGate(): (key: string) => boolean {
  const seen = new Set<string>();
  return (key) => {
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
}

/** Counts jobs: next() when new input arrives, finish() is true once per job. */
export function createJobs() {
  const gate = createGate();
  let n = 0;
  return {
    next: () => void n++,
    finish: () => gate(`job-${n}`),
  };
}

const firstTime = createGate();
const colors = Object.values(fills);

export function celebrate(from: Element, jobKey: string): void {
  if (!firstTime(jobKey)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = from.getBoundingClientRect();
  const ox = box.left + box.width / 2;
  const oy = box.top + box.height / 2;
  for (let i = 0; i < 34; i++) {
    const bit = document.createElement("span");
    bit.setAttribute("aria-hidden", "true");
    Object.assign(bit.style, {
      position: "fixed",
      left: "0",
      top: "0",
      width: "14px",
      height: "14px",
      border: "2.5px solid #111",
      borderRadius: i % 3 === 0 ? "50%" : "2px",
      background: colors[i % colors.length],
      pointerEvents: "none",
      zIndex: "1000",
    });
    document.body.appendChild(bit);
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 7;
    let x = ox, y = oy, vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed - 5, rot = 0, life = 0;
    const frame = () => {
      life++;
      vy += 0.35;
      x += vx;
      y += vy;
      rot += vx * 4;
      bit.style.transform = `translate(${x - 7}px, ${y - 7}px) rotate(${rot}deg)`;
      bit.style.opacity = String(Math.max(0, 1 - life / 70));
      if (life < 70) requestAnimationFrame(frame);
      else bit.remove();
    };
    requestAnimationFrame(frame);
  }
}

// Page-wide: a new job starts when the visitor gives a tool new input.
const jobs = createJobs();
let watching = false;

function watchJobs() {
  if (watching || typeof document === "undefined") return;
  watching = true;
  const bump = () => jobs.next();
  document.addEventListener("change", bump, true);
  document.addEventListener("input", bump, true);
  document.addEventListener("drop", bump, true);
  document.addEventListener("paste", (e) => e.clipboardData?.files.length && bump(), true);
  document.addEventListener(
    "click",
    (e) => (e.target as Element | null)?.closest?.(".seg > button, [role='tab'], [role='radio']") && bump(),
    true,
  );
}
if (typeof document !== "undefined") watchJobs();

/** Confetti from the button the visitor just used, once per job. Used by downloadBlob and useCopy. */
export function celebrateResult(from?: Element | null): void {
  if (typeof document === "undefined") return;
  const origin = from ?? (document.activeElement && document.activeElement !== document.body ? document.activeElement : null);
  if (!origin || !jobs.finish()) return;
  celebrate(origin, `result-${Date.now()}-${Math.random()}`);
}
