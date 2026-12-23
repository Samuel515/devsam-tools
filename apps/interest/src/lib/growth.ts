// Savings that grow with compound interest, worked out month by month.
export type Plan = {
  /** Already saved. Amounts can be in any unit, as long as it's the same one. */
  start: number;
  deposit: number;
  every: "month" | "year";
  /** When in the month or year the deposit goes in. */
  when: "end" | "start";
  /** Percent for a year. */
  rate: number;
  /** How many times a year interest is added: 1, 2, 4, 12 or 365. */
  times: number;
  years: number;
};
export type Year = { year: number; paid: number; interest: number; balance: number };

/** What 1 becomes in a month. Months between two interest dates get their share, so any deposit can go with any interest. */
const monthly = (rate: number, times: number) => (1 + rate / 100 / times) ** (times / 12);

export function grow(p: Plan): Year[] {
  const g = monthly(p.rate, p.times);
  const out: Year[] = [{ year: 0, paid: p.start, interest: 0, balance: p.start }];
  let balance = p.start;
  let paid = p.start;
  for (let m = 1; m <= p.years * 12; m++) {
    const due = p.every === "month" || (p.when === "start" ? m % 12 === 1 : m % 12 === 0);
    if (due && p.when === "start") balance += p.deposit;
    balance *= g;
    if (due && p.when === "end") balance += p.deposit;
    if (due) paid += p.deposit;
    if (m % 12 === 0) out.push({ year: m / 12, paid, interest: balance - paid, balance });
  }
  return out;
}

/** The deposit that reaches `target`. Zero if the starting amount gets there alone. */
export function depositFor(target: number, p: Plan): number {
  const alone = grow({ ...p, deposit: 0 }).at(-1)!.balance;
  const each = grow({ ...p, start: 0, deposit: 1 }).at(-1)!.balance;
  return Math.max(0, (target - alone) / each);
}

/** The rate for a whole year with interest on interest, in percent. */
export const yearly = (rate: number, times: number) => (monthly(rate, times) ** 12 - 1) * 100;

/** What an amount will buy after some years of rising prices, in today's money. */
export const today = (amount: number, inflation: number, years: number) => amount / (1 + inflation / 100) ** years;
