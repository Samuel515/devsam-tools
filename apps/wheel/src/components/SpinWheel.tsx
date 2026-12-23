import { useEffect, useMemo, useRef, useState } from "react";
import { celebrate } from "@devsam/ui/lib/celebrate";
import { shuffle as mix } from "../lib/shuffle";
import { Check, Field } from "@devsam/ui/react/form";
import { Icon, icons, useCopy, useStored } from "@devsam/ui/react/ui";
import { colour, label, labelSize, land, MOST, pick, readEntries, slicePath } from "../lib/wheel";
import { chime, unlock } from "../lib/chime";

type Saved = { text: string; winners: string[]; takeOff: boolean; sound: boolean };
const START: Saved = { text: "Pizza\nJollof rice\nBurgers\nNoodles\nSalad\nShawarma", winners: [], takeOff: false, sound: true };
const R = 200, SECONDS = 5;

function Slices({ entries }: { entries: string[] }) {
  const n = entries.length;
  const size = labelSize(n, R);
  return (
    <>
      {n === 1 ? (
        <circle r={R} fill={colour(0, 1)} />
      ) : (
        entries.map((_, i) => <path key={i} d={slicePath(i, n, R)} fill={colour(i, n)} stroke="#111" strokeWidth={n > 200 ? 0 : n > 60 ? 0.6 : 2} />)
      )}
      {size > 0 &&
        entries.map((name, i) => (
          <text key={i} transform={`rotate(${((i + 0.5) * 360) / n - 90})`} x={R - 12} dy="0.35em" textAnchor="end" fontSize={size} fontWeight="700" fill="#111">
            {label(name, size, R - 56)}
          </text>
        ))}
    </>
  );
}

