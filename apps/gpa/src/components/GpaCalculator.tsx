import { useMemo, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Field, Group } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useCopy, useStored } from "@devsam/ui/react/ui";
import { average, blankCourse, blankSemester, degree, empty, hundredths, isChanged, needed, scales, show, showUnits, summary, top, uid, work, type Course, type Record_, type ScaleId } from "../lib/gpa";

const count = (hundreds: number, one: string) => `${showUnits(hundreds)} ${hundreds === 100 ? one : `${one}s`}`;

export default function GpaCalculator() {
  const [stored, setStored] = useStored<Record_>("devsam-gpa", empty());
  const r = useMemo<Record_>(() => {
    const x = { ...empty(), ...stored };
    return { ...x, scale: scales[x.scale] ? x.scale : "ng", points: { ng: { ...x.points?.ng }, us: { ...x.points?.us } } };
  }, [stored]);
  const set = (patch: Partial<Record_>) => setStored((x) => ({ ...empty(), ...x, ...patch }));
  const [ask, setAsk] = useState(false);
  const { copied, copy } = useCopy();

  const scale = scales[r.scale], us = r.scale === "us", unit = us ? "credit" : "unit", Units = us ? "Credits" : "Units";
  const w = useMemo(() => work(r), [r]);
  const cgpa = average(w.total), changed = isChanged(r), most = top(r);
  const cls = us || changed ? null : degree(w.total);
  const setSemester = (id: string, patch: (s: Record_["semesters"][number]) => Record_["semesters"][number]) => set({ semesters: r.semesters.map((s) => (s.id === id ? patch(s) : s)) });
  const setCourse = (sid: string, cid: string, patch: Partial<Course>) => setSemester(sid, (s) => ({ ...s, courses: s.courses.map((c) => (c.id === cid ? { ...c, ...patch } : c)) }));

  const target = hundredths(r.target), next = hundredths(r.nextUnits);
  const goal = target !== null && next && target <= most ? needed(w.total, target, next, most) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="min-w-0 space-y-4">
        <Segmented<ScaleId>
          label="Grading scale"
          value={r.scale}
          // Letters such as A- exist only on one scale, so a grade that isn't on the new one is cleared.
          onChange={(id) => set({ scale: id, semesters: r.semesters.map((s) => ({ ...s, courses: s.courses.map((c) => (scales[id].grades.some((g) => g.grade === c.grade) ? c : { ...c, grade: "" })) })) })}
          options={[{ value: "ng", label: "Nigeria, 5.0" }, { value: "us", label: "US, 4.0" }]}
        />
        {r.semesters.map((s, si) => {
          const g = average(w.semesters[si]!.sum), name = s.name.trim() || `Semester ${si + 1}`;
          return (
            <section key={s.id} className="card p-3 sm:p-4" aria-label={name}>
              <div className="mb-3 flex items-center gap-2">
                <input className="input min-w-0 flex-1 font-bold" value={s.name} onChange={(e) => setSemester(s.id, (x) => ({ ...x, name: e.target.value }))} aria-label={`Name of semester ${si + 1}`} maxLength={60} />
                <span className="shrink-0 text-sm font-bold">{g === null ? "" : `GPA ${show(g)}`}</span>
                {r.semesters.length > 1 && (
                  <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => set({ semesters: r.semesters.filter((x) => x.id !== s.id) })} aria-label={`Remove ${name}`}>
                    <Icon d={icons.trash} />
                  </button>
                )}
              </div>
              <div className="mb-1 grid grid-cols-[minmax(0,1fr)_3rem_4.25rem_1.75rem] sm:grid-cols-[minmax(0,1fr)_3.75rem_5.25rem_2rem] gap-1.5 text-xs sm:gap-2 font-semibold text-subtle" aria-hidden="true">
                <span>Course</span>
                <span>{Units}</span>
                <span>Grade</span>
              </div>
              <ul className="space-y-2">
                {s.courses.map((c, ci) => {
                  const label = c.name.trim() || `course ${ci + 1}`;
                  return (
                    <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_3rem_4.25rem_1.75rem] sm:grid-cols-[minmax(0,1fr)_3.75rem_5.25rem_2rem] items-center gap-1.5 sm:gap-2">
                      <input className="input min-w-0 max-sm:!px-2" value={c.name} onChange={(e) => setCourse(s.id, c.id, { name: e.target.value })} aria-label={`Name of course ${ci + 1}, ${name}`} placeholder={us ? "BIO 110" : "MTH 101"} maxLength={80} />
                      <input className="input min-w-0 !px-2 text-center" inputMode="decimal" value={c.units} onChange={(e) => setCourse(s.id, c.id, { units: e.target.value })} aria-label={`${Units} for ${label}, ${name}`} placeholder="3" maxLength={6} />
                      <select className="select min-w-0 !pl-2 max-sm:!pr-6" value={c.grade} onChange={(e) => setCourse(s.id, c.id, { grade: e.target.value })} aria-label={`Grade for ${label}, ${name}`}>
                        <option value="">–</option>
                        {scale.grades.map((x) => (
                          <option key={x.grade} value={x.grade}>
                            {x.grade}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="btn btn-ghost btn-sm btn-icon !size-7 sm:!size-8" onClick={() => setSemester(s.id, (x) => ({ ...x, courses: x.courses.filter((y) => y.id !== c.id) }))} aria-label={`Remove ${label}, ${name}`}>
                        <Icon d={icons.close} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="btn btn-sm mt-3" onClick={() => setSemester(s.id, (x) => ({ ...x, courses: [...x.courses, blankCourse()] }))}>
                <Icon d={icons.plus} /> Add a course
              </button>
            </section>
          );
        })}
        <button type="button" className="btn" onClick={() => set({ semesters: [...r.semesters, { ...blankSemester(r.semesters.length + 1), id: uid() }] })}>
          <Icon d={icons.plus} /> Add a semester
        </button>
        <Group title="Earlier semesters" note="optional" open={!!(r.oldGpa || r.oldUnits)}>
          <p className="text-sm">Already have a {us ? "cumulative GPA" : "CGPA"}? Enter it here instead of typing every old course.</p>
          <div className="grid grid-cols-2 gap-4">
            <Field label={us ? "Cumulative GPA so far" : "CGPA so far"} inputMode="decimal" value={r.oldGpa} onChange={(oldGpa) => set({ oldGpa })} placeholder={us ? "3.20" : "3.85"} maxLength={6} />
            <Field label={`${Units} so far`} inputMode="decimal" value={r.oldUnits} onChange={(oldUnits) => set({ oldUnits })} placeholder="48" maxLength={7} />
          </div>
          {w.badBefore && (
            <p className="text-sm font-semibold text-danger" role="alert">
              This isn't counted yet. Enter both numbers, with a {us ? "GPA" : "CGPA"} of {show(most)} or less.
            </p>
          )}
        </Group>
        <Group title="Grade points" note={changed ? "changed" : undefined}>
          <p className="text-sm">
            {us ? "These are the points most US colleges use. Some give 4.3 for A+, or have no plus and minus." : "These follow the National Universities Commission's 5-point scale. Some schools use other marks or points."} Change any that are different in your handbook.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {scale.grades.map((g) => (
              <Field key={g.grade} label={g.note ? `${g.grade} (${g.note})` : g.grade} inputMode="decimal" value={r.points[r.scale][g.grade] ?? show(g.points)} onChange={(v) => set({ points: { ...r.points, [r.scale]: { ...r.points[r.scale], [g.grade]: v } } })} maxLength={5} />
            ))}
          </div>
          <button type="button" className="btn btn-sm" disabled={!Object.keys(r.points[r.scale]).length} onClick={() => set({ points: { ...r.points, [r.scale]: {} } })}>
            Put back the usual points
          </button>
        </Group>
      </div>

      <div className="min-w-0">
        <div className="space-y-4 lg:sticky lg:top-20">
          <div className="card p-4 sm:p-5" role="status">
            <p className="label">{us ? "Cumulative GPA" : "CGPA"}</p>
            <p className="font-display text-6xl tabular-nums">{cgpa === null ? "0.00" : show(cgpa)}</p>
            <p className="text-sm font-semibold">{cgpa === null ? `Enter ${unit}s and a grade for each course.` : `${count(w.total.units, unit)}, out of ${show(most)}`}</p>
            {cls && <p className="mt-3 text-lg font-bold">{cls.name}</p>}
            {cls?.rounded && <p className="mt-1 text-sm">The exact figure is just under {show(cgpa!)}, so it isn't {cls.rounded} here. Ask your school how it rounds.</p>}
            {!us && changed && cgpa !== null && <p className="mt-3 text-sm">You changed the grade points, so no class of degree is shown.</p>}
          </div>
          {w.issues.length > 0 && (
            <div className="text-sm font-semibold" role="status">
              <p>Not counted yet:</p>
              <ul className="list-disc pl-5">
                {w.issues.slice(0, 5).map((x, i) => (
                  <li key={i}>
                    {x.course} needs {x.why === "units" ? `a number of ${unit}s above 0` : "a grade"}
                  </li>
                ))}
                {w.issues.length > 5 && <li>and {w.issues.length - 5} more</li>}
              </ul>
            </div>
          )}
          {w.total.units > 0 && (r.semesters.length > 1 || w.before.units > 0) && (
            <div className="card overflow-x-auto p-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-subtle">
                    <th className="pb-1 font-semibold">Semester</th>
                    <th className="pb-1 text-right font-semibold">{Units}</th>
                    <th className="pb-1 text-right font-semibold">GPA</th>
                    <th className="pb-1 text-right font-semibold">So far</th>
                  </tr>
                </thead>
                <tbody>
                  {w.before.units > 0 && (
                    <tr>
                      <td className="py-1">Earlier</td>
                      <td className="text-right tabular-nums">{showUnits(w.before.units)}</td>
                      <td className="text-right tabular-nums">{show(average(w.before)!)}</td>
                      <td className="text-right tabular-nums">{show(average(w.before)!)}</td>
                    </tr>
                  )}
                  {r.semesters.map((s, i) => {
                    const x = w.semesters[i]!;
                    return (
                      x.sum.units > 0 && (
                        <tr key={s.id}>
                          <td className="max-w-32 truncate py-1">{s.name.trim() || `Semester ${i + 1}`}</td>
                          <td className="text-right tabular-nums">{showUnits(x.sum.units)}</td>
                          <td className="text-right font-bold tabular-nums">{show(average(x.sum)!)}</td>
                          <td className="text-right tabular-nums">{show(average(x.soFar)!)}</td>
                        </tr>
                      )
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Group title="Reach a target" open>
            <div className="grid grid-cols-2 gap-4">
              <Field label={us ? "GPA you want" : "CGPA you want"} inputMode="decimal" value={r.target} onChange={(t) => set({ target: t })} placeholder={us ? "3.50" : "4.50"} maxLength={5} />
              <Field label={`${Units} still to take`} inputMode="decimal" value={r.nextUnits} onChange={(nextUnits) => set({ nextUnits })} placeholder="20" maxLength={6} />
            </div>
            <p className="text-sm font-semibold" role="status">
              {target !== null && target > most
                ? `The highest on this scale is ${show(most)}.`
                : !goal
                  ? "Enter both to see the average you need."
                  : goal.how === "done"
                    ? `You'd still have ${show(target!)} or more, whatever you score.`
                    : goal.how === "no"
                      ? `Not possible in ${count(next!, unit)}. Even the best grade in everything isn't enough.`
                      : `You need an average of ${show(goal.average)} or more over the next ${count(next!, unit)}.`}
            </p>
          </Group>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" disabled={cgpa === null} onClick={() => void copy(summary(r))}>
              <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy results"}
            </button>
            <button type="button" className="btn" onClick={() => setAsk(true)}>
              Clear everything
            </button>
          </div>
        </div>
      </div>
      <ConfirmDialog open={ask} title="Clear everything?" confirmLabel="Clear" destructive onConfirm={() => { setStored({ ...empty(), scale: r.scale }); setAsk(false); }} onCancel={() => setAsk(false)}>
        This removes your courses, grades and changed points from this browser.
      </ConfirmDialog>
    </div>
  );
}
