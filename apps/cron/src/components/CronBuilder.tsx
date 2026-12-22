import { useEffect, useMemo, useState } from "react";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, useCopy } from "@devsam/ui/react/ui";
import { HOURS, MINUTES, read, START, write, type Kind, type Setup } from "../lib/build";
import { DAYS, describe, nextRuns, parseCron, portable, toLine, warnings, type Cron } from "../lib/cron";

const KINDS: { value: Kind; label: string }[] = [
  { value: "minutes", label: "Every few minutes" },
  { value: "hours", label: "Every few hours" },
  { value: "day", label: "Every day" },
  { value: "week", label: "On certain days of the week" },
  { value: "month", label: "Every month" },
  { value: "year", label: "Every year" },
  { value: "custom", label: "Something else" },
];
const PARTS = ["Minute", "Hour", "Day of month", "Month", "Day of week"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => ({ value: String(i + from), label: String(i + from) }));
const every = (list: number[], one: string) => list.map((n) => ({ value: String(n), label: n === 1 ? `Every ${one}` : `Every ${n} ${one}s` }));

function away(ms: number): string {
  const m = Math.round(ms / 60_000);
  if (m < 1) return "in less than a minute";
  const unit = (n: number, w: string) => `in ${n.toLocaleString("en")} ${w}${n === 1 ? "" : "s"}`;
  return m < 60 ? unit(m, "minute") : m < 60 * 48 ? unit(Math.floor(m / 60), "hour") : m < 1440 * 60 ? unit(Math.floor(m / 1440), "day") : m < 525_600 * 2 ? unit(Math.round(m / 43_800), "month") : unit(Math.round(m / 525_600), "year");
}

function CopyBlock({ title, text, note }: { title: string; text: string; note: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="card min-w-0 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        <button type="button" className="btn btn-sm" onClick={() => void copy(text)} aria-label={copied ? "Copied" : `Copy ${title}`}>
          <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-lg bg-sunken p-3 font-mono text-[13px] leading-relaxed" tabIndex={0}>{text}</pre>
      <p className="mt-2 text-xs text-subtle">{note}</p>
    </div>
  );
}

