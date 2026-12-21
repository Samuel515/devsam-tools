import { useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Colours, Field, Group, Repeater, Select, Workbench } from "@devsam/ui/react/form";
import { PdfPages, pdfBlob, usePdf } from "@devsam/ui/react/PdfPreview";
import { Icon, icons, Segmented, Spinner, useStored } from "@devsam/ui/react/ui";
import { downloadBlob } from "@devsam/ui/lib/files";
import { fileName } from "@devsam/ui/lib/pdfdoc";
import { emptyCv, hasSection, readCv, sampleCv, used, type Cv, type SectionKey } from "../lib/model";
import { cvFileName, renderCv, sectionOrder, type CvPdf, type Look } from "../lib/render";
import { getTemplate, sectionTitles, templates, type TemplateId } from "../lib/templates";

const startLook: Look = { template: "engineering", accent: "", paper: "a4", size: "normal", order: [] };
const count = (n: number) => (n ? String(n) : "");

const presets = [
  { value: "#1f3a5f", name: "Navy" },
  { value: "#111111", name: "Black" },
  { value: "#0f5c5c", name: "Teal" },
  { value: "#1b5e3b", name: "Green" },
  { value: "#7a2e4d", name: "Plum" },
  { value: "#7a3b12", name: "Brown" },
];

