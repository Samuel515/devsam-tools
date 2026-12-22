import { useEffect, useMemo, useState } from "react";
import { Check, Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useCopy } from "@devsam/ui/react/ui";
import { downloadBlob } from "@devsam/ui/lib/files";
import { inspect, make, style, type Style, type Version } from "../lib/uuid";

const MOST = 10_000;
/** More lines than this on the page would only slow it down. */
const SHOWN = 500;

export function UuidTool() {
  const [version, setVersion] = useState<Version>("4");
  const [amount, setAmount] = useState("5");
  const [look, setLook] = useState<Style>({ upper: false, hyphens: true, wrap: "none" });
  const [again, setAgain] = useState(0);
  // Made after loading, so they aren't the ones from when the page was built.
  const [ids, setIds] = useState<string[]>([]);
  const [pasted, setPasted] = useState("");
  const { copied, copy } = useCopy();

  const n = /^\d+$/.test(amount.trim()) ? Number(amount) : 0;
  const ok = n >= 1 && n <= MOST;
  useEffect(() => {
    if (ok) setIds(make(version, n));
  }, [version, n, ok, again]);
  const list = useMemo(() => ids.map((id) => style(id, look)), [ids, look]);
  const facts = useMemo(() => (pasted.trim() ? inspect(pasted) : undefined), [pasted]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="min-w-0 space-y-4">
          <div>
            <span className="field-label">Version</span>
            <Segmented label="Version" value={version} onChange={setVersion} options={[{ value: "4", label: "4: random" }, { value: "7", label: "7: sorts by time" }]} />
          </div>
          <Field label="How many?" value={amount} onChange={setAmount} inputMode="numeric" maxLength={6} hint={ok ? undefined : <span className="font-semibold text-danger">Use a number from 1 to {MOST.toLocaleString("en")}.</span>} />
          <div className="space-y-2">
            <Check label="Capital letters" checked={look.upper} onChange={(upper) => setLook({ ...look, upper })} />
            <Check label="Hyphens" checked={look.hyphens} onChange={(hyphens) => setLook({ ...look, hyphens })} />
          </div>
          <Select label="Around each one" value={look.wrap} onChange={(wrap) => setLook({ ...look, wrap })} options={[{ value: "none", label: "Nothing" }, { value: "quotes", label: 'Quotes: "…"' }, { value: "braces", label: "Braces: {…}" }]} />
          <button type="button" className="btn btn-primary" disabled={!ok} onClick={() => setAgain(again + 1)}>
            <Icon d={icons.rotate} /> Make new ones
          </button>
        </div>
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{list.length === 1 ? "1 UUID" : `${list.length.toLocaleString("en")} UUIDs`}</h2>
            <div className="flex gap-2">
              <button type="button" className="btn btn-sm" disabled={!list.length} onClick={() => void copy(list.join("\n"))}>
                <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : list.length > 1 ? "Copy all" : "Copy"}
              </button>
              <button type="button" className="btn btn-sm" disabled={!list.length} onClick={() => downloadBlob(new Blob([`${list.join("\n")}\n`], { type: "text/plain" }), "uuids.txt")}>
                <Icon d={icons.download} /> Save
              </button>
            </div>
          </div>
          <pre className="h-72 overflow-auto rounded-xl border-[2.5px] border-ink bg-elev p-3 font-mono text-[13px] leading-loose select-text" tabIndex={0} role="region" aria-label="UUIDs">{list.slice(0, SHOWN).join("\n")}</pre>
          {list.length > SHOWN && <p className="mt-1 text-xs text-subtle">The first {SHOWN} are shown. Copy and Save include all of them.</p>}
        </div>
      </div>
      <section className="border-t-2 border-ink pt-5" aria-labelledby="read-title">
        <h2 id="read-title" className="mb-3 font-bold">Read a UUID</h2>
        <Field label="Paste a UUID or GUID to see its version and time" value={pasted} onChange={setPasted} autoComplete="off" maxLength={200} className="[&_input]:font-mono" />
        <div className="mt-3" role="status">
          {facts === null && <p className="font-semibold text-danger">This isn't a UUID. It should have 32 digits, from 0 to 9 and a to f.</p>}
          {facts && (
            <div className="space-y-1">
              <p className="font-bold">{facts.title}</p>
              <p className="text-sm">{facts.note}</p>
              {facts.time && <p className="text-sm font-semibold">Made on {facts.time.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "medium" })} (your time)</p>}
              <p className="font-mono text-[13px] break-all">{facts.id}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
