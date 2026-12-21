// Receipt data and sums. Money is kept in the currency's smallest unit (kobo, cents), so totals are exact.
export type Item = { id: string; name: string; qty: string; price: string };

export type Receipt = {
  business: string;
  address: string;
  phone: string;
  /** Small PNG or JPG as a data URL. */
  logo: string;
  customer: string;
  number: string;
  /** yyyy-mm-dd */
  date: string;
  method: string;
  items: Item[];
  discount: string;
  discountType: "amount" | "percent";
  taxName: string;
  tax: string;
  delivery: string;
  /** Empty means paid in full. */
  paid: string;
  note: string;
  currency: string;
};

export const currencies: { code: string; symbol: string; name: string; digits: number }[] = [
  { code: "NGN", symbol: "₦", name: "Nigerian naira", digits: 2 },
  { code: "USD", symbol: "$", name: "US dollar", digits: 2 },
  { code: "GBP", symbol: "£", name: "British pound", digits: 2 },
  { code: "EUR", symbol: "€", name: "Euro", digits: 2 },
  { code: "GHS", symbol: "GH₵", name: "Ghanaian cedi", digits: 2 },
  { code: "KES", symbol: "KSh ", name: "Kenyan shilling", digits: 2 },
  { code: "ZAR", symbol: "R ", name: "South African rand", digits: 2 },
  { code: "XOF", symbol: "CFA ", name: "West African CFA franc", digits: 0 },
  { code: "XAF", symbol: "FCFA ", name: "Central African CFA franc", digits: 0 },
];
export const getCurrency = (code: string) => currencies.find((c) => c.code === code) ?? currencies[0]!;

export const emptyReceipt: Receipt = {
  business: "", address: "", phone: "", logo: "", customer: "", number: "001", date: "", method: "Bank transfer",
  items: [{ id: "i1", name: "", qty: "1", price: "" }],
  discount: "", discountType: "amount", taxName: "VAT", tax: "", delivery: "", paid: "", note: "Thank you for your business.", currency: "NGN",
};

export const sampleReceipt: Receipt = {
  ...emptyReceipt,
  business: "Example Fabrics", address: "12 Sample Street, Aba", phone: "0800 000 0000", customer: "Ngozi A.",
  items: [
    { id: "i1", name: "Ankara fabric (6 yards)", qty: "2", price: "12500" },
    { id: "i2", name: "Plain lace (5 yards)", qty: "1", price: "28000" },
    { id: "i3", name: "Lining, per yard", qty: "3.5", price: "900" },
  ],
  discount: "1500", delivery: "2000",
};

/** Splits typed text into a whole number and its decimal places, so sums never use floating point. */
function decimal(s: string): { n: bigint; scale: number } | null {
  const t = s.replace(/[\s,]/g, "");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const [a = "", b = ""] = t.split(".");
  return { n: BigInt((a || "0") + b), scale: b.length };
}
/** Divides, rounding halves up. */
const divide = (n: bigint, d: bigint) => (n * 2n + d) / (d * 2n);
const ten = (n: number) => 10n ** BigInt(n);

/** True for "12,500.50"; false for words, minus signs and empty text. */
export const isNumber = (s: string) => decimal(s) !== null;

/** Text to minor units, rounded to the currency's decimals. Null if it isn't a number. */
export function toMinor(s: string, digits: number): bigint | null {
  const d = decimal(s);
  return d && divide(d.n * ten(digits), ten(d.scale));
}

/** Quantity × price in minor units, rounded once. */
export function lineTotal(i: Pick<Item, "qty" | "price">, digits: number): bigint | null {
  const q = decimal(i.qty), p = decimal(i.price);
  return q && p && divide(q.n * p.n * ten(digits), ten(q.scale + p.scale));
}

function percentOf(amount: bigint, pct: string) {
  const d = decimal(pct);
  return d ? divide(amount * d.n, 100n * ten(d.scale)) : 0n;
}

export type Totals = { lines: { item: Item; total: bigint }[]; subtotal: bigint; discount: bigint; tax: bigint; delivery: bigint; total: bigint; paid: bigint; balance: bigint; change: bigint };

/** Tax is worked out after the discount, and delivery isn't taxed. */
export function totals(r: Receipt): Totals {
  const { digits } = getCurrency(r.currency);
  const lines = r.items.flatMap((item) => {
    const total = lineTotal(item, digits);
    return total === null || !item.name.trim() ? [] : [{ item, total }];
  });
  const subtotal = lines.reduce((n, l) => n + l.total, 0n);
  const wanted = r.discountType === "percent" ? percentOf(subtotal, r.discount) : (toMinor(r.discount, digits) ?? 0n);
  const discount = wanted > subtotal ? subtotal : wanted;
  const tax = percentOf(subtotal - discount, r.tax);
  const delivery = toMinor(r.delivery, digits) ?? 0n;
  const total = subtotal - discount + tax + delivery;
  const paid = r.paid.trim() ? (toMinor(r.paid, digits) ?? 0n) : total;
  return { lines, subtotal, discount, tax, delivery, total, paid, balance: total > paid ? total - paid : 0n, change: paid > total ? paid - total : 0n };
}

/** What still needs fixing before the receipt can be trusted. */
export function problems(r: Receipt): string[] {
  const out: string[] = [];
  const { digits } = getCurrency(r.currency);
  r.items.forEach((i, n) => {
    if (!i.name.trim() && !i.price.trim()) return;
    if (!i.name.trim()) out.push(`Item ${n + 1} needs a name.`);
    if (lineTotal(i, digits) === null) out.push(`Item ${n + 1} needs a quantity and a price in numbers.`);
  });
  for (const [k, label] of [["discount", "Discount"], ["tax", "Tax"], ["delivery", "Delivery"], ["paid", "Amount paid"]] as const)
    if (r[k].trim() && !isNumber(r[k])) out.push(`${label} must be a number.`);
  if (out.length || !r.discount.trim()) return out;
  if (r.discountType === "percent" ? toMinor(r.discount, 6)! > 100_000_000n : toMinor(r.discount, digits)! > totals(r).subtotal) out.push("The discount is more than the items cost.");
  return out;
}

const group = (whole: string) => whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export function money(minor: bigint, code: string): string {
  const c = getCurrency(code);
  const s = minor.toString().padStart(c.digits + 1, "0");
  return c.symbol + (c.digits ? `${group(s.slice(0, -c.digits))}.${s.slice(-c.digits)}` : group(s));
}

/** A unit price as typed. Extra decimals are kept, so 0.125 isn't shown as 0.13. */
export function unitPrice(typed: string, code: string): string {
  const c = getCurrency(code);
  const [a = "", b = ""] = typed.replace(/[\s,]/g, "").split(".");
  const fraction = b.replace(/0+$/, "").padEnd(c.digits, "0");
  return c.symbol + group(a.replace(/^0+(?=\d)/, "") || "0") + (fraction ? `.${fraction}` : "");
}

/** "007" -> "008", "INV-99" -> "INV-100". Adds "-2" when there's no number to raise. */
export function nextNumber(s: string): string {
  const m = s.trim().match(/^(.*?)(\d+)(\D*)$/);
  if (!m) return s.trim() ? `${s.trim()}-2` : "001";
  return m[1]! + (BigInt(m[2]!) + 1n).toString().padStart(m[2]!.length, "0") + m[3]!;
}

export function longDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)));
}
