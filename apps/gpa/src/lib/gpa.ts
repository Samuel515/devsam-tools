// Grade point averages. Points and units are kept as whole hundredths, so adding them up never drifts.
// 5.0 scale and degree bands: National Universities Commission (NUC) curriculum documents, the CCMAS.
// 4.0 scale: the plus and minus points most US registrars use.

export type ScaleId = "ng" | "us";
export type Grade = { grade: string; note: string; points: number };
export type Course = { id: string; name: string; units: string; grade: string };
export type Semester = { id: string; name: string; courses: Course[] };
/** `points` holds changed grade points as typed, by scale and grade. */
export type Record_ = { scale: ScaleId; points: Record<ScaleId, Record<string, string>>; semesters: Semester[]; oldGpa: string; oldUnits: string; target: string; nextUnits: string };

export const scales: Record<ScaleId, { name: string; top: number; grades: Grade[] }> = {
  ng: {
    name: "Nigeria, 5.0",
    top: 500,
    grades: [
      { grade: "A", note: "70 to 100", points: 500 },
      { grade: "B", note: "60 to 69", points: 400 },
      { grade: "C", note: "50 to 59", points: 300 },
      { grade: "D", note: "45 to 49", points: 200 },
      { grade: "E", note: "40 to 44", points: 100 },
      { grade: "F", note: "below 40", points: 0 },
    ],
  },
  us: {
    name: "US, 4.0",
    top: 400,
    grades: ([["A+", 400], ["A", 400], ["A-", 370], ["B+", 330], ["B", 300], ["B-", 270], ["C+", 230], ["C", 200], ["C-", 170], ["D+", 130], ["D", 100], ["D-", 70], ["F", 0]] as const).map(([grade, points]) => ({ grade, note: "", points })),
  },
};

export const classes = [
  { from: 450, name: "First Class" },
  { from: 350, name: "Second Class Upper (2:1)" },
  { from: 240, name: "Second Class Lower (2:2)" },
  { from: 150, name: "Third Class" },
  { from: 100, name: "Pass" },
];

/** "3" → 300, "1.5" → 150. Null for anything else, so a typing mistake is never counted. */
export function hundredths(text: string): number | null {
  const m = text.trim().replace(",", ".").match(/^(\d{1,4})(?:\.(\d{1,2}))?$/);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) : null;
}
export const show = (n: number) => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, "0")}`;
/** Units without needless zeros: 300 → "3", 150 → "1.5". */
export const showUnits = (n: number) => String(n / 100);

/** Points for each grade, with any changes the person made. */
export function gradePoints(r: Pick<Record_, "scale" | "points">): Map<string, number> {
  return new Map(scales[r.scale].grades.map((g) => [g.grade, hundredths(r.points[r.scale][g.grade] ?? "") ?? g.points]));
}
export const isChanged = (r: Pick<Record_, "scale" | "points">) => {
  const now = gradePoints(r);
  return scales[r.scale].grades.some((g) => now.get(g.grade) !== g.points);
};

/** `points` is grade points times units, in ten-thousandths. `units` is in hundredths. */
export type Sum = { points: number; units: number };
const plus = (a: Sum, b: Sum): Sum => ({ points: a.points + b.points, units: a.units + b.units });
/** The average in hundredths, rounded half up. Null when there's nothing to average. */
export const average = (s: Sum): number | null => (s.units ? Math.floor((2 * s.points + s.units) / (2 * s.units)) : null);

export type Issue = { course: string; why: "units" | "grade" };
export type Result = { semesters: { sum: Sum; soFar: Sum }[]; total: Sum; before: Sum; badBefore: boolean; issues: Issue[] };

export function work(r: Record_): Result {
  const points = gradePoints(r);
  const issues: Issue[] = [];
  const gpa = hundredths(r.oldGpa), units = hundredths(r.oldUnits);
  const typed = !!(r.oldGpa.trim() || r.oldUnits.trim());
  const good = gpa !== null && units !== null && units > 0 && gpa <= top(r);
  const before: Sum = typed && good ? { points: gpa * units, units } : { points: 0, units: 0 };
  let soFar = before;
  const semesters = r.semesters.map((s) => {
    let sum: Sum = { points: 0, units: 0 };
    for (const [i, c] of s.courses.entries()) {
      if (!c.name.trim() && !c.units.trim() && !c.grade) continue;
      const u = hundredths(c.units), p = points.get(c.grade);
      const course = c.name.trim() || `${s.name.trim() || "Semester"}, course ${i + 1}`;
      if (!u) issues.push({ course, why: "units" });
      else if (p === undefined) issues.push({ course, why: "grade" });
      else sum = plus(sum, { points: p * u, units: u });
    }
    soFar = plus(soFar, sum);
    return { sum, soFar };
  });
  return { semesters, total: soFar, before, badBefore: typed && !good, issues };
}

/** The highest grade point in use. */
export const top = (r: Pick<Record_, "scale" | "points">) => Math.max(...gradePoints(r).values());

/** The class of degree from the exact average. `rounded` is set when rounding to two decimals would give a higher class. */
export function degree(s: Sum): { name: string; rounded?: string } | null {
  const avg = average(s);
  if (avg === null) return null;
  const find = (ok: (from: number) => boolean) => classes.find((c) => ok(c.from))?.name ?? "Below 1.00";
  const name = find((from) => s.points >= from * s.units), other = find((from) => avg >= from);
  return other === name ? { name } : { name, rounded: other };
}

/** The average needed over the next units to reach a target, rounded up so it's always enough. */
export function needed(s: Sum, target: number, next: number, most: number): { average: number; how: "done" | "yes" | "no" } | null {
  if (!next) return null;
  const short = target * (s.units + next) - s.points;
  const avg = Math.max(0, Math.ceil(short / next));
  return { average: avg, how: short <= 0 ? "done" : avg > most ? "no" : "yes" };
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const blankCourse = (): Course => ({ id: uid(), name: "", units: "", grade: "" });
export const blankSemester = (n: number): Semester => ({ id: uid(), name: `Semester ${n}`, courses: Array.from({ length: 5 }, blankCourse) });
export const empty = (): Record_ => ({ scale: "ng", points: { ng: {}, us: {} }, semesters: [blankSemester(1)], oldGpa: "", oldUnits: "", target: "", nextUnits: "" });

export function summary(r: Record_): string {
  const w = work(r);
  const out: string[] = [];
  if (w.before.units) out.push(`Earlier: ${show(average(w.before)!)} over ${showUnits(w.before.units)} units`);
  r.semesters.forEach((s, i) => {
    const g = average(w.semesters[i]!.sum);
    if (g !== null) out.push(`${s.name.trim() || `Semester ${i + 1}`}: GPA ${show(g)}, ${showUnits(w.semesters[i]!.sum.units)} units`);
  });
  const all = average(w.total);
  if (all !== null) out.push(`CGPA: ${show(all)} (${scales[r.scale].name} scale), ${showUnits(w.total.units)} units`);
  return out.join("\n");
}
