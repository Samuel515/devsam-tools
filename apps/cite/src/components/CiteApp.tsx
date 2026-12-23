import { useMemo, useState, type ReactNode } from "react";
import { celebrateResult } from "@devsam/ui/lib/celebrate";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Check, Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { arrange, blank, gaps, html, inText, listTitle, nobody, people, plain, reference, uid, type Kind, type Person, type Run, type Source, type Style } from "../lib/cite";

type Saved = { style: Style; draft: Source; list: Source[] };
const START: Saved = { style: "apa", draft: { ...blank(), id: "new", authors: [{ ...nobody(), id: "first" }] }, list: [] };
const styles: { value: Style; label: string }[] = [{ value: "apa", label: "APA 7" }, { value: "mla", label: "MLA 9" }, { value: "harvard", label: "Harvard" }];
const kinds: { value: Kind; label: string }[] = [{ value: "book", label: "Book" }, { value: "chapter", label: "Chapter in a book" }, { value: "article", label: "Journal article" }, { value: "web", label: "Web page" }, { value: "news", label: "Newspaper article" }];
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const Runs = ({ runs }: { runs: Run[] }) => <>{runs.map((r, i): ReactNode => (r.italic ? <i key={i}>{r.text}</i> : <span key={i}>{r.text}</span>))}</>;

/** Copies with the italics, for Word and Google Docs, and as plain text for everything else. */
async function copyRich(text: string, rich: string) {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([rich], { type: "text/html" }) })]);
  } catch {
    await navigator.clipboard.writeText(text);
  }
}

