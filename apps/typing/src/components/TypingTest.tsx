import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { celebrateResult } from "@devsam/ui/lib/celebrate";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { accuracy, count, finished, noKeys, score, tidy, toWords, worst, wpm, type Keys } from "../lib/score";
import { more, type Source } from "../lib/text";

const TIMES = [15, 30, 60, 120, 300];
type What = Source | "own";
type Result = { speed: number; raw: number; accuracy: number; words: number; wrongWords: number; seconds: number; missed: [string, number][]; best: number | null };
type Best = Record<string, number>;
const round = (n: number) => Math.round(n);
const keyName = (k: string) => (k === " " ? "Space" : k);

/** One word. Only the word being typed and the ones just changed draw again. */
const Word = memo(function Word({ want, typed, state }: { want: string; typed: string; state: "done" | "now" | "later" }) {
  const wrong = state === "done" && typed !== want;
  return (
    <span className={`inline-block ${wrong ? "underline decoration-danger decoration-2 underline-offset-4" : ""}`} data-now={state === "now" || undefined}>
      {[...want].map((ch, i) => {
        const t = typed[i];
        const next = state === "now" && i === typed.length;
        return (
          <span key={i} className={`${t === undefined ? (state === "done" ? "text-danger" : "text-subtle") : t === ch ? "text-fg" : "bg-danger text-bg"} ${next ? "rounded-sm bg-yellow !text-[#111]" : ""}`}>
            {ch}
          </span>
        );
      })}
      {typed.length > want.length && <span className="bg-danger text-bg">{typed.slice(want.length)}</span>}
      {state === "now" && typed.length >= want.length && <span className="rounded-sm bg-yellow">&nbsp;</span>}
    </span>
  );
});

