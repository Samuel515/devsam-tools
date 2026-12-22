import { useMemo, useState } from "react";
import { Check, Field } from "@devsam/ui/react/form";
import { Icon, icons, Spinner, useCopy } from "@devsam/ui/react/ui";
import { useWorker } from "@devsam/ui/react/worker";
import { literal, MOST, pieces, SHOWN, unwrap } from "../lib/regex";
import type { In, Out } from "../lib/regex.worker";

const FLAGS = [
  { flag: "g", name: "Find all", hint: "Without it, only the first match" },
  { flag: "i", name: "Ignore capitals", hint: "A matches a" },
  { flag: "m", name: "Each line", hint: "^ and $ match at every line" },
  { flag: "s", name: "Dot matches all", hint: ". also matches line breaks" },
  { flag: "u", name: "Unicode", hint: "Needed for \\p{L}, and treats emoji as one character" },
  { flag: "y", name: "Sticky", hint: "Each match must start where the last one ended" },
];
const EXAMPLES = [
  { name: "Email address", pattern: "[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+", text: "Write to ada@example.com or sales.team@shop.example.ng before Friday." },
  { name: "Date with named groups", pattern: "(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})", text: "Opened 2026-01-05, closed 2026-12-22." },
  { name: "Nigerian mobile number", pattern: "(?:\\+234|\\b0)[789][01]\\d{8}\\b", text: "Call 08031234567 or +2348031234567. Not 12345." },
  { name: "Web link", pattern: "https?:\\/\\/[^\\s<>\"]+", text: "See https://devsamtools.com/regex-tester/ and http://example.com/a?b=1 today." },
  { name: "Repeated word", pattern: "\\b(\\w+)\\s+\\1\\b", text: "This is is a common typing mistake in the the text." },
];
const SHEET: [string, string][] = [
  [".", "Any character except a line break"], ["\\d \\D", "A digit, or anything but a digit"], ["\\w \\W", "A letter A to Z, digit or _, or anything else"], ["\\s \\S", "A space, tab or line break, or anything else"],
  ["[abc]", "One of a, b or c"], ["[^abc]", "Anything except a, b or c"], ["[a-z]", "A letter from a to z"], ["a|b", "a or b"],
  ["^ $", "Start and end of the text"], ["\\b", "Edge of a word"], ["a? a* a+", "0 or 1, 0 or more, 1 or more"], ["a{2,4}", "Between 2 and 4"],
  ["a+?", "As few as possible"], ["(…)", "Group, and remember it"], ["(?:…)", "Group without remembering"], ["(?<name>…)", "Group with a name"],
  ["\\1", "The same text as group 1"], ["(?=…) (?!…)", "Followed by, not followed by"], ["(?<=…) (?<!…)", "Preceded by, not preceded by"], ["\\.", "A real full stop"],
];

const show = (s: string | undefined) => (s === undefined ? <em className="text-subtle">took no part</em> : s === "" ? <em className="text-subtle">empty</em> : <span className="break-all whitespace-pre-wrap">{s}</span>);