function Names({ label, one, value, onChange, orgs }: { label: string; one: string; value: Person[]; onChange: (p: Person[]) => void; orgs?: boolean }) {
  const set = (id: string, patch: Partial<Person>) => onChange(value.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="field-label">{label}</legend>
      {value.map((p, i) => (
        <div key={p.id} className="space-y-2">
          <div className="flex items-end gap-2">
            {p.org ? (
              <Field className="flex-1" label={`Name of organisation ${i + 1}`} value={p.last} onChange={(last) => set(p.id, { last })} placeholder="World Health Organization" />
            ) : (
              <>
                <Field className="flex-1" label={i ? `Last name ${i + 1}` : "Last name"} value={p.last} onChange={(last) => set(p.id, { last })} placeholder="Adichie" />
                <Field className="flex-1" label={i ? `First name ${i + 1}` : "First name"} value={p.first} onChange={(first) => set(p.id, { first })} placeholder="Chimamanda N." />
              </>
            )}
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => onChange(value.filter((x) => x.id !== p.id))} aria-label={`Remove ${one} ${i + 1}`}>
              <Icon d={icons.close} />
            </button>
          </div>
          {orgs && <Check label="This is an organisation" checked={p.org} onChange={(org) => set(p.id, { org })} />}
        </div>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => onChange([...value, nobody()])}>
        <Icon d={icons.plus} /> Add {one === "author" ? "an author" : "an editor"}
      </button>
    </fieldset>
  );
}

export default function CiteApp() {
  const [stored, setStored] = useStored<Saved>("devsam-cite", START);
  const s = useMemo<Saved>(() => ({ style: styles.some((x) => x.value === stored.style) ? stored.style : "apa", draft: { ...START.draft, ...stored.draft }, list: Array.isArray(stored.list) ? stored.list.map((x) => ({ ...blank(), ...x })) : [] }), [stored]);
  const { style, draft: d, list } = s;
  const set = (patch: Partial<Source>) => setStored((x) => ({ ...x, draft: { ...START.draft, ...x.draft, ...patch } }));
  const [page, setPage] = useState("");
  const [copied, setCopied] = useState("");
  const [said, setSaid] = useState("");
  const [ask, setAsk] = useState(false);

  const editing = list.some((x) => x.id === d.id);
  const started = !!(d.title.trim() || people(d.authors).length || d.within.trim() || d.url.trim() || d.publisher.trim());
  const sorted = useMemo(() => arrange(list, style), [list, style]);
  const letter = sorted.find((x) => x.source.id === d.id)?.letter ?? "";
  const ref = reference(d, style, letter), cited = inText(d, style, letter, page);
  const todo = gaps(d);

  const copy = async (key: string, runs: Run[]) => {
    try {
      await copyRich(plain(runs), html(runs));
      setCopied(key);
      celebrateResult();
      setTimeout(() => setCopied((c) => (c === key ? "" : c)), 1500);
    } catch {
      setSaid("Your browser didn't allow copying. Select the text and copy it by hand.");
    }
  };
  const copyAll = async () => {
    const lines = sorted.map((x) => reference(x.source, style, x.letter));
    try {
      await copyRich(lines.map(plain).join("\n\n"), lines.map((r) => `<p style="margin-left:36pt;text-indent:-36pt">${html(r)}</p>`).join(""));
      setCopied("all");
      celebrateResult();
      setTimeout(() => setCopied((c) => (c === "all" ? "" : c)), 1500);
    } catch {
      setSaid("Your browser didn't allow copying. Select the text and copy it by hand.");
    }
  };
  const fresh = (kind: Kind): Source => ({ ...blank(kind) });
  const save = () => {
    setStored((x) => ({ ...x, list: editing ? list.map((y) => (y.id === d.id ? d : y)) : [...list, { ...d, id: uid() }], draft: fresh(d.kind) }));
    setPage("");
    setSaid(editing ? "Changes saved." : "Added to your list.");
  };
  const copyButton = (key: string, runs: Run[], label: string) => (
    <button type="button" className="btn btn-sm shrink-0" disabled={!started} onClick={() => void copy(key, runs)} aria-label={label}>
      <Icon d={copied === key ? icons.check : icons.copy} /> {copied === key ? "Copied" : "Copy"}
    </button>
  );

  const k = d.kind, dated = k !== "book" && k !== "chapter";
  const within = { chapter: "Title of the book", article: "Name of the journal", web: "Name of the website", news: "Name of the newspaper", book: "" }[k];
  return (
    <div className="space-y-6">
      <Segmented<Style> label="Style" value={style} onChange={(v) => setStored((x) => ({ ...x, style: v }))} options={styles} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <Select<Kind> label="What are you citing?" value={k} onChange={(kind) => set({ kind, ...(kind === "chapter" && !d.editors.length ? { editors: [nobody()] } : {}) })} options={kinds} />
          <Names label={k === "chapter" ? "Who wrote the chapter?" : "Authors"} one="author" value={d.authors} onChange={(authors) => set({ authors })} orgs />
          <Field
            label={{ book: "Title of the book", chapter: "Title of the chapter", article: "Title of the article", web: "Title of the page", news: "Title of the article" }[k]}
            value={d.title}
            onChange={(title) => set({ title })}
            hint={style === "apa" ? "In APA, use a capital only for the first word, the first word after a colon, and names." : style === "mla" ? "In MLA, start each important word with a capital." : "Copy the capitals from the source, and be consistent."}
          />
          {k !== "book" && <Field label={within} value={d.within} onChange={(v) => set({ within: v })} />}
          {(k === "book" || k === "chapter") && (
            <>
              <Names label={k === "book" ? "Editors, if there's no author" : "Editors of the book"} one="editor" value={d.editors} onChange={(editors) => set({ editors })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Publisher" value={d.publisher} onChange={(publisher) => set({ publisher })} />
                <Field label="Edition, if not the first" value={d.edition} onChange={(edition) => set({ edition })} placeholder="2" />
              </div>
            </>
          )}
          <div className={`grid gap-4 ${dated ? "grid-cols-[1fr_1.6fr_0.8fr]" : "grid-cols-2"}`}>
            <Field label="Year" inputMode="numeric" value={d.year} onChange={(year) => set({ year })} placeholder="2024" maxLength={9} />
            {dated && (
              <>
                <Select label="Month" value={d.month} onChange={(month) => set({ month })} options={[{ value: "", label: "–" }, ...months.map((m, i) => ({ value: String(i + 1), label: m }))]} />
                <Field label="Day" inputMode="numeric" value={d.day} onChange={(day) => set({ day })} maxLength={2} />
              </>
            )}
            {k === "chapter" && <Field label="Pages" value={d.pages} onChange={(pages) => set({ pages })} placeholder="133-154" />}
          </div>
          {k === "article" && (
            <div className="grid grid-cols-3 gap-4">
              <Field label="Volume" value={d.volume} onChange={(volume) => set({ volume })} placeholder="22" />
              <Field label="Issue" value={d.issue} onChange={(issue) => set({ issue })} placeholder="4" />
              <Field label="Pages" value={d.pages} onChange={(pages) => set({ pages })} placeholder="300-314" />
            </div>
          )}
          {k === "news" && <Field label="Page, if you read it on paper" value={d.pages} onChange={(pages) => set({ pages })} placeholder="12" />}
          {k !== "web" && k !== "news" && <Field label="DOI, if it has one" value={d.doi} onChange={(doi) => set({ doi })} placeholder="10.1002/tox.20155" />}
          <Field label={k === "web" ? "Web address" : "Web address, if you read it online"} inputMode="url" value={d.url} onChange={(url) => set({ url })} placeholder="https://" />
          {style !== "apa" && d.url.trim() && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-0">
                <span className="field-label">Day you read it</span>
                <input type="date" className="input" value={d.accessed} onChange={(e) => set({ accessed: e.target.value })} />
              </label>
              <button type="button" className="btn" onClick={() => set({ accessed: today() })}>
                Today
              </button>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="space-y-4 lg:sticky lg:top-20">
            <div className="card space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="label">Reference</h3>
                {copyButton("ref", ref, "Copy the reference")}
              </div>
              <p className="pl-8 -indent-8 text-lg break-words" data-reference>
                {started ? <Runs runs={ref} /> : <span className="text-subtle">Fill in the form, and the reference is written here.</span>}
              </p>
            </div>
            <div className="card space-y-3 p-4">
              <h3 className="label">In your text</h3>
              <Field label="Page you're quoting (optional)" value={page} onChange={setPage} placeholder="23" maxLength={20} />
              {started && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-words" data-intext>
                      <Runs runs={cited.brackets} />
                    </p>
                    {copyButton("brackets", cited.brackets, "Copy the citation in brackets")}
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-words" data-sentence>
                      <Runs runs={cited.sentence} />
                    </p>
                    {copyButton("sentence", cited.sentence, "Copy the citation for a sentence")}
                  </div>
                </>
              )}
            </div>
            {started && todo.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm font-semibold">
                {todo.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary" disabled={!d.title.trim()} onClick={save}>
                {editing ? "Save changes" : "Add to my list"}
              </button>
              <button type="button" className="btn" disabled={!started && !editing} onClick={() => { setStored((x) => ({ ...x, draft: fresh(k) })); setPage(""); setSaid(""); }}>
                {editing ? "Cancel" : "Clear the form"}
              </button>
              <span className="text-sm font-semibold" role="status">
                {said}
              </span>
            </div>
          </div>
        </div>
      </div>

      {list.length > 0 && (
        <section className="border-t-2 border-ink pt-5" aria-label="Your list">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold">
              {listTitle[style]} <span className="text-sm font-semibold text-subtle">({list.length})</span>
            </h3>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-sm btn-primary" onClick={() => void copyAll()}>
                <Icon d={copied === "all" ? icons.check : icons.copy} /> {copied === "all" ? "Copied" : "Copy the list"}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setAsk(true)}>
                Delete the list
              </button>
            </div>
          </div>
          <ol className="space-y-3" data-list>
            {sorted.map(({ source, letter: l }) => {
              const runs = reference(source, style, l);
              return (
                <li key={source.id} className="flex items-start justify-between gap-3">
                  <p className="min-w-0 pl-8 -indent-8 break-words">
                    <Runs runs={runs} />
                  </p>
                  <span className="flex shrink-0">
                    <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => void copy(source.id, runs)} aria-label={`Copy ${source.title}`}>
                      <Icon d={copied === source.id ? icons.check : icons.copy} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setStored((x) => ({ ...x, draft: source })); setPage(""); setSaid(""); document.getElementById("tool")?.scrollIntoView({ block: "start" }); }} aria-label={`Edit ${source.title}`}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => setStored((x) => ({ ...x, list: list.filter((y) => y.id !== source.id), draft: d.id === source.id ? fresh(k) : d }))} aria-label={`Remove ${source.title}`}>
                      <Icon d={icons.trash} />
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <ConfirmDialog open={ask} title="Delete the list?" confirmLabel="Delete" destructive onConfirm={() => { setStored((x) => ({ ...x, list: [], draft: editing ? fresh(k) : d })); setAsk(false); }} onCancel={() => setAsk(false)}>
        This deletes all {list.length} saved references from this browser. It can't be undone.
      </ConfirmDialog>
    </div>
  );
}
