import { useEffect, useRef, useState } from "react";
import { Check, Field, Select, Slider } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { play, unlock, type Sound } from "../lib/chime";
import { clock, dateOf, finish, fresh, leftAt, MOST, next, pause, record, resettle, start, START, type Log, type Phase, type Run, type Settings } from "../lib/timer";

const NAMES: Record<Phase, string> = { focus: "Focus", short: "Short break", long: "Long break" };
type Options = Settings & { sound: Sound; volume: number; awake: boolean };
const OPTIONS: Options = { ...START, sound: "bell", volume: 60, awake: false };
const RUN: Run = fresh("focus", START);

/** A box for minutes. Half-typed numbers stay in the box and only count once they're allowed. */
function Whole({ label, value, onChange, most }: { label: string; value: number; onChange: (n: number) => void; most: number }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText((t) => (Number(t) === value ? t : String(value))), [value]);
  const ok = /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= most;
  return (
    <Field
      label={label}
      value={text}
      inputMode="numeric"
      autoComplete="off"
      maxLength={3}
      hint={ok ? undefined : <span className="font-semibold text-danger">Use a whole number from 1 to {most}.</span>}
      onChange={(t) => {
        setText(t);
        if (/^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= most) onChange(Number(t));
      }}
    />
  );
}

