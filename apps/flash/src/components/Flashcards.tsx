import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Check, Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner } from "@devsam/ui/react/ui";
import { answer, begin, checkDecks, dayOf, grade, isDue, LONGEST, MOST, newCard, readBackup, readCards, sample, shuffle, uid, writeBackup, writeCsv, type Card, type Deck, type Session } from "../lib/cards";
import type { Way } from "../lib/print";

const KEY = "devsam-flash";
const PAGE = 50;
const some = (n: number, one: string) => `${n.toLocaleString("en-US")} ${one}${n === 1 ? "" : "s"}`;
const safe = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "flashcards";

/** Decks in this browser's storage. Says when they can't be saved, because losing cards without a word would be worse. */
function useDecks() {
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<Deck[]>([]);
  useEffect(() => {
    const load = () => {
      let list: Deck[] = [];
      try {
        list = checkDecks(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
      } catch {}
      latest.current = list;
      setDecks(list);
    };
    load();
    // Another tab changed them.
    const other = (e: StorageEvent) => e.key === KEY && load();
    addEventListener("storage", other);
    return () => removeEventListener("storage", other);
  }, []);
  const update = (f: (d: Deck[]) => Deck[]) => {
    latest.current = f(latest.current);
    setDecks(latest.current);
    try {
      localStorage.setItem(KEY, JSON.stringify(latest.current));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  return { decks, update, failed };
}

function Study({ deck, only, swap, onGrade, onEnd }: { deck: Deck; only: string[] | null; swap: boolean; onGrade: (id: string, right: boolean) => void; onEnd: (again?: string[]) => void }) {
  const ids = () => shuffle(only ?? deck.cards.filter((c) => isDue(c, dayOf(new Date()))).map((c) => c.id));
  const [s, setS] = useState<Session>(() => begin(ids()));
  const [open, setOpen] = useState(false);
  const flip = useRef<HTMLButtonElement>(null);
  // A card may be deleted in another tab.
  const card = deck.cards.find((c) => c.id === s.queue[0]);
  const reply = (right: boolean) => {
    if (!card) return;
    onGrade(card.id, right);
    setS(answer(s, right));
    setOpen(false);
    flip.current?.focus();
  };
  useEffect(() => {
    if (s.queue.length && !card) setS({ ...s, queue: s.queue.slice(1), total: s.total - 1 });
  }, [s, card]);
  useEffect(() => {
    flip.current?.focus();
  }, []);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target as Element).closest?.("input, textarea, select, dialog")) return;
      if (open && (e.key === "1" || e.key === "ArrowLeft")) reply(false);
      else if (open && (e.key === "2" || e.key === "ArrowRight")) reply(true);
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  });

  if (!card)
    return (
      <div className="card p-6 text-center" role="status">
        <p className="text-2xl font-bold">{s.total ? "All done" : "Nothing to study"}</p>
        {s.total > 0 && <p className="mt-2">{some(s.total, "card")}. You knew {s.total - s.missed.length} the first time.</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {s.missed.length > 0 && <button type="button" className="btn btn-primary" onClick={() => onEnd(s.missed)}>Go over the {s.missed.length === 1 ? "one" : s.missed.length} you missed</button>}
          <button type="button" className="btn" onClick={() => onEnd()}>Back to the deck</button>
        </div>
      </div>
    );
  const [front, back] = swap ? [card.a, card.q] : [card.q, card.a];
  const size = (t: string) => (t.length < 60 ? "text-2xl sm:text-3xl" : t.length < 200 ? "text-xl" : "text-base");
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between gap-3 text-sm font-semibold">
        <span>{s.done} of {s.total} done</span>
        <button type="button" className="btn btn-sm" onClick={() => onEnd()}>Stop</button>
      </div>
      <div className="mb-4 h-3 overflow-hidden rounded-full border-2 border-ink bg-sunken" aria-hidden="true"><div className="h-full bg-fill" style={{ width: `${(s.done / s.total) * 100}%` }} /></div>
      <button ref={flip} type="button" className="card block min-h-64 w-full cursor-pointer p-5 text-center sm:p-8" onClick={() => setOpen(!open)} aria-describedby="flip-help">
        <span className="block text-xs font-bold text-muted">{open ? "Answer" : "Question"}</span>
        <span className={`mt-4 block font-bold break-words whitespace-pre-line ${size(open ? back : front)}`} aria-live="polite">{open ? back : front}</span>
        {open && <span className="mt-6 block border-t-2 border-line pt-4 text-sm break-words whitespace-pre-line text-muted">{front}</span>}
      </button>
      <p id="flip-help" className="mt-3 text-center text-sm text-muted">{open ? "Did you know it?" : "Think of the answer, then press the card to turn it."}</p>
      <div className={`mt-3 grid grid-cols-2 gap-3 ${open ? "" : "invisible"}`}>
        <button type="button" className="btn" onClick={() => reply(false)}><Icon d={icons.close} /> No</button>
        <button type="button" className="btn btn-primary" onClick={() => reply(true)}><Icon d={icons.check} /> Yes</button>
      </div>
      <p className="mt-4 text-center text-xs text-subtle max-sm:hidden">Keys: Space turns the card, then 1 for no and 2 for yes.</p>
    </div>
  );
}