export default function TypingTest() {
  const [what, setWhat] = useState<What>("words");
  const [seconds, setSeconds] = useState(60);
  const [own, setOwn] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [left, setLeft] = useState(60);
  const [result, setResult] = useState<Result | null>(null);
  const [focused, setFocused] = useState(false);
  const [bests, setBests] = useStored<Best>("devsam-typing", {});
  const began = useRef(0);
  const keys = useRef<Keys>(noKeys());
  const box = useRef<HTMLTextAreaElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const report = useRef<HTMLDivElement>(null);
  const running = began.current > 0 && !result;

  const reset = useCallback((list: string[], limit: number) => {
    began.current = 0;
    keys.current = noKeys();
    setWords(list);
    setTyped("");
    setResult(null);
    setLeft(limit);
    if (view.current) view.current.scrollTop = 0;
  }, []);
  const listFor = (w: What, text: string) => (w === "own" ? toWords(text) : more(w, 120));

  // The words are picked at random, so they can't be part of the page that was built.
  useEffect(() => reset(more("words", 120), 60), [reset]);

  const end = (text: string, ms: number) => {
    const s = score(words, text);
    const name = `${what}-${seconds}`;
    const speed = wpm(s.right, ms);
    const before = bests[name] ?? null;
    // Someone's own text differs each time, so a best score would mean nothing.
    if (what !== "own" && speed > (before ?? 0)) setBests({ ...bests, [name]: speed });
    setResult({ speed, raw: wpm(s.all, ms), accuracy: accuracy(keys.current), words: s.words, wrongWords: s.wrongWords, seconds: ms / 1000, missed: worst(keys.current), best: what === "own" ? null : before });
    box.current?.blur();
  };
  // The timer below always needs the newest version.
  const latest = useRef({ end, typed });
  latest.current = { end, typed };

  const active = typed !== "" || began.current > 0;
  useEffect(() => {
    if (!active || result) return;
    const t = setInterval(() => {
      if (!began.current) return;
      const ms = performance.now() - began.current;
      if (ms >= seconds * 1000) latest.current.end(latest.current.typed, seconds * 1000);
      else setLeft(Math.ceil(seconds - ms / 1000));
    }, 100);
    return () => clearInterval(t);
  }, [active, result, seconds]);

  useEffect(() => {
    if (!result) return;
    report.current?.focus();
    if (result.best !== null && result.speed > result.best) celebrateResult(report.current);
  }, [result]);

  const type = (raw: string) => {
    if (result || !words.length) return;
    const now = performance.now();
    const text = tidy(raw);
    if (text === typed) return;
    if (!began.current) began.current = now;
    const ms = now - began.current;
    // Keys pressed after the time is up don't count.
    if (ms >= seconds * 1000) return;
    keys.current = count(keys.current, words, typed, text);
    setTyped(text);
    if (what === "own") {
      // The first key starts the clock, so a one-letter text would take no time.
      if (finished(words, text)) end(text, Math.max(ms, 100));
    } else if (text.split(" ").length > words.length - 60) setWords((w) => [...w, ...more(what, 120, w)]);
  };

  const parts = typed.split(" ");
  const place = parts.length - 1;
  // Keeps the current line second from the top.
  useLayoutEffect(() => {
    const v = view.current;
    const word = v?.querySelector<HTMLElement>("[data-now]");
    if (v && word) v.scrollTop = Math.max(0, word.offsetTop - word.offsetHeight * 1.15);
  }, [place, words, result]);

  const again = () => {
    reset(listFor(what, own), seconds);
    box.current?.focus();
  };
  const speedNow = running ? wpm(score(words, typed).right, performance.now() - began.current) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <span className="field-label">Type</span>
          <Segmented label="Type" value={what} onChange={(w) => { setWhat(w); reset(listFor(w, own), seconds); }} options={[{ value: "words", label: "Words" }, { value: "sentences", label: "Sentences" }, { value: "own", label: "My text" }]} />
        </div>
        <Select label={what === "own" ? "Time limit" : "Time"} value={String(seconds)} onChange={(v) => { setSeconds(Number(v)); reset(listFor(what, own), Number(v)); }} options={TIMES.map((t) => ({ value: String(t), label: t < 60 ? `${t} seconds` : t === 60 ? "1 minute" : `${t / 60} minutes` }))} />
        <button type="button" className="btn" onClick={again}>
          <Icon d={icons.rotate} /> {what === "own" ? "Start again" : "New text"}
        </button>
      </div>

      {what === "own" && !active && !result && <Field label="Your text" value={own} rows={4} maxLength={20_000} onChange={(t) => { setOwn(t); reset(toWords(t), seconds); }} hint="Paste or write what you want to practise. Line breaks become spaces." />}

      {!result && (
        <>
          <div className="flex items-baseline gap-6">
            <p><strong className="block text-3xl tabular-nums" role="timer">{left}</strong> <span className="text-muted">seconds left</span></p>
            <p><strong className="block text-3xl tabular-nums">{running && seconds - left >= 3 ? round(speedNow) : "–"}</strong> <span className="text-muted">words a minute</span></p>
          </div>
          {words.length > 0 ? (
            <div className="card relative p-4 sm:p-6" style={focused ? { outline: "3px solid var(--ink)", outlineOffset: 3 } : undefined}>
              <div ref={view} className="relative overflow-hidden font-mono text-xl leading-relaxed sm:text-2xl sm:leading-relaxed" style={{ height: "4.9em" }}>
                <p className="flex flex-wrap" style={{ columnGap: "0.6em" }}>
                  {words.map((w, i) => (
                    <Word key={i} want={w} typed={parts[i] ?? ""} state={i < place ? "done" : i === place ? "now" : "later"} />
                  ))}
                </p>
              </div>
              {!active && !focused && <p className="mt-3 text-sm font-semibold">Click or tap the text, then start typing. The clock starts with your first key.</p>}
              <textarea
                ref={box}
                aria-label="Type the text shown here"
                className="absolute inset-0 size-full cursor-text resize-none text-base opacity-0"
                value={typed}
                onChange={(e) => type(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                // Typing always goes on at the end.
                onSelect={(e) => {
                  const t = e.currentTarget;
                  if (t.selectionEnd !== t.value.length || t.selectionStart !== t.selectionEnd) t.setSelectionRange(t.value.length, t.value.length);
                }}
                onPaste={(e) => e.preventDefault()}
                onDrop={(e) => e.preventDefault()}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-gramm="false"
              />
            </div>
          ) : (
            <p className="card p-5 font-semibold">{what === "own" ? "Add your text above to begin." : "Picking words…"}</p>
          )}
        </>
      )}

      {result && (
        <div ref={report} tabIndex={-1} className="card space-y-5 p-4 outline-none sm:p-6" aria-label="Your result" role="region">
          <div className="flex flex-wrap gap-x-10 gap-y-4">
            <p><strong className="block text-5xl font-bold">{round(result.speed)}</strong> words a minute</p>
            <p><strong className="block text-5xl font-bold">{Math.floor(result.accuracy)}%</strong> accuracy</p>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            {[
              ["Before mistakes", `${round(result.raw)} a minute`],
              ["Words finished", String(result.words)],
              ["Words with a mistake", String(result.wrongWords)],
              ["Time", `${Math.round(result.seconds)} seconds`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd className="text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          {result.missed.length > 0 && (
            <div>
              <p className="font-bold">Keys to practise</p>
              <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                {result.missed.map(([k, v]) => (
                  <li key={k}><kbd className="kbd">{keyName(k)}</kbd> missed {v === 1 ? "once" : `${v} times`}</li>
                ))}
              </ul>
            </div>
          )}
          {what !== "own" && (
            <p className="text-sm">{result.best === null ? "This is your first result for this test. It's saved on this device." : result.speed > result.best ? `A new best. The last one was ${round(result.best)}.` : `Your best for this test is ${round(result.best)}.`}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={() => { again(); setTimeout(() => box.current?.focus()); }}>Try again</button>
            {Object.keys(bests).length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setBests({})}>Clear my best scores</button>}
          </div>
        </div>
      )}
    </div>
  );
}
