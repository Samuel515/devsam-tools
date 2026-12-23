import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { blocks, down, expected, extra, fresh, isExpected, left, nameOf, release, up, type Key, type Size, type Test } from "../lib/keys";

const GAP = 0.25, WIDTH: Record<Size, number> = { full: 22.5, compact: 18.25, laptop: 18.25 };
type LayoutMap = { get: (code: string) => string | undefined };

export default function KeyTester() {
  const [size, setSize] = useStored<Size>("devsam-keyboard-size", "laptop");
  const [on, setOn] = useState(false);
  const [test, setTest] = useState<Test>(fresh);
  const [mac, setMac] = useState(false);
  const [touch, setTouch] = useState(false);
  const [labels, setLabels] = useState<LayoutMap | null>(null);
  const start = useRef<HTMLButtonElement>(null);
  const escapes = useRef(0);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    setTouch(matchMedia("(hover: none) and (pointer: coarse)").matches);
    // The letters printed on this keyboard's keys, where the browser can tell.
    const kb = (navigator as { keyboard?: { getLayoutMap?: () => Promise<LayoutMap> } }).keyboard;
    kb?.getLayoutMap?.().then(setLabels, () => {});
  }, []);

  const stop = useCallback(() => {
    setOn(false);
    setTest(release);
    start.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!on) return;
    escapes.current = 0;
    // Runs before the page's own shortcuts, and keeps them from acting on a key that's only being tested.
    const hold = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const press = (e: KeyboardEvent) => {
      hold(e);
      if (e.repeat) return;
      escapes.current = e.code === "Escape" ? escapes.current + 1 : 0;
      setTest((t) => down(t, e.code, e.key));
      if (escapes.current === 3) stop();
    };
    const let_go = (e: KeyboardEvent) => {
      hold(e);
      setTest((t) => (e.key === "Meta" ? release(up(t, e.code, e.key)) : up(t, e.code, e.key)));
    };
    const away = () => setTest(release);
    window.addEventListener("keydown", press, true);
    window.addEventListener("keyup", let_go, true);
    window.addEventListener("blur", away);
    document.addEventListener("visibilitychange", away);
    return () => {
      window.removeEventListener("keydown", press, true);
      window.removeEventListener("keyup", let_go, true);
      window.removeEventListener("blur", away);
      document.removeEventListener("visibilitychange", away);
    };
  }, [on, stop]);

  const labelOf = (k: Key) => {
    if (mac) {
      if (k.code.startsWith("Meta")) return "Cmd";
      if (k.code.startsWith("Alt")) return "Opt";
    }
    const own = /^(Key|Digit|Backquote|Minus|Equal|Bracket|Backslash|Semicolon|Quote|Comma|Period|Slash)/.test(k.code) ? labels?.get(k.code) : undefined;
    return own ? own.toLocaleUpperCase() : k.label;
  };
  const all = expected(size), missing = left(test, size), others = extra(test, size), done = all.length - missing.length;
  let x0 = 0;
  const keys = blocks[size].flatMap((block, b) => {
    const at = x0;
    x0 += [15, 3, 4][b]! + GAP;
    return block.flatMap((row, r) => {
      let x = at;
      return row.map((k) => {
        x += k.gap ?? 0;
        const box = { k, x, y: r ? r + GAP : 0, w: k.w ?? 1, h: k.h ?? 1 };
        x += k.w ?? 1;
        return box;
      });
    });
  });
  const W = WIDTH[size], H = 6 + GAP;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Segmented<Size> label="Keyboard" value={size} onChange={setSize} options={[{ value: "laptop", label: "Laptop" }, { value: "compact", label: "No number pad" }, { value: "full", label: "Full size" }]} />
        <div className="flex flex-wrap gap-3">
          <button ref={start} type="button" className={`btn ${on ? "" : "btn-primary"}`} onClick={() => (on ? stop() : setOn(true))}>
            {on ? "Stop" : test.seen.length ? "Continue the test" : "Start the test"}
          </button>
          <button type="button" className="btn" disabled={!test.seen.length} onClick={() => setTest(fresh())}>
            <Icon d={icons.rotate} /> Start over
          </button>
        </div>
      </div>
      {touch && !on && <p className="card p-3 text-sm font-semibold">This page tests a real keyboard. The one on your phone's screen doesn't tell a website which key you pressed, so connect a keyboard first, or open this on a computer.</p>}
      <p className="text-sm font-semibold" role="status">
        {!on
          ? test.seen.length
            ? "Stopped. Your keys work normally again."
            : "Press Start, then every key, one after another. Each one stays coloured once it has worked."
          : missing.length === 0
            ? "Every key works."
            : "Testing. Press Stop with the mouse, or Esc three times, to finish."}
      </p>
      <div className="overflow-x-auto pb-2">
        <div className="relative min-w-[44rem]" style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label={`Keyboard with ${done} of ${all.length} keys tested`}>
          {keys.map(({ k, x, y, w, h }) => {
            const held = test.held.includes(k.code), seen = test.seen.includes(k.code);
            return (
              <div key={k.code} className="absolute p-[0.15%]" style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }}>
                <div
                  data-key={k.code}
                  data-state={held ? "held" : seen ? "seen" : "new"}
                  className={`flex size-full items-center justify-center overflow-hidden rounded-md border-2 border-ink text-[0.7rem] font-bold leading-none ${held ? "bg-accent text-accent-fg" : seen ? "bg-fill text-on-fill" : isExpected(size, k.code) ? "bg-elev" : "border-dashed bg-sunken text-subtle"}`}
                >
                  {labelOf(k)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Keys tested", `${done} of ${all.length}`],
          ["Last key", test.last ? nameOf(test.last.code) : "None yet"],
          ["Pressed now", String(test.held.length)],
          ["Most at once", String(test.most)],
        ].map(([t, v]) => (
          <div key={t} className="card min-w-0 p-3">
            <dt className="label">{t}</dt>
            <dd className="truncate text-lg font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      {test.last && (
        <p className="text-sm">
          {nameOf(test.last.code)} typed <b>{test.last.key === " " ? "a space" : test.last.key}</b> and was pressed {test.presses[test.last.code] === 1 ? "once" : `${test.presses[test.last.code]} times`}.
        </p>
      )}
      {others.length > 0 && <p className="text-sm">Other keys that worked: {others.map(nameOf).join(", ")}</p>}
      {test.seen.length > 0 && missing.length > 0 && missing.length <= 40 && (
        <p className="text-sm">
          <b>Not pressed yet:</b> {missing.map(nameOf).join(", ")}
        </p>
      )}
    </div>
  );
}