function CardForm({ card, onSave, onCancel }: { card?: Card; onSave: (q: string, a: string) => void; onCancel?: () => void }) {
  const [q, setQ] = useState(card?.q ?? "");
  const [a, setA] = useState(card?.a ?? "");
  const box = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={box}
      onSubmit={(e) => {
        e.preventDefault();
        if (!q.trim() || !a.trim()) return;
        onSave(q, a);
        if (card) return;
        setQ("");
        setA("");
        box.current?.querySelector("textarea")?.focus();
      }}
      // Enter makes a new line, so Ctrl and Enter saves.
      onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && box.current?.requestSubmit()}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Question" rows={3} value={q} onChange={setQ} maxLength={LONGEST} />
        <Field label="Answer" rows={3} value={a} onChange={setA} maxLength={LONGEST} />
      </div>
      <div className="mt-3 flex gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={!q.trim() || !a.trim()}>{card ? "Save" : <><Icon d={icons.plus} /> Add card</>}</button>
        {onCancel && <button type="button" className="btn btn-sm" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function AddMany({ room, onAdd }: { room: number; onAdd: (c: Card[]) => void }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const { cards, skipped } = readCards(text);
  const fit = cards.slice(0, room);
  return (
    <details className="card p-4">
      <summary className="cursor-pointer font-bold">Add many cards at once</summary>
      <div className="mt-3 space-y-3">
        <Field label="Paste a list" rows={5} value={text} onChange={(v) => { setText(v); setNote(""); }} placeholder={"photosynthesis - how plants make food\nmitosis - when one cell becomes two"} hint="One card on each line, with a tab, comma, semicolon or dash between the question and the answer." />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={!fit.length} onClick={() => { onAdd(fit); setText(""); setNote(`Added ${some(fit.length, "card")}.`); }}>{fit.length ? `Add ${some(fit.length, "card")}` : "Add cards"}</button>
          <label className="btn btn-sm cursor-pointer has-[:focus-visible]:outline-3">
            Open a file
            <input type="file" className="sr-only" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (f.size > 5e6) return setNote("That file is too large. Use one under 5 MB."); setText(await f.text()); setNote(""); }} />
          </label>
        </div>
        <p className="text-sm font-semibold" role="status">
          {note || (text.trim() ? (cards.length ? `First card: ${cards[0]!.q.slice(0, 60)} → ${cards[0]!.a.slice(0, 60)}` : "No line has both a question and an answer yet.") : "")}
          {cards.length > 0 && skipped > 0 && ` ${some(skipped, "line")} without an answer will be left out.`}
          {cards.length > room && ` A deck holds ${MOST.toLocaleString("en-US")} cards, so only the first ${room.toLocaleString("en-US")} will be added.`}
        </p>
      </div>
    </details>
  );
}

function Print({ deck }: { deck: Deck }) {
  const [way, setWay] = useState<Way>("both");
  const [paper, setPaper] = useState<"a4" | "letter">("a4");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (/^en-(US|CA)$/.test(navigator.language) && !/^(Africa|Europe|Asia)\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) setPaper("letter");
  }, []);
  const make = async () => {
    setBusy(true);
    setNote("");
    try {
      const { renderCards } = await import("../lib/print");
      const r = await renderCards(deck, way, paper);
      downloadBlob(new Blob([r.bytes as BlobPart], { type: "application/pdf" }), `${safe(deck.name)}.pdf`);
      setNote([`${some(r.pages, "page")}.`, r.missing.length ? `These characters can't be printed and were left out: ${r.missing.slice(0, 20).join(" ")}` : "", r.cut ? `${some(r.cut, "card")} had too much text, so the end is missing.` : ""].filter(Boolean).join(" "));
    } catch (e) {
      setNote((e as Error).message || "The PDF couldn't be made.");
    }
    setBusy(false);
  };
  return (
    <details className="card p-4">
      <summary className="cursor-pointer font-bold">Print or save the deck</summary>
      <div className="mt-3 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Printing" value={way} onChange={setWay} options={[{ value: "both", label: "Both sides, 8 cards a page" }, { value: "fold", label: "One side, 4 cards to fold" }]} />
          <Select label="Paper" value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "US Letter" }]} />
        </div>
        <p className="text-sm text-muted">{way === "both" ? "In the print window, choose both sides and flip on the long edge. Then cut along the lines." : "Cut along the full lines, then fold each card on the dashed one."}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || !deck.cards.length} onClick={() => void make()}>{busy ? <Spinner /> : <Icon d={icons.print} />} Printable PDF</button>
          <button type="button" className="btn btn-sm" disabled={!deck.cards.length} onClick={() => downloadBlob(new Blob([writeCsv(deck.cards)], { type: "text/csv" }), `${safe(deck.name)}.csv`)}><Icon d={icons.download} /> CSV file</button>
        </div>
        <p className="text-sm font-semibold" role="status">{note}</p>
      </div>
    </details>
  );
}

