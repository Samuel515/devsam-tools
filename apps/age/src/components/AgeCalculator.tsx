import { useEffect, useState } from "react";
import { Select } from "@devsam/ui/react/form";
import { Icon, icons, useCopy } from "@devsam/ui/react/ui";
import { age, isLeap, milestones, nextBirthday, number, parse, text, type Day, type Leap } from "../lib/age";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekday = (d: Day) => WEEKDAYS[(((number(d) + 4) % 7) + 7) % 7]!;
const long = (d: Day) => `${weekday(d)}, ${d.d} ${MONTHS[d.m - 1]} ${d.y}`;
const n = (v: number) => v.toLocaleString("en-US");
const some = (v: number, one: string) => `${n(v)} ${one}${v === 1 ? "" : "s"}`;
/** "26 years, 7 months and 6 days", leaving out zeros. */
function sentence(parts: [number, string][]): string {
  const out = parts.filter(([v]) => v).map(([v, one]) => some(v, one));
  return out.length > 1 ? `${out.slice(0, -1).join(", ")} and ${out.at(-1)}` : (out[0] ?? "0 days");
}
const now = (): string => {
  const t = new Date();
  return text({ y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() });
};

export default function AgeCalculator() {
  const [born, setBorn] = useState("");
  const [on, setOn] = useState("");
  const [today, setToday] = useState("");
  const [leap, setLeap] = useState<Leap>("feb28");
  const { copied, copy } = useCopy();
  // The page was built on another day, so the date is only known here.
  useEffect(() => {
    setToday(now());
    setOn(now());
  }, []);

  const from = parse(born);
  const to = parse(on);
  const isNow = on === today;
  const a = from && to && age(from, to, leap);
  const next = from && to && a ? nextBirthday(from, to, leap) : null;
  const marks = from && to && a ? milestones(from, to) : [];
  const words = a ? sentence([[a.years, "year"], [a.months, "month"], [a.days, "day"]]) : "";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="min-w-0 space-y-4" aria-label="Dates">
        <div>
          <label className="field-label" htmlFor="born">Date of birth</label>
          <input id="born" type="date" className="input" min="0001-01-01" max="9999-12-31" autoComplete="bday" value={born} onChange={(e) => setBorn(e.target.value)} />
        </div>
        <div>
          <label className="field-label" htmlFor="on">Age on this date</label>
          <div className="flex gap-2">
            <input id="on" type="date" className="input min-w-0 flex-1" min="0001-01-01" max="9999-12-31" value={on} onChange={(e) => setOn(e.target.value)} />
            <button type="button" className="btn" disabled={isNow} onClick={() => { setToday(now()); setOn(now()); }}>Today</button>
          </div>
          <p className="mt-1 text-xs text-subtle">Pick another day to check an age limit, such as the first day of school.</p>
        </div>
        {from?.m === 2 && from.d === 29 && (
          <Select label="Birthday in years without 29 February" value={leap} onChange={setLeap} options={[{ value: "feb28", label: "28 February" }, { value: "mar1", label: "1 March" }]} />
        )}
      </section>

      <section className="min-w-0 space-y-4" aria-label="Result">
        {a && from && to && next ? (
          <>
            <div className="card p-4 sm:p-5">
              <div role="status">
                <p className="font-semibold">{isNow ? "Age today" : `Age on ${long(to)}`}</p>
                <p className="mt-1 text-3xl font-bold sm:text-4xl">{words}</p>
              </div>
              <button type="button" className="btn btn-sm mt-3" onClick={() => void copy(words)}>
                <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy"}
              </button>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
                {(
                  [
                    ["In months", n(a.totalMonths)],
                    ["In weeks", n(Math.floor(a.totalDays / 7))],
                    ["In days", n(a.totalDays)],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-lg font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="card p-4 sm:p-5">
              <h2 className="text-lg font-bold">Birthdays</h2>
              <ul className="mt-2 space-y-2 text-sm">
                <li>Born on a <strong>{weekday(from)}</strong>{isLeap(from.y) && ", in a leap year"}.</li>
                {next.away === 0 ? (
                  <li className="rounded-lg border-2 border-ink bg-yellow px-3 py-2 text-base font-bold text-[#111]">{next.turns === 0 ? "This is the day of birth." : `${isNow ? "Today is" : "That day is"} the birthday. Happy ${n(next.turns)}!`}</li>
                ) : (
                  <li>Turns <strong>{n(next.turns)}</strong> on {long(next.day)}, {some(next.away, "day")} {isNow ? "from now" : "later"}.</li>
                )}
                {marks.map((m) => (
                  <li key={m.days}><strong>{n(m.days)} days old</strong> on {long(m.day)}.</li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <p className="card p-5 font-semibold" role="status">{from && to ? "The date of birth comes after the other date. Check both years." : "Enter a date of birth to see the exact age."}</p>
        )}
      </section>
    </div>
  );
}