export default function CvBuilder({ initial = "engineering" }: { initial?: TemplateId }) {
  const [stored, setCv, loaded] = useStored<Cv>("devsam-cv", emptyCv);
  const [storedLook, setLook] = useStored<Look>("devsam-cv-look", { ...startLook, template: initial });
  const [ask, setAsk] = useState<null | "clear" | "sample">(null);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const cv = useMemo(() => ({ ...emptyCv, ...stored }), [stored]);
  const look = useMemo(() => ({ ...startLook, ...storedLook }), [storedLook]);
  const t = getTemplate(look.template);

  const set = (patch: Partial<Cv>) => setCv((c) => ({ ...emptyCv, ...c, ...patch }));
  const setL = (patch: Partial<Look>) => setLook((l) => ({ ...startLook, ...l, ...patch }));

  const started = JSON.stringify(strip(cv)) !== JSON.stringify(strip(emptyCv));
  // Until something is typed, the preview shows the sample so templates can be compared.
  const shown = started ? cv : sampleCv;
  const state = usePdf(loaded ? JSON.stringify([shown, look]) : null, () => renderCv(shown, look));
  const built = state.built as CvPdf | null;
  const order = sectionOrder(look);

  const move = (key: SectionKey, by: number) => {
    const visible = order.filter((k) => hasSection(shown, k));
    const other = visible[visible.indexOf(key) + by];
    if (!other) return;
    const next = order.slice();
    const a = next.indexOf(key), b = next.indexOf(other);
    [next[a], next[b]] = [next[b]!, next[a]!];
    setL({ order: next });
  };

  const open = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    try {
      setCv(readCv(JSON.parse(await f.text())));
    } catch (e) {
      setError(e instanceof SyntaxError ? "This isn't a CV file saved from this page." : (e as Error).message);
    }
  };

  const form = (
    <>
      <div>
        <span className="field-label" id="tpl">Template</span>
        <div className="grid grid-cols-2 gap-2 xl:grid-cols-4" role="group" aria-labelledby="tpl">
          {templates.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={x.id === look.template}
              onClick={() => setL({ template: x.id, accent: "", order: [] })}
              className="flex flex-col rounded-xl border-[2.5px] border-ink bg-elev p-2.5 text-left transition-colors hover:bg-hover aria-pressed:bg-yellow aria-pressed:text-[#111]"
            >
              <Thumb id={x.id} />
              <span className="mt-2 block text-sm leading-tight font-bold">{x.name}</span>
              <span className="mt-0.5 block text-xs leading-snug">{x.suits}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={() => (started ? setAsk("sample") : setCv(sampleCv))}>Fill with a sample</button>
        <button type="button" className="btn btn-sm" onClick={() => file.current?.click()}>Open saved CV</button>
        <input ref={file} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label="Open saved CV" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" className="btn btn-sm" disabled={!started} onClick={() => downloadBlob(new Blob([JSON.stringify(cv, null, 2)], { type: "application/json" }), `${fileName(cv.name, "CV-draft")}.json`)}>Save a copy</button>
        <button type="button" className="btn btn-sm" disabled={!started} onClick={() => setAsk("clear")}>Clear</button>
      </div>
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}

      <Group title="Your details" open>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" value={cv.name} onChange={(name) => set({ name })} autoComplete="name" />
          <Field label="Job title" value={cv.title} onChange={(title) => set({ title })} placeholder="The role you do or want" />
          <Field label="Location" value={cv.location} onChange={(location) => set({ location })} placeholder="City, country" />
          <Field label="Phone" value={cv.phone} onChange={(phone) => set({ phone })} inputMode="tel" autoComplete="tel" />
          <Field label="Email" value={cv.email} onChange={(email) => set({ email })} inputMode="email" autoComplete="email" />
          <Field label="Links" value={cv.links} onChange={(links) => set({ links })} rows={2} hint="One per line: LinkedIn, portfolio, GitHub" />
        </div>
      </Group>

      <Group title={t.titles?.profile ?? "Profile"} open>
        <Field label="Short summary" value={cv.profile} onChange={(profile) => set({ profile })} rows={4} hint="Two or three sentences: what you do, your strongest experience, and what you're looking for." />
      </Group>

      <Group title="Experience" note={count(used.experience(cv).length)} open>
        <Repeater name="Job" items={cv.experience} onChange={(experience) => set({ experience })} blank={{ role: "", org: "", start: "", end: "", points: "" }}>
          {(j, s) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Role" value={j.role} onChange={(role) => s({ role })} />
              <Field label="Company and place" value={j.org} onChange={(org) => s({ org })} />
              <Field label="Start" value={j.start} onChange={(start) => s({ start })} placeholder="Mar 2023" />
              <Field label="End" value={j.end} onChange={(end) => s({ end })} placeholder="Present" />
              <Field className="sm:col-span-2" label="What you did" value={j.points} onChange={(points) => s({ points })} rows={5} hint="One point per line. Put **two stars** around words to make them bold." />
            </div>
          )}
        </Repeater>
      </Group>

      <Group title="Education" note={count(used.education(cv).length)}>
        <Repeater name="Qualification" items={cv.education} onChange={(education) => set({ education })} blank={{ award: "", school: "", start: "", end: "", details: "" }}>
          {(e, s) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Degree or certificate" value={e.award} onChange={(award) => s({ award })} />
              <Field label="School and place" value={e.school} onChange={(school) => s({ school })} />
              <Field label="Start" value={e.start} onChange={(start) => s({ start })} />
              <Field label="End" value={e.end} onChange={(end) => s({ end })} />
              <Field className="sm:col-span-2" label="Details" value={e.details} onChange={(details) => s({ details })} rows={2} placeholder="Grade, final project, key courses" />
            </div>
          )}
        </Repeater>
      </Group>

      <Group title="Skills" note={count(used.skills(cv).length)}>
        <Repeater name="Skill group" items={cv.skills} onChange={(skills) => set({ skills })} blank={{ label: "", items: "" }}>
          {(k, s) => (
            <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <Field label="Group (optional)" value={k.label} onChange={(label) => s({ label })} placeholder="Tools" />
              <Field label="Skills" value={k.items} onChange={(items) => s({ items })} placeholder="Excel, Power BI, SQL" />
            </div>
          )}
        </Repeater>
      </Group>

      <Group title="Projects and achievements" note={count(used.projects(cv).length)}>
        <Repeater name="Project" items={cv.projects} onChange={(projects) => set({ projects })} blank={{ name: "", link: "", body: "" }}>
          {(p, s) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" value={p.name} onChange={(name) => s({ name })} />
              <Field label="Link (optional)" value={p.link} onChange={(link) => s({ link })} inputMode="url" />
              <Field className="sm:col-span-2" label="What it was and what came of it" value={p.body} onChange={(body) => s({ body })} rows={2} />
            </div>
          )}
        </Repeater>
      </Group>

      <Group title="Certifications and licences" note={count(used.certificates(cv).length)}>
        <Repeater name="Certification" items={cv.certificates} onChange={(certificates) => set({ certificates })} blank={{ name: "", issuer: "", year: "" }}>
          {(c, s) => (
            <div className="grid gap-3 sm:grid-cols-[2fr_2fr_1fr]">
              <Field label="Name" value={c.name} onChange={(name) => s({ name })} />
              <Field label="Issued by" value={c.issuer} onChange={(issuer) => s({ issuer })} />
              <Field label="Year" value={c.year} onChange={(year) => s({ year })} />
            </div>
          )}
        </Repeater>
      </Group>

      <Group title="Languages, awards and publications">
        <Field label="Languages" value={cv.languages} onChange={(languages) => set({ languages })} placeholder="English (fluent), Hausa (native)" />
        <Field label="Awards" value={cv.awards} onChange={(awards) => set({ awards })} rows={2} hint="One per line" />
        <Field label="Publications" value={cv.publications} onChange={(publications) => set({ publications })} rows={3} hint="One per line, in the style your field uses" />
      </Group>

      <Group title="Referees" note={count(used.referees(cv).length)}>
        <Repeater name="Referee" items={cv.referees} onChange={(referees) => set({ referees })} blank={{ name: "", role: "", contact: "" }}>
          {(r, s) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" value={r.name} onChange={(name) => s({ name })} />
              <Field label="Role and organisation" value={r.role} onChange={(role) => s({ role })} />
              <Field className="sm:col-span-2" label="Contact" value={r.contact} onChange={(contact) => s({ contact })} hint="Ask them before you share their details." />
            </div>
          )}
        </Repeater>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={cv.onRequest} onChange={(e) => set({ onRequest: e.target.checked })} /> Say "Available on request" when no referee is listed
        </label>
      </Group>

      <Group title="Your own sections" note={count(used.extra(cv).length)}>
        <Repeater name="Section" items={cv.extra} onChange={(extra) => set({ extra })} blank={{ title: "", body: "" }}>
          {(x, s) => (
            <div className="space-y-3">
              <Field label="Heading" value={x.title} onChange={(title) => s({ title })} placeholder="Volunteering" />
              <Field label="Text" value={x.body} onChange={(body) => s({ body })} rows={3} hint="Several lines become bullet points." />
            </div>
          )}
        </Repeater>
      </Group>

      <Group title="Order of sections">
        <ul className="space-y-1.5">
          {order.filter((k) => hasSection(shown, k)).map((k, i, all) => (
            <li key={k} className="flex items-center justify-between rounded-lg border-2 border-ink bg-elev py-0.5 pr-1 pl-3 text-sm font-semibold">
              {t.titles?.[k] ?? sectionTitles[k]}
              <span className="flex">
                <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === 0} onClick={() => move(k, -1)} aria-label={`Move ${sectionTitles[k]} up`}><Icon d={icons.up} /></button>
                <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === all.length - 1} onClick={() => move(k, 1)} aria-label={`Move ${sectionTitles[k]} down`}><Icon d={icons.down} /></button>
              </span>
            </li>
          ))}
        </ul>
        {t.header === "sidebar" && <p className="text-xs text-subtle">In this template, skills, certifications, languages and awards stay in the coloured column.</p>}
      </Group>
    </>
  );

  const preview = (
    <>
      <div className="space-y-4">
        <Colours label="Colour" value={look.accent || t.accent} onChange={(accent) => setL({ accent })} presets={presets} />
        <div className="flex flex-wrap gap-x-4 gap-y-3">
          <Select className="w-40" label="Text size" value={look.size} onChange={(size) => setL({ size })} options={[{ value: "small", label: "Small" }, { value: "normal", label: "Normal" }, { value: "large", label: "Large" }, { value: "one", label: "Fit one page" }]} />
          <div className="min-w-0">
            <span className="field-label">Paper</span>
            <Segmented label="Paper" value={look.paper} onChange={(paper) => setL({ paper })} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!started || !built || state.busy} onClick={() => built && downloadBlob(pdfBlob(built), cvFileName(cv))}>
          {state.busy ? <Spinner /> : <Icon d={icons.download} />} Download PDF
        </button>
        <span className="text-sm font-semibold" role="status">
          {!started ? "Showing a sample. Fill in your details to download." : built ? `${built.pages} ${built.pages === 1 ? "page" : "pages"}` : ""}
        </span>
      </div>
      {built && !built.fits && <p className="text-sm font-semibold text-danger" role="status">Even at the smallest readable size this needs {built.pages} pages. Shorten some points to get it on one.</p>}
      {t.header === "sidebar" && <p className="text-sm">Two-column CVs can be misread by the software some employers use to sort applications. For online job portals, pick a one-column template.</p>}
      <PdfPages state={state} label={started ? "Your CV" : "Sample CV"} />
    </>
  );

  return (
    <>
      <Workbench form={form} preview={preview} />
      <ConfirmDialog
        open={ask !== null}
        title={ask === "sample" ? "Replace your details with the sample?" : "Clear your CV?"}
        confirmLabel={ask === "sample" ? "Replace" : "Clear"}
        destructive
        onConfirm={() => { setCv(ask === "sample" ? sampleCv : emptyCv); setAsk(null); }}
        onCancel={() => setAsk(null)}
      >
        What you've typed will be removed from this browser. Use Save a copy first if you want to keep it.
      </ConfirmDialog>
    </>
  );
}

