import { useMemo, useState } from "react";
import { Colours, Field, Group, Select, Workbench } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useCopy, useStored } from "@devsam/ui/react/ui";
import { celebrateResult } from "@devsam/ui/lib/celebrate";
import { emptySignature, fonts, GMAIL_LIMIT, problems, sampleSignature, signatureHtml, signatureText, type FontKey, type Layout, type Signature } from "../lib/signature";

const presets = [
  { value: "#1f3a5f", name: "Navy" },
  { value: "#111111", name: "Black" },
  { value: "#0f5c5c", name: "Teal" },
  { value: "#1b5e3b", name: "Green" },
  { value: "#8a1c3b", name: "Wine" },
  { value: "#4b2a7b", name: "Purple" },
];

const steps = {
  gmail: ["Press Copy signature.", "In Gmail on a computer, open Settings, then See all settings.", "On the General tab, find Signature and press Create new. Give it a name.", "Click in the box, paste, and choose where to use it under Signature defaults.", "Scroll down and press Save Changes."],
  outlook: ["Press Copy signature.", "In new Outlook or Outlook on the web, open Settings, then Accounts, then Signatures.", "Add a signature and give it a name.", "Paste into the editing box, choose when to use it, and press Save."],
  classic: ["Press Copy signature.", "In classic Outlook for Windows, open a new message.", "On the Message menu, choose Signature, then Signatures.", "Press New, name it, and paste into the edit box.", "Choose it as the default for new messages and replies, and press OK."],
};

/** Copies formatted text. Falls back to selecting it for browsers without the newer clipboard. */
async function copyRich(html: string, text: string) {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      return;
    } catch {}
  }
  const box = document.createElement("div");
  box.innerHTML = html;
  box.style.cssText = "position:fixed;left:-9999px;top:0;background:#fff";
  document.body.appendChild(box);
  const range = document.createRange();
  range.selectNodeContents(box);
  const sel = getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
  const ok = document.execCommand("copy");
  sel?.removeAllRanges();
  box.remove();
  if (!ok) throw new Error("Your browser blocked copying. Use Copy HTML code instead.");
}

