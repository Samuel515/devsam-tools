// Loan sums in whole minor units (kobo, cents). The last payment takes up the rounding, so the parts always add up.
/** With these limits every sum stays exact: 100 thousand million, 100% a month and 50 years. */
export const LIMIT = { amount: 1e11, monthly: 100, months: 600 };

export type Kind = "reducing" | "flat";
export type Loan = {
  /** Minor units. */
  amount: number;
  /** Percent for one month. */
  monthly: number;
  months: number;
  kind: Kind;
  /** Extra paid every month, in minor units. Reducing balance only. */
  extra: number;
};
export type Row = { n: number; payment: number; principal: number; interest: number; balance: number };
export type Result = { payment: number; rows: Row[]; interest: number; total: number };

/** The equal payment that clears the loan in the set number of months, before rounding. */
export function levelPayment(amount: number, monthly: number, months: number): number {
  const r = monthly / 100;
  // expm1 and log1p keep very small rates accurate.
  return r === 0 ? amount / months : (amount * r) / -Math.expm1(-months * Math.log1p(r));
}

export function plan({ amount, monthly, months, kind, extra }: Loan): Result {
  const rows: Row[] = [];
  let payment: number;
  if (kind === "flat") {
    const fee = Math.round(amount * (monthly / 100) * months);
    const upTo = (sum: number, n: number) => (n === months ? sum : Math.round((sum / months) * n));
    for (let n = 1; n <= months; n++) {
      const principal = upTo(amount, n) - upTo(amount, n - 1);
      const interest = upTo(fee, n) - upTo(fee, n - 1);
      rows.push({ n, payment: principal + interest, principal, interest, balance: amount - upTo(amount, n) });
    }
    payment = Math.round((amount + fee) / months);
  } else {
    payment = Math.round(levelPayment(amount, monthly, months));
    for (let n = 1, left = amount; left > 0; n++) {
      const interest = Math.round(left * (monthly / 100));
      const paid = n >= months ? left + interest : Math.min(payment + extra, left + interest);
      left -= paid - interest;
      rows.push({ n, payment: paid, principal: paid - interest, interest, balance: left });
    }
  }
  const interest = rows.reduce((s, r) => s + r.interest, 0);
  return { payment, rows, interest, total: amount + interest };
}

/** The monthly reducing-balance rate, in percent, that gives this payment. Shows what a flat rate really costs. */
export function rateFor(amount: number, payment: number, months: number): number {
  if (payment * months <= amount) return 0;
  let low = 0;
  let high = 100;
  while (levelPayment(amount, high, months) < payment) high *= 2;
  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    if (levelPayment(amount, mid, months) < payment) low = mid;
    else high = mid;
  }
  return high;
}

/** Twelve payments to a row. */
export function byYear(rows: Row[]): Row[] {
  const out: Row[] = [];
  for (const r of rows) {
    const n = Math.ceil(r.n / 12);
    const y = out[n - 1];
    if (!y) out.push({ ...r, n });
    else {
      y.payment += r.payment;
      y.principal += r.principal;
      y.interest += r.interest;
      y.balance = r.balance;
    }
  }
  return out;
}

/** The month of payment `n` when the first one is in `first` ("2027-03"). */
export function monthOf(first: string, n: number): { year: number; month: number } {
  const [y, m] = first.split("-").map(Number) as [number, number];
  const at = y * 12 + m - 1 + n - 1;
  return { year: Math.floor(at / 12), month: (at % 12) + 1 };
}
