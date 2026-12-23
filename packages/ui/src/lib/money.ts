// Currencies and number reading for the calculators. Amounts are whole numbers of the smallest unit (kobo, cents).
export const currencies = [
  { code: "NGN", symbol: "₦", name: "Nigerian naira", digits: 2 },
  { code: "USD", symbol: "$", name: "US dollar", digits: 2 },
  { code: "GBP", symbol: "£", name: "British pound", digits: 2 },
  { code: "EUR", symbol: "€", name: "Euro", digits: 2 },
  { code: "GHS", symbol: "GH₵", name: "Ghanaian cedi", digits: 2 },
  { code: "KES", symbol: "KSh ", name: "Kenyan shilling", digits: 2 },
  { code: "ZAR", symbol: "R ", name: "South African rand", digits: 2 },
  { code: "INR", symbol: "₹", name: "Indian rupee", digits: 2 },
  { code: "CAD", symbol: "C$", name: "Canadian dollar", digits: 2 },
  { code: "AUD", symbol: "A$", name: "Australian dollar", digits: 2 },
  { code: "XOF", symbol: "CFA ", name: "West African CFA franc", digits: 0 },
  { code: "XAF", symbol: "FCFA ", name: "Central African CFA franc", digits: 0 },
  { code: "", symbol: "", name: "No symbol", digits: 2 },
] as const;
export type Currency = (typeof currencies)[number];
export const getCurrency = (code: string): Currency => currencies.find((c) => c.code === code) ?? currencies[0];
export const currencyOptions = currencies.map((c) => ({ value: c.code as string, label: c.code ? `${c.code}, ${c.name}` : c.name }));

/** "₦1,250,000.50" to 1250000.5. Null for words, minus signs and commas in odd places such as "12,5". */
export function readAmount(text: string): number | null {
  const t = text.replace(/[\s\u00a0₦$£€₵₹]/g, "");
  if (!/^(\d+|\d{1,3}(,\d{2,3})*,\d{3})?(\.\d*)?$/.test(t) || !/\d/.test(t)) return null;
  return Number(t.replaceAll(",", ""));
}

/** "18.5%" or "18,5" to 18.5. */
export function readRate(text: string): number | null {
  const t = text.replace(/[\s%]/g, "").replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

export const toMinor = (n: number, c: Currency) => Math.round(n * 10 ** c.digits);

/** Minor units as people write them. `whole` leaves out the decimals. */
export function money(minor: number, c: Currency, whole = false): string {
  const digits = whole ? 0 : c.digits;
  return `${minor < 0 ? "-" : ""}${c.symbol}${(Math.abs(minor) / 10 ** c.digits).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** For the sides of a chart: ₦1.5M. */
export function short(minor: number, c: Currency): string {
  const n = minor / 10 ** c.digits;
  const [by, unit] = n >= 1e15 ? [1, ""] : n >= 1e12 ? [1e12, "T"] : n >= 1e9 ? [1e9, "B"] : n >= 1e6 ? [1e6, "M"] : n >= 1e4 ? [1e3, "K"] : [1, ""];
  return `${c.symbol}${n >= 1e15 ? n.toExponential(1) : (n / by).toLocaleString("en-US", { maximumFractionDigits: 2 })}${unit}`;
}

/** Rows to a CSV file. Amounts are plain numbers, so spreadsheets can add them up. */
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.join(",")).join("\r\n") + "\r\n";
