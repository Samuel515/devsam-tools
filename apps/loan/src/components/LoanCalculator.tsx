import { useMemo, useState } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { currencyOptions, getCurrency, money, readAmount, readRate, short, toCsv, toMinor } from "@devsam/ui/lib/money";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { TWO, YearChart } from "@devsam/ui/react/yearchart";
import { byYear, LIMIT, monthOf, plan, rateFor, type Kind, type Row } from "../lib/loan";

const EXAMPLE = { currency: "NGN", amount: "1,000,000", rate: "24", per: "year" as "year" | "month", term: "12", unit: "months" as "months" | "years", kind: "reducing" as Kind, extra: "", first: "" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const span = (n: number) => {
  const y = Math.floor(n / 12);
  const m = n % 12;
  return [y && `${y} year${y === 1 ? "" : "s"}`, m && `${m} month${m === 1 ? "" : "s"}`].filter(Boolean).join(" and ");
};
const percent = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;

export default function LoanCalculator() {
  const [form, setForm] = useStored("devsam-loan", EXAMPLE);
  const [view, setView] = useState<"month" | "year">("month");
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  const c = getCurrency(form.currency);

  const result = useMemo(() => {
    const amount = readAmount(form.amount);
    const rate = readRate(form.rate);
    const term = /^\d+$/.test(form.term.trim()) ? Number(form.term) : null;
    const months = term === null ? null : form.unit === "years" ? term * 12 : term;
    const extra = form.kind === "flat" || !form.extra.trim() ? 0 : readAmount(form.extra);
    if (!amount || amount > LIMIT.amount) return { error: amount && amount > LIMIT.amount ? "That amount is too large for this page." : "Enter the amount you're borrowing, such as 500,000." };
    const monthly = rate === null ? null : form.per === "year" ? rate / 12 : rate;
    if (monthly === null || monthly > LIMIT.monthly) return { error: monthly === null ? "Enter the interest rate, such as 24 or 2.5. Use 0 for no interest." : "That interest rate is too high for this page." };
    if (!months || months > LIMIT.months) return { error: `Enter how long the loan lasts in whole ${form.unit}, up to 50 years.` };
    if (extra === null || extra > LIMIT.amount) return { error: "Enter the extra payment as an amount, or leave it empty." };
    const loan = { amount: toMinor(amount, c), monthly, months, kind: form.kind, extra: toMinor(extra, c) };
    if (loan.amount < months) return { error: "That amount is too small to split into this many payments." };
    const main = plan(loan);
    const other = plan({ ...loan, kind: form.kind === "flat" ? "reducing" : "flat", extra: 0 });
    return { loan, main, other, plain: loan.extra ? plan({ ...loan, extra: 0 }) : null, real: form.kind === "flat" ? rateFor(loan.amount, main.total / months, months) : 0 };
  }, [form, c]);

  const when = (n: number) => {
    const m = monthOf(form.first, n);
    return `${MONTHS[m.month - 1]} ${m.year}`;
  };
  const dated = /^\d{4}-\d\d/.test(form.first);

  const save = (rows: Row[]) => {
    const p = (n: number) => (n / 10 ** c.digits).toFixed(c.digits);
    const csv = toCsv([["Payment number", ...(dated ? ["Month"] : []), "Payment", "Loan paid off", "Interest", "Still owed"], ...rows.map((r) => [r.n, ...(dated ? [when(r.n)] : []), p(r.payment), p(r.principal), p(r.interest), p(r.balance)])]);
    downloadBlob(new Blob([csv], { type: "text/csv" }), "loan-schedule.csv");
  };

  const years = result.main ? byYear(result.main.rows) : [];
  const rows = view === "year" ? years : (result.main?.rows ?? []);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 space-y-4" aria-label="Your loan">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount borrowed" value={form.amount} onChange={(amount) => set({ amount })} inputMode="decimal" autoComplete="off" maxLength={24} />
            <Select label="Currency" value={form.currency} onChange={(currency) => set({ currency })} options={currencyOptions} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Interest rate (%)" value={form.rate} onChange={(rate) => set({ rate })} inputMode="decimal" autoComplete="off" maxLength={10} />
            <Select label="The rate is" value={form.per} onChange={(per) => set({ per })} options={[{ value: "year", label: "per year" }, { value: "month", label: "per month" }]} />
            <Field label="Length" value={form.term} onChange={(term) => set({ term })} inputMode="numeric" autoComplete="off" maxLength={4} />
            <Select label="In" value={form.unit} onChange={(unit) => set({ unit })} options={[{ value: "months", label: "months" }, { value: "years", label: "years" }]} />
          </div>
          <div>
            <span className="field-label">How interest is charged</span>
            <Segmented label="How interest is charged" value={form.kind} onChange={(kind) => set({ kind })} options={[{ value: "reducing", label: "Reducing balance" }, { value: "flat", label: "Flat rate" }]} />
            <p className="mt-2 text-xs text-subtle">{form.kind === "flat" ? "Interest on the full amount every month, even after you've paid part of it back." : "Interest only on what you still owe. Most bank loans and mortgages work this way."}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {form.kind === "reducing" && <Field label="Extra each month (optional)" value={form.extra} onChange={(extra) => set({ extra })} inputMode="decimal" autoComplete="off" maxLength={24} />}
            <div>
              <label className="field-label" htmlFor="loan-first">First payment (optional)</label>
              <input id="loan-first" type="date" className="input" value={form.first} onChange={(e) => set({ first: e.target.value })} />
            </div>
          </div>
        </section>

        <section className="min-w-0" aria-label="Result">
          {result.main ? (
            <div className="card space-y-4 p-4 sm:p-5" role="status">
              <div>
                <p className="font-semibold">Monthly payment{result.loan.extra > 0 && ", without the extra"}</p>
                <p className="text-4xl font-bold break-words sm:text-5xl">{money(result.main.payment, c)}</p>
              </div>
              <dl className="grid gap-x-4 sm:grid-cols-2 gap-y-3 text-sm">
                {(
                  [
                    ["Total interest", money(result.main.interest, c)],
                    ["Total to pay back", money(result.main.total, c)],
                    ["Paid off in", span(result.main.rows.length)],
                    ...(dated ? [["Last payment", when(result.main.rows.length)]] : []),
                  ] as [string, string][]
                ).map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-lg font-bold break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
                  <span style={{ width: `${(result.loan.amount / result.main.total) * 100}%`, backgroundColor: TWO[0], marginRight: result.main.interest ? 2 : 0 }} />
                  <span className="flex-1" style={{ backgroundColor: TWO[1] }} />
                </div>
                <p className="mt-2 text-sm">Interest is {percent((result.main.interest / result.main.total) * 100)} of everything you pay.</p>
              </div>
              {result.plain && (
                <p className="rounded-lg border-2 border-ink bg-yellow px-3 py-2 text-sm text-[#111]">
                  The extra {money(result.loan.extra, c)} a month saves {money(result.plain.interest - result.main.interest, c)} in interest
                  {result.plain.rows.length > result.main.rows.length && ` and ends the loan ${span(result.plain.rows.length - result.main.rows.length)} sooner`}.
                </p>
              )}
              {form.kind === "flat" && result.main.interest > 0 && (
                <p className="rounded-lg border-2 border-ink bg-yellow px-3 py-2 text-sm text-[#111]">
                  This costs the same as a reducing-balance loan at about <strong>{percent(result.real)} a month</strong>, or {percent(result.real * 12)} a year. At the rate you entered, a reducing-balance loan would cost {money(result.other.interest, c)} in interest.
                </p>
              )}
            </div>
          ) : (
            <p className="card p-5 font-semibold" role="status">{result.error}</p>
          )}
        </section>
      </div>

      {result.main && (
        <>
          {years.length > 1 && <YearChart title="What you pay each year" names={["off the loan", "interest"]} total="in all" bars={years.map((y) => ({ year: y.n, a: y.principal, b: y.interest }))} show={(n) => money(n, c, true)} axis={(n) => short(n, c)} />}
          <section aria-labelledby="schedule" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="schedule" className="text-lg font-bold">Repayment schedule</h2>
              <div className="flex flex-wrap items-center gap-3">
                {years.length > 1 && <Segmented label="Show" value={view} onChange={setView} options={[{ value: "month", label: "Monthly" }, { value: "year", label: "Yearly" }]} />}
                <button type="button" className="btn" onClick={() => save(result.main.rows)}>
                  <Icon d={icons.download} /> Download CSV
                </button>
              </div>
            </div>
            <div className="card max-h-[28rem] overflow-auto" tabIndex={0} role="region" aria-labelledby="schedule">
              <table className="w-full text-right text-sm tabular-nums">
                <thead className="sticky top-0 bg-ink text-bg">
                  <tr>
                    {[view === "year" ? "Year" : dated ? "Month" : "No.", "Payment", "Off the loan", "Interest", "Still owed"].map((h, i) => (
                      <th key={h} scope="col" className={`px-3 py-2 whitespace-nowrap ${i ? "" : "text-left"}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.n}>
                      <th scope="row" className="px-3 py-1.5 text-left font-semibold whitespace-nowrap">{dated && view === "month" ? when(r.n) : r.n}</th>
                      {[r.payment, r.principal, r.interest, r.balance].map((v, i) => (
                        <td key={i} className="px-3 py-1.5 whitespace-nowrap">{money(v, c)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-muted">This is an estimate. Lenders can round differently, count days instead of months, and add fees or insurance. Ask yours for the full schedule before you sign.</p>
          </section>
        </>
      )}
    </div>
  );
}
