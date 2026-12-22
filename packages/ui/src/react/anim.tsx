// Plays an animation on a canvas, with a button to pause it.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

type Props = {
  width: number;
  height: number;
  /** How long each frame shows. */
  times: number[];
  /** Draws one frame. The canvas is empty when this is called. */
  draw: (ctx: CanvasRenderingContext2D, frame: number) => void;
  label: string;
  className?: string;
  /** Hears where the picture is pressed, in its own pixels. */
  onPick?: (x: number, y: number, frame: number) => void;
  children?: ReactNode;
};

export function AnimPlayer({ width, height, times, draw, label, className = "", onPick, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  /** The frame on screen. While playing, `frame` is already the next one. */
  const shown = useRef(0);
  const latest = useRef(draw);
  latest.current = draw;
  const [playing, setPlaying] = useState(true);
  const moves = times.length > 1;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  // Also runs when the drawing changes, so a paused picture follows the settings.
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const show = () => {
      ctx.clearRect(0, 0, width, height);
      shown.current = Math.min(frame.current, times.length - 1);
      latest.current(ctx, shown.current);
    };
    if (!moves || !playing) {
      const id = requestAnimationFrame(show);
      return () => cancelAnimationFrame(id);
    }
    let id = 0, due = 0;
    const step = (now: number) => {
      if (now >= due) {
        show();
        const i = Math.min(frame.current, times.length - 1);
        due = Math.max(now - 100, due) + times[i]!;
        frame.current = (i + 1) % times.length;
      }
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [width, height, times, draw, playing, moves]);

  const pick = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onPick?.(Math.floor(((e.clientX - r.left) / r.width) * width), Math.floor(((e.clientY - r.top) / r.height) * height), Math.min(shown.current, times.length - 1));
  };
  return (
    <div className="space-y-3">
      <div className="checker grid place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink">
        <canvas ref={canvas} width={width} height={height} role="img" aria-label={label} className={`block max-h-[60vh] max-w-full ${onPick ? "cursor-crosshair" : ""} ${className}`} onPointerDown={onPick && pick} />
      </div>
      {(moves || children) && (
        <div className="flex flex-wrap items-center gap-2">
          {moves && (
            <button type="button" className="btn btn-sm" onClick={() => setPlaying(!playing)}>
              {playing ? "Pause" : "Play"}
            </button>
          )}
          {children}
        </div>
      )}
    </div>
  );
}