export default function StudyTimer() {
  const [options, setOptions, loadedOptions] = useStored<Options>("devsam-timer", OPTIONS);
  const [run, setRun, loadedRun] = useStored<Run>("devsam-timer-run", RUN);
  const [log, setLog, loadedLog] = useStored<Log[]>("devsam-timer-log", []);
  const [now, setNow] = useState(0);
  const [said, setSaid] = useState("");
  const worker = useRef<Worker | null>(null);
  const ready = loadedOptions && loadedRun && loadedLog && now > 0;
  const running = run.ends !== null;
  const left = leftAt(run, now);

  // The worker and the clock on the page can both notice the end, before the new state is in place.
  const handled = useRef(0);
  const end = () => {
    const t = Date.now();
    if (!ready || run.ends === null || run.ends > t || handled.current === run.ends) return;
    const ended = run.ends;
    handled.current = ended;
    if (run.phase === "focus") setLog(record(log, dateOf(new Date(ended)), Math.round(run.length / 60_000)));
    const following = finish(run, options, t);
    setRun(following);
    setNow(t);
    setSaid(`${NAMES[run.phase]} is over. ${following.ends === null ? `Press Start for your ${NAMES[following.phase].toLowerCase()}.` : `${NAMES[following.phase]} has started.`}`);
    // Opening the page long after the end shouldn't ring.
    if (t - ended < 60_000) play(options.sound, options.volume);
  };
  const latest = useRef(end);
  latest.current = end;

  useEffect(() => {
    const w = new Worker(new URL("../lib/alarm.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = () => latest.current();
    worker.current = w;
    setNow(Date.now());
    const back = () => {
      setNow(Date.now());
      latest.current();
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      w.terminate();
      document.removeEventListener("visibilitychange", back);
    };
  }, []);
  useEffect(() => {
    if (ready) worker.current?.postMessage(run.ends);
  }, [ready, run.ends]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setNow(Date.now());
      latest.current();
    }, 250);
    return () => clearInterval(t);
  }, [running]);

  // The time shows in the tab, for when another one is open.
  const title = useRef("");
  const shown = ready && (running || left < run.length) ? `${clock(left)} ${running ? NAMES[run.phase] : "Paused"}` : "";
  useEffect(() => {
    title.current ||= document.title;
    document.title = shown || title.current;
  }, [shown]);

  // Browsers let go of this when the page is hidden, so it's asked for again on return.
  useEffect(() => {
    if (!running || !options.awake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (over) void got.release();
        else lock = got;
      } catch {
        // Refused when the battery is low. The timer works without it.
      }
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [running, options.awake]);

  const change = (patch: Partial<Options>) => {
    const after = { ...options, ...patch };
    setOptions(after);
    setRun(resettle(run, after));
  };
  const go = (r: Run) => {
    setRun(r);
    setNow(Date.now());
    setSaid("");
  };
  const today = now ? log.find((l) => l.date === dateOf(new Date(now))) : undefined;
  const begun = running || left < run.length;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className="card min-w-0 p-5 text-center max-sm:px-3 sm:p-8" aria-label="Timer">
        <div className="max-w-full overflow-x-auto pb-1 max-sm:[&_button]:px-2">
          <Segmented label="Part" value={run.phase} onChange={(p) => go(fresh(p, options, run.done))} options={(["focus", "short", "long"] as const).map((value) => ({ value, label: NAMES[value] }))} />
        </div>
        <p className="mt-6 text-7xl font-bold tabular-nums sm:text-8xl" role="timer" aria-label={`${clock(left)} left`}>{clock(left)}</p>
        <div className="mx-auto mt-4 h-4 max-w-md overflow-hidden rounded-full border-2 border-ink bg-sunken" aria-hidden="true">
          <div className="h-full bg-fill" style={{ width: `${(1 - left / run.length) * 100}%` }} />
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary min-w-32" onClick={() => { unlock(); go(running ? pause(run, Date.now()) : start(run, Date.now())); }}>
            {running ? "Pause" : begun ? "Continue" : "Start"}
          </button>
          <button type="button" className="btn" disabled={!begun} onClick={() => go(fresh(run.phase, options, run.done))}>
            <Icon d={icons.rotate} /> Reset
          </button>
          <button type="button" className="btn" onClick={() => go(next(run, options, false))}>
            Skip <Icon d={icons.right} />
          </button>
        </div>
        <p className="mt-4 min-h-6 font-semibold" role="status">{said}</p>
        <p className="mt-2 text-sm text-muted">
          {run.phase === "long" ? "After this, the count starts again." : `${run.done} of ${options.every} sessions done before a long break.`}
        </p>
        <p className="mt-1 text-sm text-muted">Today: {today ? `${today.sessions} session${today.sessions === 1 ? "" : "s"}, ${today.minutes} minutes of focus` : "no finished sessions yet"}.</p>
      </section>

      <section className="min-w-0 space-y-4" aria-label="Settings">
        <div className="grid grid-cols-2 gap-4">
          <Whole label="Focus (minutes)" value={options.focus} most={MOST} onChange={(focus) => change({ focus })} />
          <Whole label="Short break (minutes)" value={options.short} most={MOST} onChange={(short) => change({ short })} />
          <Whole label="Long break (minutes)" value={options.long} most={MOST} onChange={(long) => change({ long })} />
          <Whole label="Sessions per round" value={options.every} most={12} onChange={(every) => change({ every })} />
        </div>
        <Check label="Start the next part by itself" checked={options.auto} onChange={(auto) => change({ auto })} />
        <Check label="Keep the screen on while it runs" checked={options.awake} onChange={(awake) => change({ awake })} />
        <div className="flex items-end gap-3">
          <Select className="flex-1" label="Sound at the end" value={options.sound} onChange={(sound) => change({ sound })} options={[{ value: "bell", label: "Bell" }, { value: "chime", label: "Chime" }, { value: "beep", label: "Beeps" }, { value: "none", label: "No sound" }]} />
          <button type="button" className="btn" disabled={options.sound === "none"} onClick={() => play(options.sound, options.volume)}>Test</button>
        </div>
        {options.sound !== "none" && <Slider label="Volume" value={options.volume} min={5} max={100} step={5} unit="%" onChange={(volume) => change({ volume })} />}
        {ready && !("wakeLock" in navigator) && options.awake && <p className="text-sm font-semibold">This browser can't keep the screen on. Change it in your device's settings instead.</p>}
        <p className="text-sm text-muted">Keep this page open. On a phone, a locked screen can stop the sound, so turn on the option to keep it lit.</p>
        <button type="button" className="btn btn-sm" onClick={() => { setOptions(OPTIONS); setRun(resettle(run, OPTIONS)); }}>Back to 25 and 5</button>
      </section>
    </div>
  );
}