export default function SignatureMaker() {
  const [stored, setStored] = useStored<Signature>("devsam-signature", emptySignature);
  const [app, setApp] = useState<keyof typeof steps>("gmail");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const code = useCopy();
  const s = useMemo(() => ({ ...emptySignature, ...stored }), [stored]);
  const set = (patch: Partial<Signature>) => {
    setDone(false);
    setStored((x) => ({ ...emptySignature, ...x, ...patch }));
  };

  const started = [s.name, s.role, s.company, s.phone, s.email, s.website].some((x) => x.trim());
  const shown = started ? s : { ...sampleSignature, layout: s.layout, font: s.font, accent: s.accent };
  const html = signatureHtml(shown);
  const wrong = problems(s);
  const ready = started && !wrong.length;

  const copy = async () => {
    setError("");
    try {
      await copyRich(html, signatureText(s));
      setDone(true);
      celebrateResult();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const form = (
    <>
      <Group title="You" open>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={s.name} onChange={(name) => set({ name })} autoComplete="name" />
          <Field label="Role" value={s.role} onChange={(role) => set({ role })} autoComplete="organization-title" />
          <Field label="Company" value={s.company} onChange={(company) => set({ company })} autoComplete="organization" />
          <Field label="Phone" value={s.phone} onChange={(phone) => set({ phone })} inputMode="tel" autoComplete="tel" />
          <Field label="Email" value={s.email} onChange={(email) => set({ email })} inputMode="email" autoComplete="email" />
          <Field label="Website" value={s.website} onChange={(website) => set({ website })} inputMode="url" placeholder="example.com" />
          <Field className="sm:col-span-2" label="Address" value={s.address} onChange={(address) => set({ address })} />
        </div>
      </Group>
      <Group title="Links">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="LinkedIn" value={s.linkedin} onChange={(linkedin) => set({ linkedin })} placeholder="linkedin.com/in/you" />
          <Field label="Instagram" value={s.instagram} onChange={(instagram) => set({ instagram })} placeholder="@you" />
          <Field label="X" value={s.x} onChange={(x) => set({ x })} placeholder="@you" />
          <Field label="Facebook" value={s.facebook} onChange={(facebook) => set({ facebook })} placeholder="facebook.com/you" />
          <Field label="WhatsApp" value={s.whatsapp} onChange={(whatsapp) => set({ whatsapp })} inputMode="tel" placeholder="+234 800 000 0000" />
        </div>
      </Group>
      <Group title="Logo">
        <Field label="Logo web address" value={s.logo} onChange={(logo) => set({ logo })} inputMode="url" placeholder="https://example.com/logo.png" hint="The picture must already be online, such as on your website, so people you email can load it. No link? Leave this empty and add the picture inside Gmail or Outlook after pasting." />
        <label className="block">
          <span className="field-label">Logo width: {s.logoWidth}px</span>
          <input type="range" min={30} max={300} step={5} value={s.logoWidth} onChange={(e) => set({ logoWidth: Number(e.target.value) })} />
        </label>
      </Group>
      <button type="button" className="btn btn-sm" disabled={!started} onClick={() => set({ ...emptySignature, layout: s.layout, font: s.font, accent: s.accent })}>
        Clear details
      </button>
    </>
  );

  const preview = (
    <>
      <div>
        <span className="field-label">Layout</span>
        <Segmented<Layout> label="Layout" value={s.layout} onChange={(layout) => set({ layout })} options={[{ value: "bar", label: "Bar" }, { value: "side", label: "Side" }, { value: "stacked", label: "Stacked" }, { value: "compact", label: "Compact" }]} />
      </div>
      <Select<FontKey> className="max-w-52" label="Font" value={s.font} onChange={(font) => set({ font })} options={(Object.keys(fonts) as FontKey[]).map((k) => ({ value: k, label: fonts[k].name }))} />
      <Colours label="Colour" value={s.accent} onChange={(accent) => set({ accent })} presets={presets} />

      <div className="overflow-hidden rounded-xl border-[2.5px] border-ink bg-white text-[#333]">
        <p className="border-b-2 border-[#ddd] px-4 py-2 text-xs font-semibold text-[#555]">{started ? "Your signature" : "Sample signature"}</p>
        {/* A frame keeps this page's styles away, so the preview matches an email. */}
        <iframe title="Signature preview" sandbox="" className="block h-60 w-full" srcDoc={`<!doctype html><body style="margin:16px;background:#fff"><p style="font:13px Arial;color:#777;margin:0 0 14px">Kind regards,</p>${html}</body>`} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => void copy()}>
          <Icon d={done ? icons.check : icons.copy} /> {done ? "Copied" : "Copy signature"}
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => void code.copy(html)}>
          <Icon d={code.copied ? icons.check : icons.copy} /> {code.copied ? "Copied" : "Copy HTML code"}
        </button>
      </div>
      {!started && <p className="text-sm font-semibold" role="status">Showing a sample. Fill in your details to copy.</p>}
      {wrong.length > 0 && (
        <ul className="text-sm font-semibold text-danger" role="alert">
          {wrong.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      {html.length > GMAIL_LIMIT && <p className="text-sm font-semibold text-danger" role="status">This is longer than the 10,000 characters Gmail allows. Shorten a field or a link.</p>}

      <div className="card !shadow-[3px_3px_0_var(--ink)] p-4">
        <Segmented label="Email app" value={app} onChange={setApp} options={[{ value: "gmail", label: "Gmail" }, { value: "outlook", label: "Outlook" }, { value: "classic", label: "Classic" }]} />
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
          {steps[app].map((x) => <li key={x}>{x}</li>)}
        </ol>
      </div>
    </>
  );

  return <Workbench form={form} preview={preview} />;
}
