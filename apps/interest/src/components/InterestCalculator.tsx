import { useMemo } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { currencyOptions, getCurrency, money, readAmount, readRate, short, toCsv, toMinor } from "@devsam/ui/lib/money";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { YearChart } from "@devsam/ui/react/yearchart";
import { depositFor, grow, today, yearly, type Plan } from "../lib/growth";

const EXAMPLE = {
  goal: "grow" as "grow" | "target",
  currency: "NGN",
  start: "0",
  deposit: "20,000",
  target: "5,000,000",
  every: "month" as Plan["every"],
  when: "end" as Plan["when"],
  rate: "10",
  times: "12",
  years: "10",
  inflation: "",
};
const TIMES = [
  { value: "365", label: "Every day" },
  { value: "12", label: "Every month" },
  { value: "4", label: "Every 3 months" },
  { value: "2", label: "Every 6 months" },
  { value: "1", label: "Every year" },
];
/** Beyond this balance, in minor units, the digits would no longer be exact. */
const MOST = { balance: Number.MAX_SAFE_INTEGER, amount: 1e11, rate: 100, years: 60 };
const percent = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;

export default function InterestCalculator() {
  const [form, setForm] = useStored("devsam-interest", EXAMPLE);
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  const c = getCurrency(form.currency);
  const goal = form.goal === "target";

  const result = useMemo(() => {
    const ok = (n: number | null): n is number => n !== null && n <= MOST.amount;
    const start = form.start.trim() ? readAmount(form.start) : 0;
    const given = goal ? 0 : form.deposit.trim() ? readAmount(form.deposit) : 0;
    const target = goal ? readAmount(form.target) : 0;
    const rate = readRate(form.rate);
    const years = /^\d+$/.test(form.years.trim()) ? Number(form.years) : 0;
    const inflation = form.inflation.trim() ? readRate(form.inflation) : 0;
    if (!ok(start)) return { error: "Enter the starting amount as a number, such as 50,000, or 0." };
    if (!ok(given)) return { error: "Enter the deposit as a number, such as 20,000, or 0." };
    if (goal && (!ok(target) || !target)) return { error: "Enter the amount you want to reach, such as 5,000,000." };
    if (rate === null || rate > MOST.rate) return { error: "Enter a yearly interest rate from 0 to 100." };
    if (!years || years > MOST.years) return { error: "Enter a whole number of years, from 1 to 60." };
    if (inflation === null || inflation > MOST.rate) return { error: "Enter inflation as a yearly percentage from 0 to 100, or leave it empty." };
    const plan: Plan = { start: toMinor(start, c), deposit: 0, every: form.every, when: form.when, rate, times: Number(form.times), years };
    // Rounded up, so the target is reached.
    plan.deposit = goal ? Math.ceil(depositFor(toMinor(target!, c), plan) - 1e-6) : toMinor(given, c);
    if (!plan.start && !plan.deposit) return { error: "Enter a starting amount, a deposit, or both." };
    const rows = grow(plan);
    if (rows.at(-1)!.balance > MOST.balance) return { error: "That grows into a number too large to be useful. Try a lower rate or fewer years." };
    return { plan, rows, end: rows.at(-1)!, inflation };
  }, [form, c, goal]);

  const save = () => {
    const p = (n: number) => (n / 10 ** c.digits).toFixed(c.digits);
    downloadBlob(new Blob([toCsv([["Year", "Paid in so far", "Interest so far", "Balance"], ...result.rows!.map((r) => [r.year, p(r.paid), p(r.interest), p(r.balance)])])], { type: "text/csv" }), "savings-growth.csv");
  };

  return (
    <div className="space-y-6">
      <Segmented label="What to work out" value={form.goal} onChange={(g) => set({ goal: g })} options={[{ value: "grow", label: "See how it grows" }, { value: "target", label: "Reach an amount" }]} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4" aria-label="Your savings">
          <div className="grid gap-4 sm:grid-cols-2">
            {goal && <Field label="Amount to reach" value={form.target} onChange={(target) => set({ target })} inputMode="decimal" autoComplete="off" maxLength={24} />}
            <Field label="Already saved" value={form.start} onChange={(start) => set({ start })} inputMode="decimal" autoComplete="off" maxLength={24} />
            {!goal && <Field label="Regular deposit" value={form.deposit} onChange={(deposit) => set({ deposit })} inputMode="decimal" autoComplete="off" maxLength={24} />}
            <Select label="Deposit every" value={form.every} onChange={(every) => set({ every })} options={[{ value: "month", label: "month" }, { value: "year", label: "year" }]} />
            <Select label="Paid in at" value={form.when} onChange={(when) => set({ when })} options={[{ value: "end", label: `the end of the ${form.every}` }, { value: "start", label: `the start of the ${form.every}` }]} />
            <Field label="Interest per year (%)" value={form.rate} onChange={(rate) => set({ rate })} inputMode="decimal" autoComplete="off" maxLength={10} />
            <Select label="Interest is added" value={form.times} onChange={(times) => set({ times })} options={TIMES} />
            <Field label="Years" value={form.years} onChange={(years) => set({ years })} inputMode="numeric" autoComplete="off" maxLength={2} />
            <Field label="Inflation per year (%, optional)" value={form.inflation} onChange={(inflation) => set({ inflation })} inputMode="decimal" autoComplete="off" maxLength={10} />
            <Select label="Currency" value={form.currency} onChange={(currency) => set({ currency })} options={currencyOptions} />
          </div>
        </section>

        <section className="min-w-0" aria-label="Result">
          {result.rows ? (
            <div className="card space-y-4 p-4 sm:p-5" role="status">
              <div>
                <p className="font-semibold">{goal ? `Save this every ${form.every}` : `After ${result.plan.years} year${result.plan.years === 1 ? "" : "s"}`}</p>
                <p className="text-4xl font-bold break-words sm:text-5xl">{money(goal ? result.plan.deposit : result.end.balance, c)}</p>
                {goal && result.plan.deposit === 0 && <p className="mt-1 text-sm">What you've already saved gets there without more deposits.</p>}
              </div>
              <dl className="grid gap-x-4 sm:grid-cols-2 gap-y-3 text-sm">
                {(
                  [
                    ["You pay in", money(result.end.paid, c)],
                    ["Interest earned", money(result.end.interest, c)],
                    ...(goal ? [["You end with", money(result.end.balance, c)]] : []),
                    ["Interest rate over a full year", percent(yearly(result.plan.rate, result.plan.times))],
                    ...(result.inflation ? [["In today's money", money(today(result.end.balance, result.inflation, result.plan.years), c)]] : []),
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-lg font-bold break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-sm">Interest makes up {percent((result.end.interest / result.end.balance) * 100)} of the final amount.</p>
            </div>
          ) : (
            <p className="card p-5 font-semibold" role="status">{result.error}</p>
          )}
        </section>
      </div>

      {result.rows && (
        <>
          <YearChart title="How the balance grows" names={["paid in", "interest"]} total="balance" bars={result.rows.slice(1).map((r) => ({ year: r.year, a: r.paid, b: r.interest }))} show={(n) => money(n, c, true)} axis={(n) => short(n, c)} />
          <section aria-labelledby="table" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="table" className="text-lg font-bold">Year by year</h2>
              <button type="button" className="btn" onClick={save}>
                <Icon d={icons.download} /> Download CSV
              </button>
            </div>
            <div className="card max-h-[28rem] overflow-auto" tabIndex={0} role="region" aria-labelledby="table">
              <table className="w-full text-right text-sm tabular-nums">
                <thead className="sticky top-0 bg-ink text-bg">
                  <tr>
                    {["Year", "Paid in so far", "Interest so far", "Balance"].map((h, i) => (
                      <th key={h} scope="col" className={`px-3 py-2 whitespace-nowrap ${i ? "" : "text-left"}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {result.rows.map((r) => (
                    <tr key={r.year}>
                      <th scope="row" className="px-3 py-1.5 text-left font-semibold">{r.year}</th>
                      {[r.paid, r.interest, r.balance].map((v, i) => (
                        <td key={i} className="px-3 py-1.5 whitespace-nowrap">{money(v, c)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted">This assumes the rate never changes, and leaves out tax and fees. Real savings and investments can earn less, and investments can lose money.</p>
          </section>
        </>
      )}
    </div>
  );
}