export default function SpinWheel() {
  const [saved, setSaved] = useStored<Saved>("devsam-wheel", START);
  const [turn, setTurn] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<{ name: string; index: number; gone: boolean } | null>(null);
  const [upTo, setUpTo] = useState("");
  const { copied, copy } = useCopy();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const all = useMemo(() => readEntries(saved.text), [saved.text]);
  const entries = useMemo(() => all.slice(0, MOST), [all]);
  const slices = useMemo(() => <Slices entries={entries} />, [entries]);
  const change = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }));
  const setText = (text: string) => {
    change({ text });
    setWinner(null);
  };
  const without = (text: string, index: number) => readEntries(text).filter((_, i) => i !== index).join("\n");

  const spin = () => {
    if (spinning || !entries.length) return;
    if (saved.sound) unlock();
    // The winner is picked first. The wheel then turns to it.
    const index = pick(entries.length);
    const name = entries[index]!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const time = still ? 0.2 : SECONDS;
    setWinner(null);
    setSpinning(true);
    setSeconds(time);
    setTurn((from) => land(from, index, entries.length, 0.08 + 0.84 * Math.random(), still ? 0 : 6));
    // A timer and not the end of the movement, because that isn't reported when the tab is in the background.
    timer.current = setTimeout(() => {
      setSpinning(false);
      setWinner({ name, index, gone: false });
      change({ winners: [name, ...saved.winners].slice(0, MOST) });
      if (saved.sound) chime();
      if (result.current) celebrate(result.current, `spin-${Date.now()}`);
    }, time * 1000 + 100);
  };
  // With "take off", the winner stays on the wheel until the next spin, so people can see where it stopped.
  const takeOff = () => {
    if (!winner || winner.gone) return;
    change({ text: without(saved.text, winner.index) });
    setWinner({ ...winner, gone: true });
  };
  const start = () => {
    if (saved.takeOff && winner && !winner.gone) {
      const text = without(saved.text, winner.index);
      change({ text });
      setWinner(null);
      again.current = true;
      return;
    }
    spin();
  };
  // Spins once the shorter list is in place.
  const again = useRef(false);
  useEffect(() => {
    if (!again.current) return;
    again.current = false;
    spin();
  }, [entries]);

  const count = Number(upTo);
  const numbers = /^\d+$/.test(upTo.trim()) && count >= 1 && count <= MOST;
  const last = saved.takeOff && !!winner && !winner.gone && entries.length === 1;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <section className="min-w-0" aria-label="Wheel">
        <div className="relative mx-auto max-w-lg px-2 pt-6">
          <svg viewBox="-20 0 40 34" className="absolute top-0 left-1/2 z-10 w-10 -translate-x-1/2" aria-hidden="true">
            <path d="M-15 2H15L0 31Z" fill="#111" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
          {/* Cut to a circle. The corners of a turned square would cover the button below. */}
          <div className="overflow-hidden rounded-full">
            <svg
              viewBox="-206 -206 412 412"
              className="block w-full"
              style={{ transform: `rotate(${turn}deg)`, transition: seconds ? `transform ${seconds}s cubic-bezier(0.12, 0.7, 0.12, 1)` : "none" }}
              role="img"
              aria-label={`Wheel with ${entries.length} ${entries.length === 1 ? "slice" : "slices"}`}
            >
              {entries.length ? slices : <circle r={R} fill="var(--bg-sunken)" />}
              <circle r={R} fill="none" stroke="var(--ink)" strokeWidth="5" />
              <circle r="26" fill="#fff" stroke="#111" strokeWidth="4" />
            </svg>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary min-w-40 !h-14 text-lg" disabled={spinning || !entries.length || last} onClick={start}>
            {spinning ? "Spinning…" : winner ? "Spin again" : "Spin"}
          </button>
        </div>
        <div ref={result} className="mt-5 min-h-28 text-center" role="status">
          {winner ? (
            <div className="card fade-up inline-block max-w-full px-6 py-4">
              <p className="text-sm font-semibold text-muted">The wheel picked</p>
              <p className="text-3xl font-bold break-words sm:text-4xl">{winner.name}</p>
              {winner.gone || saved.takeOff ? (
                <p className="mt-2 text-sm text-muted">{winner.gone ? "Taken off the wheel." : last ? "That was the last one." : "It comes off the wheel at the next spin."}</p>
              ) : (
                <button type="button" className="btn btn-sm mt-3" onClick={takeOff}>Take it off the wheel</button>
              )}
            </div>
          ) : (
            !entries.length && <p className="font-semibold">Add at least one name or choice to spin.</p>
          )}
        </div>
      </section>

      <section className="min-w-0 space-y-4" aria-label="Entries">
        <Field label={`Names or choices (${entries.length.toLocaleString("en-US")})`} value={saved.text} rows={10} onChange={(v) => !spinning && setText(v)} hint="One on each line. Write a name twice to give it two slices." />
        {all.length > MOST && <p className="text-sm font-semibold text-danger" role="status">The wheel holds {MOST.toLocaleString("en-US")} entries. The other {(all.length - MOST).toLocaleString("en-US")} aren't on it.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm" disabled={spinning || entries.length < 2} onClick={() => setText(mix(all).join("\n"))}>Mix the order</button>
          <button type="button" className="btn btn-sm" disabled={spinning || entries.length < 2} onClick={() => setText([...all].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join("\n"))}>Sort A to Z</button>
          <button type="button" className="btn btn-sm" disabled={spinning || !saved.text} onClick={() => setText("")}>
            <Icon d={icons.trash} /> Clear
          </button>
        </div>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (numbers && !spinning) setText(Array.from({ length: count }, (_, i) => i + 1).join("\n"));
          }}
        >
          <Field className="flex-1" label="Or use numbers from 1 to" value={upTo} onChange={setUpTo} inputMode="numeric" placeholder="50" />
          <button type="submit" className="btn" disabled={!numbers || spinning}>Fill</button>
        </form>
        <Check label="Take each winner off the wheel" checked={saved.takeOff} onChange={(takeOff) => change({ takeOff })} />
        <Check label="Play a sound at the end" checked={saved.sound} onChange={(sound) => change({ sound })} />
        {saved.winners.length > 0 && (
          <div className="card p-4">
            <h2 className="text-lg">Winners so far</h2>
            <ol className="mt-2 max-h-48 list-decimal overflow-y-auto pl-8 text-sm" reversed>
              {saved.winners.map((w, i) => (
                <li key={saved.winners.length - i} className="py-0.5 break-words">{w}</li>
              ))}
            </ol>
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn btn-sm" onClick={() => void copy([...saved.winners].reverse().map((w, i) => `${i + 1}. ${w}`).join("\n"))}>
                <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy list"}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => change({ winners: [] })}>Clear list</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