function DeckView({ deck, onChange, onBack, onDelete }: { deck: Deck; onChange: (f: (d: Deck) => Deck) => void; onBack: () => void; onDelete: () => void }) {
  const [study, setStudy] = useState<{ only: string[] | null; key: number } | null>(null);
  const [which, setWhich] = useState<"due" | "all">("due");
  const [swap, setSwap] = useState(false);
  const [editing, setEditing] = useState("");
  const [find, setFind] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [asking, setAsking] = useState(false);
  const cards = (f: (c: Card[]) => Card[]) => onChange((d) => ({ ...d, cards: f(d.cards) }));
  const today = dayOf(new Date());
  const due = deck.cards.filter((c) => isDue(c, today)).length;
  const next = deck.cards.map((c) => c.due).filter((d) => d > today).sort()[0];
  const words = find.trim().toLowerCase();
  const list = words ? deck.cards.filter((c) => `${c.q}\n${c.a}`.toLowerCase().includes(words)) : deck.cards;
  const go = (only: string[] | null) => setStudy({ only, key: Date.now() });

  if (study)
    return <Study key={study.key} deck={deck} only={study.only} swap={swap} onGrade={(id, right) => cards((l) => l.map((c) => (c.id === id ? grade(c, right, dayOf(new Date())) : c)))} onEnd={(again) => (again ? go(again) : setStudy(null))} />;
  return (
    <div className="space-y-5">
      <button type="button" className="btn btn-sm" onClick={onBack}><Icon d={icons.left} /> All decks</button>
      <div className="grid gap-5 lg:grid-cols-2">
        <Field label="Name of the deck" value={deck.name} onChange={(name) => onChange((d) => ({ ...d, name }))} maxLength={80} />
        <div className="card space-y-3 p-4">
          <p className="font-bold">{some(deck.cards.length, "card")}, {due} to study today</p>
          <Segmented label="Cards to study" value={which} onChange={setWhich} options={[{ value: "due", label: "For today" }, { value: "all", label: "All cards" }]} />
          <Check label="Show the answer side first" checked={swap} onChange={setSwap} />
          <button type="button" className="btn btn-primary w-full" disabled={!(which === "due" ? due : deck.cards.length)} onClick={() => go(which === "due" ? null : deck.cards.map((c) => c.id))}>Study {some(which === "due" ? due : deck.cards.length, "card")}</button>
          {which === "due" && !due && deck.cards.length > 0 && next && <p className="text-sm text-muted">You're done for today. The next cards come back on {new Date(`${next}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}.</p>}
        </div>
      </div>
      <div className="card p-4">
        {deck.cards.length >= MOST ? <p className="font-semibold">This deck is full. Start another one for more cards.</p> : <CardForm onSave={(q, a) => cards((l) => [...l, newCard(q, a)])} />}
      </div>
      <AddMany room={MOST - deck.cards.length} onAdd={(c) => cards((l) => [...l, ...c])} />
      <Print deck={deck} />
      {deck.cards.length > 0 && (
        <section aria-label="Cards">
          {deck.cards.length > 10 && <Field label="Find a card" value={find} onChange={(v) => { setFind(v); setShown(PAGE); }} />}
          <ul className="card mt-3 divide-y-2 divide-line">
            {list.slice(0, shown).map((c) => (
              <li key={c.id} className="p-3">
                {editing === c.id ? (
                  <CardForm card={c} onCancel={() => setEditing("")} onSave={(q, a) => { cards((l) => l.map((x) => (x.id === c.id ? { ...x, q: newCard(q, a).q, a: newCard(q, a).a } : x))); setEditing(""); }} />
                ) : (
                  <div className="flex items-start gap-2">
                    <div className="grid min-w-0 flex-1 gap-1 text-sm sm:grid-cols-2 sm:gap-4">
                      <p className="line-clamp-4 font-semibold break-words whitespace-pre-line">{c.q}</p>
                      <p className="line-clamp-4 break-words whitespace-pre-line text-muted">{c.a}</p>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm btn-icon shrink-0" onClick={() => setEditing(c.id)} aria-label={`Edit ${c.q.slice(0, 40)}`}><Icon d={icons.edit} /></button>
                    <button type="button" className="btn btn-ghost btn-sm btn-icon shrink-0" onClick={() => cards((l) => l.filter((x) => x.id !== c.id))} aria-label={`Delete ${c.q.slice(0, 40)}`}><Icon d={icons.trash} /></button>
                  </div>
                )}
              </li>
            ))}
            {!list.length && <li className="p-3 text-sm font-semibold">No card has those words.</li>}
          </ul>
          {list.length > shown && <button type="button" className="btn btn-sm mt-3" onClick={() => setShown(shown + PAGE * 4)}>Show more ({(list.length - shown).toLocaleString("en-US")} left)</button>}
        </section>
      )}
      <button type="button" className="btn btn-sm text-danger" onClick={() => setAsking(true)}><Icon d={icons.trash} /> Delete this deck</button>
      <ConfirmDialog open={asking} title={`Delete "${deck.name}"?`} confirmLabel="Delete" destructive onCancel={() => setAsking(false)} onConfirm={onDelete}>
        {some(deck.cards.length, "card")} will be gone for good. Save a CSV file first if you may want them again.
      </ConfirmDialog>
    </div>
  );
}

export default function Flashcards() {
  const { decks, update, failed } = useDecks();
  const [open, setOpen] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  if (!decks) return <div className="min-h-96" />;
  const deck = decks.find((d) => d.id === open);
  const add = (d: Deck) => {
    update((l) => [...l, d]);
    setOpen(d.id);
  };
  const today = dayOf(new Date());
  return (
    <div>
      {failed && <p className="card mb-5 border-danger p-4 font-semibold text-danger" role="alert">Your last change isn't saved, because this browser's storage is full or turned off. Download your decks before you close the page.{" "}<button type="button" className="underline" onClick={() => downloadBlob(new Blob([writeBackup(decks)], { type: "application/json" }), "flashcards-backup.json")}>Download</button></p>}
      {deck ? (
        <DeckView
          key={deck.id}
          deck={deck}
          onChange={(f) => update((l) => l.map((d) => (d.id === deck.id ? f(d) : d)))}
          onBack={() => setOpen("")}
          onDelete={() => {
            update((l) => l.filter((d) => d.id !== deck.id));
            setOpen("");
          }}
        />
      ) : (
        <div className="space-y-6">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              add({ id: uid(), name: name.trim(), cards: [] });
              setName("");
            }}
          >
            <Field className="min-w-48 flex-1" label="New deck" value={name} onChange={setName} maxLength={80} placeholder="Biology, chapter 3" />
            <button type="submit" className="btn btn-primary" disabled={!name.trim()}><Icon d={icons.plus} /> Create</button>
          </form>
          {decks.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Your decks">
              {decks.map((d) => {
                const due = d.cards.filter((c) => isDue(c, today)).length;
                return (
                  <li key={d.id}>
                    <button type="button" className="card lift h-full w-full cursor-pointer p-4 text-left" onClick={() => setOpen(d.id)}>
                      <span className="block font-bold break-words">{d.name || "Deck"}</span>
                      <span className="mt-1 block text-sm text-muted">{some(d.cards.length, "card")}{d.cards.length > 0 && (due ? `, ${due} to study today` : ", done for today")}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="card p-6 text-center">
              <p className="font-semibold">You have no decks yet. Name one above, or try the sample.</p>
              <button type="button" className="btn mt-4" onClick={() => add(sample())}>Try a sample deck</button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-sm" disabled={!decks.length} onClick={() => downloadBlob(new Blob([writeBackup(decks)], { type: "application/json" }), "flashcards-backup.json")}><Icon d={icons.download} /> Back up all decks</button>
            <label className="btn btn-sm cursor-pointer has-[:focus-visible]:outline-3">
              Open a backup
              <input
                type="file"
                className="sr-only"
                accept=".json,application/json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const list = readBackup(await f.text());
                  if (list) update((l) => [...l, ...list]);
                  setNote(list ? `Added ${some(list.length, "deck")}.` : "That isn't a backup from this page. For a list of cards, make a deck and use \"Add many cards at once\".");
                }}
              />
            </label>
            <p className="text-sm font-semibold" role="status">{note}</p>
          </div>
          <p className="text-sm text-muted">Decks are saved in this browser, on this device only. Clearing the browser's data deletes them, so keep a backup of the ones that matter.</p>
        </div>
      )}
    </div>
  );
}
