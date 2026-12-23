// Stacked columns, one a year, in two colours. A pointer or the arrow keys pick the year that's written out above.
import { useRef, useState } from "react";

/** Tested to be told apart with colour blindness, on light and dark. */
export const TWO = ["#2a78d6", "#eb6834"] as const;
export type YearBar = { year: number; a: number; b: number };

/** Round steps up to at least `top`. */
function steps(top: number): number[] {
  if (top <= 0) return [0, 1];
  const size = 10 ** Math.floor(Math.log10(top / 4));
  const by = [1, 2, 2.5, 5, 10].map((k) => k * size).find((s) => s * 4 >= top)!;
  return Array.from({ length: Math.ceil(top / by - 1e-9) + 1 }, (_, i) => i * by);
}

export function YearChart({ bars, names, title, total, show, axis }: { bars: YearBar[]; names: [string, string]; title: string; total: string; show: (n: number) => string; axis: (n: number) => string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const at = Math.min(picked ?? bars.length - 1, bars.length - 1);
  const bar = bars[at]!;
  const marks = steps(Math.max(...bars.map((b) => b.a + b.b)));
  const top = marks.at(-1)!;
  const point = (x: number) => {
    const box = plot.current!.getBoundingClientRect();
    setPicked(Math.max(0, Math.min(bars.length - 1, Math.floor(((x - box.left) / box.width) * bars.length))));
  };
  const keys: Record<string, number> = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: bars.length - 1 };
  // About six year numbers fit on a phone.
  const gap = [1, 2, 5, 10, 20].find((g) => bars.length / g <= 7) ?? 20;
  return (
    <figure className="card min-w-0 p-4">
      <figcaption>
        <span className="font-bold">{title}</span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold">Year {bar.year}</span>
          {([bar.a, bar.b] as const).map((v, i) => (
            <span key={i} className="flex items-baseline gap-1.5">
              <span className="size-3 self-center rounded-sm" style={{ backgroundColor: TWO[i] }} aria-hidden="true" />
              <strong>{show(v)}</strong> <span className="text-muted">{names[i]}</span>
            </span>
          ))}
          <span>
            <strong>{show(bar.a + bar.b)}</strong> <span className="text-muted">{total}</span>
          </span>
        </span>
      </figcaption>
      <div className="mt-4 flex gap-2 text-xs text-muted" style={{ height: "13rem" }}>
        <div className="relative" style={{ width: "3.6rem" }} aria-hidden="true">
          {marks.map((m) => (
            <span key={m} className="absolute right-0 whitespace-nowrap" style={{ bottom: `${(m / top) * 100}%`, transform: "translateY(50%)" }}>
              {axis(m)}
            </span>
          ))}
        </div>
        <div
          ref={plot}
          role="slider"
          tabIndex={0}
          aria-label={`${title}. Year`}
          aria-valuemin={bars[0]!.year}
          aria-valuemax={bars.at(-1)!.year}
          aria-valuenow={bar.year}
          aria-valuetext={`Year ${bar.year}: ${show(bar.a)} ${names[0]}, ${show(bar.b)} ${names[1]}`}
          className="relative flex min-w-0 flex-1 items-end"
          onPointerMove={(e) => point(e.clientX)}
          onPointerDown={(e) => point(e.clientX)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
          onKeyDown={(e) => {
            const to = keys[e.key];
            if (to === undefined) return;
            e.preventDefault();
            setPicked(Math.max(0, Math.min(bars.length - 1, to)));
          }}
        >
          {marks.map((m) => (
            <span key={m} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(m / top) * 100}%` }} aria-hidden="true" />
          ))}
          {bars.map((b, i) => (
            <span key={b.year} className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end" style={{ opacity: picked !== null && i !== at ? 0.55 : 1 }} aria-hidden="true">
              {b.b > 0 && <span style={{ width: "72%", maxWidth: 24, height: `${(b.b / top) * 100}%`, backgroundColor: TWO[1], borderRadius: bars.length > 30 ? "2px 2px 0 0" : "4px 4px 0 0" }} />}
              {b.a > 0 && <span className="border-t-2 border-elev" style={{ width: "72%", maxWidth: 24, height: `${(b.a / top) * 100}%`, backgroundColor: TWO[0], borderRadius: b.b > 0 ? 0 : "4px 4px 0 0" }} />}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-1 flex text-xs text-muted" style={{ marginLeft: "4.1rem" }} aria-hidden="true">
        {bars.map((b) => (
          <span key={b.year} className="flex min-w-0 flex-1 justify-center">
            <span className="w-0 text-center whitespace-nowrap">
              <span className="inline-block -translate-x-1/2">{b.year % gap === 0 || bars.length === 1 ? b.year : ""}</span>
            </span>
          </span>
        ))}
      </div>
    </figure>
  );
}