export default function RegexTester() {
  const [pattern, setPattern] = useState(EXAMPLES[1]!.pattern);
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState(EXAMPLES[1]!.text);
  const [replacing, setReplacing] = useState(false);
  const [replacement, setReplacement] = useState("$<day>/$<month>/$<year>");
  const code = useCopy();
  const result = useCopy();

  const input = useMemo<Omit<In, "id"> | null>(() => (pattern ? { pattern, flags, text, replacement: replacing ? replacement : undefined } : null), [pattern, flags, text, replacing, replacement]);
  const { done, busy, slow, failed } = useWorker<Omit<In, "id">, Out>(() => new Worker(new URL("../lib/regex.worker.ts", import.meta.url), { type: "module" }), input, 2000, 80);
  const found = done?.out.result;
  const error = done?.out.error;
  const cut = useMemo(() => (done && found ? pieces(done.input.text.slice(0, SHOWN), found.matches.filter((m) => m.index + m.text.length <= SHOWN)) : []), [done, found]);

  const typed = (v: string, pasted: boolean) => {
    const w = pasted ? unwrap(v) : null;
    if (w) {
      setPattern(w.pattern);
      setFlags(w.flags.replace(/[^gimsuy]/g, ""));
    } else setPattern(v);
  };
  const toggle = (f: string) => setFlags(FLAGS.map((x) => x.flag).filter((x) => (x === f ? !flags.includes(x) : flags.includes(x))).join(""));
  const example = (e: (typeof EXAMPLES)[number]) => {
    setPattern(e.pattern);
    setText(e.text);
    setFlags("g");
    setReplacing(false);
  };
  const total = found?.matches.length ?? 0;
  const status = !pattern ? "Type an expression to start." : slow ? "" : error ? "" : total ? `${found!.more ? `The first ${MOST.toLocaleString("en")}` : total.toLocaleString("en")} ${total === 1 ? "match" : "matches"}` : found ? "No match" : "";

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <label className="block">
          <span className="field-label">Regular expression</span>
          <span className="flex items-center gap-2 font-mono">
            <span aria-hidden="true" className="text-lg text-subtle">/</span>
            <input className="input min-w-0 flex-1 font-mono" value={pattern} onChange={(e) => typed(e.target.value, /^insertFrom(Paste|Drop)$/.test((e.nativeEvent as InputEvent).inputType))} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" aria-invalid={!!error} aria-describedby="regex-state" />
            <span aria-hidden="true" className="text-lg text-subtle">/{flags}</span>
          </span>
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Flags">
          {FLAGS.map((f) => (
            <button key={f.flag} type="button" className="btn btn-sm aria-pressed:bg-yellow aria-pressed:text-[#111]" aria-pressed={flags.includes(f.flag)} title={f.hint} onClick={() => toggle(f.flag)}>
              <span className="font-mono">{f.flag}</span> {f.name}
            </button>
          ))}
        </div>
        <div id="regex-state" className="flex min-h-9 flex-wrap items-center gap-3" aria-live="polite">
          {error && <p className="text-sm font-semibold text-danger">{error}</p>}
          {slow && <p className="text-sm font-semibold text-danger">Stopped after 2 seconds. This expression tries too many combinations on this text. Look for a repeat inside a repeat, such as (a+)+.</p>}
          {failed && <p className="text-sm font-semibold text-danger">The tester couldn't start. Check your connection and reload the page.</p>}
          {status && <p className="text-sm font-bold">{status}</p>}
          {busy && <Spinner />}
          {found && pattern && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void code.copy(literal(pattern, flags))}>
              <Icon d={code.copied ? icons.check : icons.copy} /> {code.copied ? "Copied" : "Copy as code"}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <label className="block min-w-0">
          <span className="field-label">Test text</span>
          <textarea className="textarea h-64 font-mono text-[13px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        </label>
        <div className="min-w-0">
          <p className="field-label">Matches in the text</p>
          <div tabIndex={0} role="region" aria-label="Text with its matches highlighted" className="h-64 overflow-auto rounded-xl border-[2.5px] border-ink bg-elev p-3 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap">
            {cut.length ? cut.map((p, i) => (p.match < 0 ? p.text : p.text ? <mark key={i} className={`rounded-sm text-[#111] ${p.match % 2 ? "bg-[#9fe0c0]" : "bg-yellow"}`}>{p.text}</mark> : <span key={i} aria-hidden="true" className="border-l-2 border-danger" />)) : (done?.input.text ?? text).slice(0, SHOWN)}
          </div>
          {text.length > SHOWN && <p className="mt-1 text-xs text-subtle">Shows the first {SHOWN.toLocaleString("en")} characters. All of the text is searched.</p>}
        </div>
      </div>

      <div className="space-y-3">
        <Check label="Replace the matches" checked={replacing} onChange={setReplacing} />
        {replacing && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Field label="Replace with" value={replacement} onChange={setReplacement} hint={<>Use $1 or $&lt;name&gt; for a group, $&amp; for the whole match, and $$ for a dollar sign.</>} />
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="field-label">Result</p>
                <button type="button" className="btn btn-ghost btn-sm" disabled={found?.replaced === undefined} onClick={() => void result.copy(found!.replaced!)}>
                  <Icon d={result.copied ? icons.check : icons.copy} /> {result.copied ? "Copied" : "Copy"}
                </button>
              </div>
              <textarea className="textarea h-32 font-mono text-[13px]" readOnly aria-label="Text after replacing" value={found?.replaced ?? ""} />
            </div>
          </div>
        )}
      </div>

      {!!total && (
        <div>
          <p className="field-label">Details{total > 100 ? " of the first 100" : ""}</p>
          <div className="max-h-96 overflow-auto rounded-xl border-[2.5px] border-ink bg-elev" tabIndex={0} role="region" aria-label="Match details">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="sticky top-0 bg-sunken">
                <tr>
                  <th className="p-2">No.</th>
                  <th className="p-2">Starts at</th>
                  <th className="p-2">Match</th>
                  <th className="p-2">Groups</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[13px]">
                {found!.matches.slice(0, 100).map((m, i) => (
                  <tr key={i} className="border-t border-line align-top">
                    <td className="p-2">{i + 1}</td>
                    <td className="p-2">{m.index}</td>
                    <td className="p-2">{show(m.text)}</td>
                    <td className="p-2">
                      {m.groups.map((g, k) => {
                        const name = Object.keys(m.names)[k];
                        // Names are only lined up with numbers when every group has one.
                        return <span key={k} className="block"><span className="text-subtle">{k + 1}{name && Object.keys(m.names).length === m.groups.length ? ` ${name}` : ""}:</span> {show(g)}</span>;
                      })}
                      {Object.keys(m.names).length > 0 && Object.keys(m.names).length !== m.groups.length && Object.entries(m.names).map(([k, g]) => <span key={k} className="block"><span className="text-subtle">{k}:</span> {show(g)}</span>)}
                      {!m.groups.length && <span className="text-subtle">none</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
        <div>
          <p className="field-label">Examples</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e.name} type="button" className="btn btn-sm" onClick={() => example(e)}>{e.name}</button>
            ))}
          </div>
        </div>
        <details className="card self-start p-3">
          <summary className="cursor-pointer font-bold">Cheat sheet</summary>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {SHEET.map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <dt className="w-28 shrink-0 font-mono font-semibold">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </div>
  );
}
