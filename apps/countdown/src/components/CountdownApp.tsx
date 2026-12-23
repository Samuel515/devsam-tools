import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { ics } from "@devsam/ui/lib/ics";
import { link } from "@devsam/ui/lib/link";
import { offset, ownZone, zoneCity } from "@devsam/ui/lib/zones";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, useCopy, useStored } from "@devsam/ui/react/ui";
import { calendar, DONE, isShared, left, moment, read, theme, themes, TITLE, write, type Event } from "../lib/countdown";

const EMPTY: Event = { title: "", date: "", time: "00:00", zone: "", theme: "yellow", done: "" };
const dateIn = (at: number, zone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(at);
const timeIn = (at: number, zone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(at);

/** The clock, and the time it is now, ticking on each full second before the event. */
function useNow(target: number | null) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      const over = target === null ? 0 : (((target - n) % 1000) + 1000) % 1000;
      t = setTimeout(tick, (over || 1000) + 5);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [target]);
  return now;
}

function Counter({ event, big }: { event: Event; big?: boolean }) {
  const own = ownZone();
  const at = moment(event, own);
  const now = useNow(at);
  const box = useRef<HTMLDivElement>(null);
  const [canFill, setCanFill] = useState(false);
  useEffect(() => setCanFill(!!document.fullscreenEnabled), []);
  if (at === null || !now) return <div className="card grid min-h-56 place-items-center p-6 font-semibold">{at === null ? "Choose a date to start the countdown." : ""}</div>;
  const t = theme(event.theme);
  const l = left(at, now);
  const zone = event.zone || own;
  const elsewhere = !!event.zone && offset(event.zone, at) !== offset(own, at);
  const units = [["day", l.days], ["hour", l.hours], ["minute", l.minutes], ["second", l.seconds]] as const;
  return (
    <div>
      <div ref={box} className="card flex flex-col items-center justify-center p-5 text-center sm:p-8 [&:fullscreen]:rounded-none" style={{ background: t.bg, color: t.fg }}>
        <h2 className={`max-w-full break-words ${big ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>{event.title || "Countdown"}</h2>
        {l.past ? (
          <div className="py-6" role="status">
            <p className={`font-bold break-words ${big ? "text-4xl sm:text-6xl" : "text-3xl"}`}>{event.done || "It's time!"}</p>
            {l.days > 0 && <p className="mt-3 font-semibold">{l.days.toLocaleString("en-US")} {l.days === 1 ? "day" : "days"} ago</p>}
          </div>
        ) : (
          <div className={`mt-5 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4 ${big ? "sm:gap-5" : ""}`} role="timer" aria-label={`${l.days} days, ${l.hours} hours and ${l.minutes} minutes left`}>
            {units.map(([name, v]) => (
              <div key={name} className="rounded-xl border-[2.5px] py-3" style={{ borderColor: t.fg }}>
                <p className={`font-bold tabular-nums ${big ? "text-5xl sm:text-6xl" : "text-4xl"} ${v > 9999 ? "!text-3xl" : ""}`}>{name === "day" ? v.toLocaleString("en-US") : String(v).padStart(2, "0")}</p>
                <p className="text-sm font-semibold">{v === 1 ? name : `${name}s`}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-5 font-semibold">{dateIn(at, zone)}, {timeIn(at, zone)}{elsewhere && ` (${zoneCity(zone)} time)`}</p>
        {elsewhere && <p className="mt-1 text-sm">For you, that's {dateIn(at, own)}, {timeIn(at, own)}.</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            const c = calendar(event);
            if (c) downloadBlob(new Blob([ics({ ...c, title: event.title || "Countdown", notes: event.done || undefined }, Date.now(), crypto.randomUUID())], { type: "text/calendar" }), "event.ics");
          }}
        >
          <Icon d={icons.download} /> Save to calendar
        </button>
        {canFill && (
          <button type="button" className="btn btn-sm" onClick={() => void box.current?.requestFullscreen().catch(() => {})}>Full screen</button>
        )}
      </div>
    </div>
  );
}

function Maker() {
  const [event, setEvent, loaded] = useStored<Event>("devsam-countdown", EMPTY);
  const [zones, setZones] = useState<string[]>([]);
  const [own, setOwn] = useState("");
  const [canShare, setCanShare] = useState(false);
  const { copied, copy } = useCopy();
  useEffect(() => {
    if (!loaded) return;
    const zone = ownZone();
    setOwn(zone);
    setZones((Intl.supportedValuesOf?.("timeZone") ?? []).filter((z) => z !== zone));
    setCanShare(!!navigator.share);
    // Something to look at on the first visit.
    if (!event.date) setEvent({ ...EMPTY, title: "New Year", date: `${new Date().getFullYear() + 1}-01-01`, done: "Happy New Year!" });
  }, [loaded]);
  const set = (patch: Partial<Event>) => setEvent((e) => ({ ...e, ...patch }));
  const ready = !!own && moment(event, own) !== null;
  const url = ready ? location.origin + link("/") + write(event) : "";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <section className="min-w-0 space-y-4" aria-label="Your event">
        <Field label="Event" value={event.title} onChange={(title) => set({ title })} maxLength={TITLE} placeholder="Ada's birthday" />
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className="field-label" htmlFor="date">Date</label>
            <input id="date" type="date" className="input" min="1900-01-01" max="9999-12-31" value={event.date} onChange={(e) => set({ date: e.target.value })} />
          </div>
          <div className="min-w-0">
            <label className="field-label" htmlFor="time">Time</label>
            <input id="time" type="time" className="input" value={event.time} onChange={(e) => set({ time: e.target.value || "00:00" })} />
          </div>
        </div>
        <Select
          label="Whose time is that?"
          value={event.zone}
          onChange={(zone) => set({ zone })}
          options={[
            { value: "", label: "Each person's own time" },
            ...(own ? [{ value: own, label: `${zoneCity(own)} time (yours)` }] : []),
            ...(event.zone && event.zone !== own && !zones.includes(event.zone) ? [event.zone] : []).concat(zones).map((z) => ({ value: z, label: z.replaceAll("_", " ") })),
          ]}
        />
        <p className="!mt-1 text-xs text-subtle">{event.zone ? "Everyone counts down to the same moment, wherever they are." : "Good for New Year or a birthday. Someone further west waits longer."}</p>
        <Field label="Message when it's time (optional)" value={event.done} onChange={(done) => set({ done })} maxLength={DONE} placeholder="It's time!" />
        <div role="group" aria-label="Colour">
          <span className="field-label">Colour</span>
          <div className="flex flex-wrap gap-2">
            {themes.map((t) => (
              <button
                key={t.id}
                type="button"
                className="size-9 rounded-lg border-[2.5px] border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-bg"
                style={{ backgroundColor: t.bg }}
                aria-label={t.name}
                aria-pressed={event.theme === t.id}
                onClick={() => set({ theme: t.id })}
              />
            ))}
          </div>
        </div>
      </section>
      <section className="min-w-0 space-y-5" aria-label="Countdown">
        {own ? <Counter event={event} /> : <div className="card min-h-56" />}
        <div className="card p-4">
          <h2 className="text-lg">Share it</h2>
          <p className="mt-1 text-sm text-muted">Anyone who opens this link sees the countdown. The details are inside the link, so to change them, send a new one.</p>
          <input className="input mt-3 font-mono text-xs" readOnly value={url} aria-label="Link to the countdown" onFocus={(e) => e.target.select()} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={!url} onClick={() => void copy(url)}>
              <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy link"}
            </button>
            {canShare && <button type="button" className="btn btn-sm" disabled={!url} onClick={() => void navigator.share({ title: event.title || "Countdown", url }).catch(() => {})}>Share</button>}
            {url && <a className="btn btn-sm" href={url} target="_blank" rel="noopener">Open it</a>}
          </div>
        </div>
      </section>
    </div>
  );
}

/** A link with an event in it shows only the countdown. index.astro hides the rest of the page. */
export default function CountdownApp() {
  const [shared, setShared] = useState<Event | "broken" | null>(null);
  useEffect(() => {
    const look = () => {
      const is = isShared(location.hash);
      document.documentElement.toggleAttribute("data-shared", is);
      const event = is ? (read(location.hash) ?? "broken") : null;
      setShared(event);
      if (event && event !== "broken") document.title = event.title ? `${event.title}: countdown` : "Countdown";
    };
    look();
    addEventListener("hashchange", look);
    return () => removeEventListener("hashchange", look);
  }, []);
  return (
    <>
      <div data-maker>
        <Maker />
      </div>
      {shared && (
        <div>
          {shared === "broken" ? (
            <p className="card p-6 font-semibold" role="alert">This countdown link is broken or cut off. Ask the person who sent it for the whole link.</p>
          ) : (
            <Counter key={location.hash} event={shared} big />
          )}
          <a className="btn btn-primary mt-6" href={link("/")}>Make your own countdown</a>
        </div>
      )}
    </>
  );
}
