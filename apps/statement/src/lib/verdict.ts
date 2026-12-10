// How far a converted statement can be trusted, in words.
import type { Section } from "./parse.ts";

export type Verdict = { tone: "good" | "bad" | "plain"; title: string; body: string };

export function verdict(sections: Section[]): Verdict {
  const bad = sections.reduce((n, s) => n + s.mismatches, 0);
  // The first row of a table has nothing before it to check against.
  const gaps = sections.some((s) => s.txns.filter((t) => t.check === "unchecked").length > 1);
  const differ = sections.some((s) => s.totals === "differ");
  const match = sections.every((s) => s.totals === "match");
  if (bad) return { tone: "bad", title: `${bad} ${bad === 1 ? "row needs" : "rows need"} checking`, body: "The balance doesn't follow from the row before. These rows are marked below and in the file." };
  if (differ) return { tone: "bad", title: "The totals don't match your statement", body: "Your bank's summary shows different figures, so a row may be missing or misread. Compare before you use the file." };
  if (match)
    return {
      tone: "good",
      title: "Everything adds up",
      body: gaps ? "Money in and money out match the totals your bank printed. There's no running balance to check row by row." : "The running balance is right and the totals match the ones your bank printed.",
    };
  if (gaps) return { tone: "plain", title: "Compare the totals with your statement", body: "Some rows have no running balance, so we can't check them for you." };
  return { tone: "good", title: "The running balance adds up", body: "Make sure the opening and closing balances match your statement too." };
}

export const toneClass = { good: "text-success", bad: "text-danger", plain: "text-fg" } as const;
