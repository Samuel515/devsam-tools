import { useEffect, useId, useMemo, useState } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { Field, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useCopy } from "@devsam/ui/react/ui";
import { renderSvg, svgToPng } from "../lib/qr";
import { buttonHtml, chatLink, countries, MOST, readNumber, type Country } from "../lib/whatsapp";

const LOOK = { fg: "#111111", bg: "#ffffff", transparent: false, dots: "square", eyes: "square", margin: 4, ecc: "M" } as const;

/** The visitor's country, as far as their settings show it. */
function guess(known: Set<string>): Country {
  // Most phones in Nigeria are set to American or British English, so the time zone says more.
  if (Intl.DateTimeFormat().resolvedOptions().timeZone === "Africa/Lagos") return "NG";
  const region = new Intl.Locale(navigator.language || "en").region ?? "";
  return known.has(region) ? (region as Country) : "NG";
}

export default function WhatsAppLink() {
  const [to, setTo] = useState<"number" | "anyone">("number");
  const [list, setList] = useState<ReturnType<typeof countries>>([{ value: "NG", name: "Nigeria", code: "234" }]);
  const [country, setCountry] = useState<Country>("NG");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [label, setLabel] = useState("Chat on WhatsApp");
  const one = useCopy(), two = useCopy();
  const id = useId();
  // Country names come from the browser, so the list is only made here.
  useEffect(() => {
    const all = countries();
    setList(all);
    setCountry(guess(new Set(all.map((c) => c.value))));
  }, []);

  const number = to === "number" ? readNumber(phone, country) : null;
  const url = to === "anyone" ? chatLink("", message) : number?.ok ? chatLink(number.digits, message) : "";
  const svg = useMemo(() => {
    try {
      return url ? renderSvg(url, LOOK).svg : "";
    } catch {
      return null;
    }
  }, [url]);
  const name = number?.ok ? `whatsapp-${number.digits}` : "whatsapp-message";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="min-w-0 space-y-4" aria-label="Chat details">
        <Segmented label="Who gets the message" value={to} onChange={setTo} options={[{ value: "number", label: "Chat with a number" }, { value: "anyone", label: "Message to share" }]} />
        {to === "number" ? (
          <>
            <Select label="Country" value={country} onChange={setCountry} options={list.map((c) => ({ value: c.value, label: `${c.name} (+${c.code})` }))} />
            <div>
              <label className="field-label" htmlFor={id}>WhatsApp number</label>
              <input id={id} className="input" type="tel" autoComplete="off" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0801 234 5678" aria-describedby={`${id}-h`} />
              <p id={`${id}-h`} className="mt-1 text-sm" role="status">
                {!number ? (
                  <span className="text-subtle">Type it the way you normally do. The country code is added for you.</span>
                ) : !number.ok ? (
                  <span className="font-semibold text-danger">{number.why}</span>
                ) : number.odd ? (
                  <span className="font-semibold">{number.shown} ({number.country}). Numbers there don't usually look like this, so check the digits.</span>
                ) : (
                  <span className="font-semibold">{number.shown} ({number.country})</span>
                )}
              </p>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted">Whoever opens the link chooses which of their own chats to send your message to. Use it for invitations and "tell a friend" links.</p>
        )}
        <Field label={to === "number" ? "Message already typed in (optional)" : "Message"} value={message} onChange={setMessage} rows={4} maxLength={MOST} placeholder="Hi, I'd like to place an order." hint="People can change it before they send it. *Stars* make text bold in WhatsApp." />
      </section>
      <section className="min-w-0 space-y-5" aria-label="Your link">
        <div className="card p-4 sm:p-5">
          <label className="field-label" htmlFor={`${id}-l`}>Link</label>
          <input id={`${id}-l`} className="input font-mono text-sm" readOnly value={url} placeholder="https://wa.me/…" onFocus={(e) => e.target.select()} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={!url} onClick={() => void one.copy(url)}><Icon d={one.copied ? icons.check : icons.copy} /> {one.copied ? "Copied" : "Copy link"}</button>
            {url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer">Test it</a>}
          </div>
        </div>
        <div className="card flex flex-wrap items-center gap-4 p-4 sm:p-5">
          <div className="grid size-40 shrink-0 place-items-center overflow-hidden rounded-lg border-2 border-ink bg-white p-1 text-center text-xs text-[#555]">
            {svg ? <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="QR code for the link" className="size-full" /> : svg === null ? "This message is too long for a QR code." : "The QR code appears here."}
          </div>
          <div className="space-y-2">
            <p className="font-bold">QR code</p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-sm" disabled={!svg} onClick={async () => downloadBlob(await svgToPng(svg!, 1024), `${name}.png`)}><Icon d={icons.download} /> PNG</button>
              <button type="button" className="btn btn-sm" disabled={!svg} onClick={() => downloadBlob(new Blob([svg!], { type: "image/svg+xml" }), `${name}.svg`)}><Icon d={icons.download} /> SVG</button>
            </div>
          </div>
        </div>
        <details className="card p-4 sm:p-5">
          <summary className="cursor-pointer font-bold">Button for a website</summary>
          <div className="mt-3 space-y-3">
            <Field label="Text on the button" value={label} onChange={setLabel} maxLength={60} />
            <pre className="max-h-40 overflow-auto rounded-lg border-2 border-ink bg-sunken p-3 text-xs whitespace-pre-wrap [overflow-wrap:anywhere]">{url ? buttonHtml(url, label) : "Fill in the details first."}</pre>
            <button type="button" className="btn btn-sm" disabled={!url} onClick={() => void two.copy(buttonHtml(url, label))}><Icon d={two.copied ? icons.check : icons.copy} /> {two.copied ? "Copied" : "Copy HTML"}</button>
          </div>
        </details>
      </section>
    </div>
  );
}