export default function CronBuilder() {
  const [setup, setSetup] = useState<Setup>(START);
  const [line, setLine] = useState(write(START));
  const [zone, setZone] = useState("UTC");
  const [local, setLocal] = useState("");
  const [zones, setZones] = useState<string[]>([]);
  // Set after loading, because the page itself was built at another time and place.
  const [now, setNow] = useState(0);
  const { copied, copy } = useCopy();

  useEffect(() => {
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    setLocal(here);
    setZone(here);
    setZones(Intl.supportedValuesOf?.("timeZone") ?? []);
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const choose = (patch: Partial<Setup>) => {
    const next = { ...setup, ...patch };
    setSetup(next);
    if (next.kind !== "custom") setLine(write(next));
  };
  const type = (text: string) => {
    setLine(text);
    try {
      setSetup(read(parseCron(text), setup));
    } catch {
      setSetup({ ...setup, kind: "custom" });
    }
  };

  const result = useMemo<{ cron?: Cron; error?: string }>(() => {
    try {
      return { cron: parseCron(line) };
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [line]);
  const { cron, error } = result;
  const minute = Math.floor(now / 60_000);
  const runs = useMemo(() => (cron && now ? nextRuns(cron, zone, now, 8) : []), [cron, zone, minute]); // eslint-disable-line react-hooks/exhaustive-deps
  const clock = useMemo(() => new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), [zone]);
  const plain = cron ? toLine(cron) : "";
  const safe = cron ? portable(cron) : "";
  const notes = cron ? warnings(cron) : [];
  const often = cron && cron.minute.values.some((m, i, all) => (all[i + 1] ?? (cron.hour.values.length > 1 ? all[0]! + 60 : Infinity)) - m < 5);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4" aria-label="Schedule">
          <Select label="How often?" value={setup.kind} onChange={(kind) => choose({ kind })} options={KINDS} />
          <div className="flex flex-wrap gap-4">
            {setup.kind === "minutes" && <Select label="Minutes" value={String(setup.minutes)} onChange={(v) => choose({ minutes: Number(v) })} options={every(MINUTES, "minute")} />}
            {setup.kind === "hours" && (
              <>
                <Select label="Hours" value={String(setup.hours)} onChange={(v) => choose({ hours: Number(v) })} options={every(HOURS, "hour")} />
                <Select label="Minutes past the hour" value={String(setup.past)} onChange={(v) => choose({ past: Number(v) })} options={numbers(0, 59)} />
              </>
            )}
            {(setup.kind === "month" || setup.kind === "year") && <Select label="Day of the month" value={String(setup.date)} onChange={(v) => choose({ date: Number(v) })} options={numbers(1, 31)} />}
            {setup.kind === "year" && <Select label="Month" value={String(setup.month)} onChange={(v) => choose({ month: Number(v) })} options={MONTHS.map((label, i) => ({ value: String(i + 1), label }))} />}
            {["day", "week", "month", "year"].includes(setup.kind) && (
              <div>
                <label className="field-label" htmlFor="cron-time">Time (24-hour)</label>
                <input id="cron-time" type="time" className="input" value={setup.time} onChange={(e) => e.target.value && choose({ time: e.target.value.slice(0, 5) })} />
              </div>
            )}
          </div>
          {setup.kind === "week" && (
            <div role="group" aria-label="Days">
              <span className="field-label">Days</span>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="btn btn-sm aria-pressed:!bg-ink aria-pressed:!text-bg"
                    aria-label={DAYS[d]}
                    aria-pressed={setup.days.includes(d)}
                    // At least one day has to stay.
                    onClick={() => choose({ days: setup.days.includes(d) ? (setup.days.length > 1 ? setup.days.filter((x) => x !== d) : setup.days) : [...setup.days, d] })}
                  >
                    {DAYS[d]!.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {setup.kind === "custom" && <p className="text-sm">Type the cron line itself. Each part can be a number, a range such as 9-17, a list such as 1,15, or a step such as */10. A * means every one.</p>}
        </section>

        <section className="min-w-0 space-y-3" aria-label="Cron line">
          <div className="flex items-end gap-2">
            <Field className="flex-1 [&_input]:font-mono [&_input]:text-lg" label="Cron line (type or paste one to read it)" value={line} onChange={type} autoComplete="off" maxLength={300} />
            <button type="button" className="btn btn-primary" disabled={!cron} onClick={() => void copy(plain)}>
              <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy"}
            </button>
          </div>
          {cron && (
            <dl className="grid grid-cols-5 gap-1.5 text-center">
              {plain.split(" ").map((p, i) => (
                <div key={i} className="flex min-w-0 flex-col-reverse justify-end rounded-lg border-2 border-ink bg-elev px-1 py-1.5">
                  <dt className="text-[11px] leading-tight text-muted">{PARTS[i]}</dt>
                  <dd className="truncate font-mono font-bold" title={p}>{p}</dd>
                </div>
              ))}
            </dl>
          )}
          {error ? <p className="font-semibold text-danger" role="alert">{error}</p> : <p className="text-lg font-bold" role="status">{describe(cron!)}</p>}
          {notes.map((n) => (
            <p key={n} className="rounded-lg border-2 border-ink bg-yellow px-3 py-2 text-sm text-[#111]">{n}</p>
          ))}
        </section>
      </div>

      {cron && (
        <>
          <section aria-labelledby="next-title" className="border-t-2 border-ink pt-5">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h2 id="next-title" className="text-lg font-bold">Next runs</h2>
              <Select
                label="Time zone of the server"
                value={zone}
                onChange={setZone}
                options={[...(local && local !== "UTC" ? [{ value: local, label: `${local.replaceAll("_", " ")} (this device)` }] : []), { value: "UTC", label: "UTC" }, ...zones.filter((z) => z !== local && z !== "UTC").map((z) => ({ value: z, label: z.replaceAll("_", " ") }))]}
              />
            </div>
            {now > 0 &&
              (runs.length ? (
                <ol className="divide-y divide-line overflow-hidden rounded-xl border-[2.5px] border-ink bg-elev">
                  {runs.map((t) => (
                    <li key={t} className="flex flex-wrap justify-between gap-x-4 px-4 py-2">
                      <time dateTime={new Date(t).toISOString()} className="font-semibold">{clock.format(t)}</time>
                      <span className="text-sm text-muted">{away(t - now)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="font-semibold text-danger">This never runs, because that date doesn't exist.</p>
              ))}
          </section>
          <section className="grid gap-4 lg:grid-cols-2" aria-label="Where to use it">
            <CopyBlock title="Linux or macOS" text={`${safe} /path/to/your-command`} note="Run crontab -e, add this line and save. It uses the server's own time zone." />
            <CopyBlock
              title="GitHub Actions"
              text={`on:\n  schedule:\n    - cron: "${safe}"\n      timezone: "${zone}"`}
              note={often ? "GitHub runs a schedule every 5 minutes at most, so this one will run less often there." : "Put this in your workflow file. Runs can start late when GitHub is busy, mostly on the hour."}
            />
          </section>
        </>
      )}
    </div>
  );
}