/** Drops ids so an untouched form counts as empty. */
const strip = (cv: Cv) => JSON.parse(JSON.stringify(cv, (k, v) => (k === "id" ? undefined : v))) as unknown;

/** A tiny drawing of the template's layout. */
function Thumb({ id }: { id: TemplateId }) {
  const t = getTemplate(id);
  const c = t.accent;
  const centre = t.header === "center";
  const x = t.header === "sidebar" ? 32 : 8;
  const w = 80 - x - 8;
  return (
    <svg viewBox="0 0 80 58" className="block w-full rounded border-2 border-ink bg-white" aria-hidden="true">
      {t.header === "sidebar" && <rect width="25" height="58" fill={c} />}
      {t.header === "band" && <rect width="80" height="15" fill={c} />}
      <rect x={centre ? 24 : x} y="5" width="32" height="4" fill={t.header === "band" ? "#fff" : c} />
      {[20, 38].map((y) => (
        <g key={y}>
          {t.heading === "tab" ? <rect x={x} y={y - 1.5} width={w} height="5" fill={c} opacity="0.25" /> : null}
          <rect x={t.heading === "center" ? 32 : x + (t.heading === "tab" ? 2 : 0)} y={y} width="16" height="2.2" fill={c} />
          {(t.heading === "rule" || t.heading === "center") && <rect x={x} y={y + 3.6} width={w} height="0.6" fill={c} />}
          {[0, 1, 2].map((i) => <rect key={i} x={x + (t.dates === "column" ? 14 : 0)} y={y + 6 + i * 3} width={(w - (t.dates === "column" ? 14 : 0)) * [1, 0.92, 0.7][i]!} height="1.3" fill="#bbb" />)}
          {t.dates === "column" && <rect x={x} y={y + 6} width="10" height="1.3" fill="#888" />}
        </g>
      ))}
    </svg>
  );
}
