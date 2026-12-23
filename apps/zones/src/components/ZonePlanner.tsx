import { useEffect, useId, useRef, useState } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { ics, icsUtc } from "@devsam/ui/lib/ics";
import { dateText, instant, isZone, offset, offsetText, ownZone, readWall, wall } from "@devsam/ui/lib/zones";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useCopy, useStored } from "@devsam/ui/react/ui";
import { placeOf, search, type Place } from "../lib/places";
import { changes, clock, dayName, dayText, HALF, HOUR, kind, range, same, steps, suggest, summary, type Kind } from "../lib/plan";

type Saved = { places: Place[] | null; from: number; to: number; minutes: number; twelve: boolean };
const START: Saved = { places: null, from: 9, to: 17, minutes: 60, twelve: false };
const MOST = 12;
const LOOK: Record<Kind, { name: string; cell: string }> = {
  work: { name: "Working hours", cell: "bg-[#7EE0B8] text-[#111]" },
  awake: { name: "Early or late", cell: "bg-[#FFE14D] text-[#111]" },
  night: { name: "Night", cell: "bg-sunken text-muted" },
};
const LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240, 480];
const lengthName = (m: number) => (m < 60 ? `${m} minutes` : m === 60 ? "1 hour" : `${m / 60} hours`);
const key = (p: Place) => `${p.name}|${p.zone}`;

function AddPlace({ onAdd, full }: { onAdd: (p: Place) => void; full: boolean }) {
  const [text, setText] = useState("");
  const id = useId();
  const found = search(text);
  const add = (p: Place) => {
    onAdd(p);
    setText("");
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (found[0] && !full) add(found[0]);
      }}
    >
      <label className="field-label" htmlFor={id}>Add a city or country</label>
      <input id={id} className="input" value={text} disabled={full} onChange={(e) => setText(e.target.value)} placeholder="Nairobi" autoComplete="off" />
      {full && <p className="mt-1 text-xs text-subtle">{MOST} places is the most. Remove one to add another.</p>}
      {text.trim() && !full && (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Places found">
          {found.map((p) => (
            <li key={key(p)}>
              <button type="button" className="btn btn-sm !h-auto min-h-[2.1rem] py-1 text-left whitespace-normal" onClick={() => add(p)}>
                <span><strong>{p.name}</strong> <span className="font-normal">{p.country}</span></span>
              </button>
            </li>
          ))}
          {!found.length && <li className="text-sm font-semibold" role="status">No place found. Try the largest city nearby.</li>}
        </ul>
      )}
    </form>
  );
}

export default function ZonePlanner() {
  const [saved, setSaved, loaded] = useStored<Saved>("devsam-zones", START);
  const [at, setAt] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const { copied, copy } = useCopy();
  const strip = useRef<HTMLDivElement>(null);

  // A zone saved in one browser version may be unknown in another.
  const places = (saved.places ?? []).filter((p) => isZone(p.zone));
  const home = places[0];
  const length = saved.minutes * 60_000;
  const work = { from: saved.from, to: saved.to };
  const change = (patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch }));

  useEffect(() => {
    if (!loaded) return;
    let list = places;
    if (!saved.places) {
      list = [placeOf(ownZone()), ...["London", "New York"].map((c) => search(c)[0]!)].filter((p, i, all) => all.findIndex((x) => x.zone === p.zone) === i);
      change({ places: list });
    }
    // Starts on the best time that's still to come.
    const zone = list[0]?.zone;
    if (!zone) return;
    const next = [0, 1].flatMap((d) => suggest(list, wall(zone, Date.now() + d * 24 * HOUR), length, work)).find((s) => s.at > Date.now());
    setAt(next?.at ?? Date.now());
  }, [loaded]);

  const date = home && at !== null ? wall(home.zone, at) : null;
  const hours = home && date ? steps(home.zone, date) : [];
  // Phones show part of the day. This brings the chosen time into view.
  useEffect(() => {
    const el = strip.current, cell = el?.querySelector<HTMLElement>("[data-on]");
    if (el && cell) el.scrollTo({ left: cell.offsetLeft - el.clientWidth / 2 + cell.offsetWidth / 2 });
  }, [at, home?.zone, places.length]);

  if (!loaded || saved.places === null) return <div className="min-h-[32rem]" />;

  const halves = home && date ? steps(home.zone, date, HALF) : [];
  const starts = at !== null && !halves.includes(at) ? [...halves, at].sort((a, b) => a - b) : halves;
  const best = home && date ? suggest(places, date, length, work) : [];
  const soon = at === null ? [] : changes(places, at);
  const setPlaces = (list: Place[]) => {
    change({ places: list });
    if (at === null && list[0]) setAt(Date.now());
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <AddPlace full={places.length >= MOST} onAdd={(p) => !places.some((x) => key(x) === key(p)) && setPlaces([...places, p])} />
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className="field-label" htmlFor="day">Day{home && ` in ${home.name}`}</label>
            <input
              id="day"
              type="date"
              className="input"
              min="1970-01-02"
              max="2199-12-31"
              disabled={!date}
              value={date ? dateText(date) : ""}
              onChange={(e) => {
                const d = readWall(e.target.value);
                if (d && home && date && d.y >= 1970) setAt(instant(home.zone, { ...d, h: date.h, mi: date.mi }));
              }}
            />
          </div>
          <Select label="Length" value={String(saved.minutes)} onChange={(v) => change({ minutes: Number(v) })} options={LENGTHS.map((m) => ({ value: String(m), label: lengthName(m) }))} />
          <Select label="Work starts" value={String(saved.from)} onChange={(v) => change({ from: Number(v), to: Math.max(saved.to, Number(v) + 1) })} options={Array.from({ length: 23 }, (_, h) => ({ value: String(h), label: clock({ y: 0, m: 1, d: 1, h, mi: 0 }, saved.twelve) }))} />
          <Select label="Work ends" value={String(saved.to)} onChange={(v) => change({ to: Number(v), from: Math.min(saved.from, Number(v) - 1) })} options={Array.from({ length: 24 }, (_, i) => ({ value: String(i + 1), label: i === 23 ? "Midnight" : clock({ y: 0, m: 1, d: 1, h: i + 1, mi: 0 }, saved.twelve) }))} />
        </div>
      </div>

      {!home || at === null || !date ? (
        <p className="card p-6 font-semibold" role="status">Add a place to see its hours.</p>
      ) : (
        <>
          <section className="card overflow-hidden" aria-label="Hours side by side">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink p-3">
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
                {(Object.keys(LOOK) as Kind[]).map((k) => (
                  <li key={k} className="flex items-center gap-1.5"><span className={`size-4 rounded border-2 border-ink ${LOOK[k].cell}`} />{LOOK[k].name}</li>
                ))}
              </ul>
              <Segmented label="Clock" value={saved.twelve ? "12" : "24"} onChange={(v) => change({ twelve: v === "12" })} options={[{ value: "24", label: "24 h" }, { value: "12", label: "am/pm" }]} />
            </div>
            <div ref={strip} className="relative overflow-x-auto p-3" tabIndex={0} role="group" aria-label="Every place, hour by hour. Click an hour to start the meeting then.">
              <div className="min-w-fit space-y-3">
                {places.map((p) => (
                  <div key={key(p)}>
                    <p className="sticky left-0 w-fit max-w-[18rem] pb-1 text-sm"><strong>{p.name}</strong> <span className="text-muted">{offsetText(offset(p.zone, at))}</span></p>
                    <div className="grid" style={{ gridTemplateColumns: `repeat(${hours.length}, minmax(2.6rem, 1fr))` }}>
                      {hours.map((t) => {
                        const w = wall(p.zone, t);
                        const on = t < at + length && t + HOUR > at;
                        return (
                          <div
                            key={t}
                            data-on={on && p === home ? "" : undefined}
                            className={`relative flex h-11 cursor-pointer flex-col items-center justify-center border-y-2 text-xs font-semibold tabular-nums ${LOOK[kind(p.zone, t, HOUR, work)].cell} ${on ? "z-[1] border-ink outline-[3px] outline-ink" : "border-transparent"}`}
                            onClick={() => setAt(t)}
                          >
                            {clock(w, saved.twelve, true)}
                            {(w.h === 0 || (t === hours[0] && !same(w, date))) && <span className="text-[0.6rem] leading-none font-bold">{dayName(w)}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <section className="card min-w-0 p-4 sm:p-5" aria-label="The meeting">
              <Select label={`Start, ${home.name} time`} value={String(at)} onChange={(v) => setAt(Number(v))} options={starts.map((t) => ({ value: String(t), label: `${clock(wall(home.zone, t), saved.twelve)}, ${dayText(wall(home.zone, t))}` }))} />
              <ul className="mt-4 divide-y-2 divide-line" aria-live="polite">
                {places.map((p, i) => {
                  const k = kind(p.zone, at, length, work);
                  return (
                    <li key={key(p)} className="flex items-start justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="font-bold">{p.name} <span className="text-sm font-normal text-muted">{p.country}</span></p>
                        <p className="tabular-nums">{range(p.zone, at, length, saved.twelve)}</p>
                        <p className="mt-1"><span className={`inline-block rounded border-2 border-ink px-1.5 text-xs font-semibold ${LOOK[k].cell}`}>{LOOK[k].name}</span></p>
                      </div>
                      <span className="flex shrink-0">
                        <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === 0} onClick={() => { const n = places.slice(); [n[i - 1], n[i]] = [n[i]!, n[i - 1]!]; setPlaces(n); }} aria-label={`Move ${p.name} up`}><Icon d={icons.up} /></button>
                        <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => setPlaces(places.filter((x) => x !== p))} aria-label={`Remove ${p.name}`}><Icon d={icons.trash} /></button>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {soon.map((c) => (
                <p key={key(c.place)} className="mt-2 rounded-lg border-2 border-ink bg-yellow px-3 py-2 text-sm font-semibold text-[#111]">Clocks in {c.place.name} go {c.minutes > 0 ? "forward" : "back"} by {Math.abs(c.minutes) === 60 ? "an hour" : `${Math.abs(c.minutes)} minutes`} by {dayText(c.date)}. A weekly meeting may move for some people.</p>
              ))}
            </section>
            <div className="min-w-0 space-y-6">
              <section className="card p-4 sm:p-5" aria-label="Best times">
                <h2 className="text-lg">Best times on this day</h2>
                <p className="mt-1 text-sm text-muted">{!best[0]!.night && !best[0]!.awake ? "Everyone can meet in working hours." : !best[0]!.night ? "No time is in working hours for everyone, but nobody has to meet at night." : "Someone has to meet at night, whichever time you choose."}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {best.map((s) => (
                    <button key={s.at} type="button" className={`btn btn-sm ${s.at === at ? "btn-primary" : ""}`} aria-pressed={s.at === at} onClick={() => setAt(s.at)}>{clock(wall(home.zone, s.at), saved.twelve)}</button>
                  ))}
                </div>
              </section>
              <section className="card space-y-3 p-4 sm:p-5" aria-label="Share">
                <h2 className="text-lg">Tell the others</h2>
                <Field label="Name of the meeting (optional)" value={title} onChange={setTitle} maxLength={100} placeholder="Project call" />
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => void copy(summary(places, at, length, saved.twelve, title))}><Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy the times"}</button>
                  <button type="button" className="btn btn-sm" onClick={() => downloadBlob(new Blob([ics({ title: title.trim() || "Meeting", start: icsUtc(at), end: icsUtc(at + length), notes: summary(places, at, length, saved.twelve) }, Date.now(), crypto.randomUUID())], { type: "text/calendar" }), "meeting.ics")}><Icon d={icons.download} /> Calendar file</button>
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
