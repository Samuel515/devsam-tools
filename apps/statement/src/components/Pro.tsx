// "Pro" isn't built yet. This explains it, counts people who would pay, and takes an optional email.
import { useEffect, useId, useRef, useState } from "react";
import { Icon, icons, useStored } from "@devsam/ui/react/ui";
import { link } from "@devsam/ui/lib/link";
import { celebrate } from "@devsam/ui/lib/celebrate";

const FEATURES = [
  ["Upload many statements at once", "Drop in a whole year, or a whole client, and convert everything together."],
  ["Combine accounts", "Get one workbook with every bank and wallet, sorted by date."],
  ["Still private", "Statements stay on your device, the same as now."],
] as const;

type State = { id: string; counted: boolean; emailed: boolean };

/** extra: how many dropped files were left out because the free converter does one at a time. */
export function Pro({ extra }: { extra: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
        <p className="min-w-0 flex-1 basis-60 text-sm text-muted" role={extra ? "status" : undefined}>
          {extra ? (
            <>
              <strong className="font-medium text-fg">Only the first file was opened.</strong> {extra === 1 ? "1 more was" : `${extra} more were`} left out. Convert them one at a time, or see what Pro would do.
            </>
          ) : (
            "Have a lot of statements? Pro would convert them all at once."
          )}
        </p>
        <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>
          See Pro
        </button>
      </div>
      <ProDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function ProDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const emailId = useId();
  const [state, setState] = useStored<State>("statement:pro", { id: "", counted: false, emailed: false });
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  async function send(address?: string) {
    const id = state.id || crypto.randomUUID();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(link("/api/interest"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, email: address }),
      });
      if (res.ok) {
        setState({ id, counted: true, emailed: state.emailed || Boolean(address) });
        const from = document.activeElement;
        if (from && from !== document.body) celebrate(from, `pro-${id}-${Boolean(address)}`);
      }
      else if (res.status === 400 && address) setError("Check that email address and try again.");
      else setError("That didn't go through. Wait a minute and try again.");
    } catch {
      setError("That didn't go through. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="confirm-dialog m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-elev p-0 text-fg shadow-2xl"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">
              Bank Statement Converter Pro
            </h2>
            <p className="mt-1 text-sm text-muted">Planned price: ₦5,000 a month</p>
          </div>
          <button type="button" className="btn btn-ghost btn-icon -mt-1 -mr-2 shrink-0" aria-label="Close" onClick={onClose}>
            <Icon d={icons.close} />
          </button>
        </div>

        <ul className="mt-5 space-y-3">
          {FEATURES.map(([title, body]) => (
            <li key={title} className="flex gap-3 text-sm leading-relaxed">
              <span className="mt-1 shrink-0 text-accent">
                <Icon d={icons.check} />
              </span>
              <span>
                <strong className="block font-medium">{title}</strong>
                <span className="text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 border-t border-line pt-5" aria-live="polite">
          {!state.counted ? (
            <>
              <p className="text-sm leading-relaxed text-muted">
                <strong className="font-medium text-fg">Pro isn't available yet.</strong> If enough people want it, we'll launch it. Nothing is charged now, and the free converter stays free.
              </p>
              <button type="button" className="btn btn-primary mt-4 w-full" disabled={busy} onClick={() => void send()}>
                I'd pay for this
              </button>
            </>
          ) : state.emailed ? (
            <p className="text-sm leading-relaxed">
              <strong className="font-medium">Thanks, you're on the list.</strong> <span className="text-muted">We'll email you when Pro launches.</span>
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(email);
              }}
            >
              <p className="text-sm font-medium">Thanks, that's counted.</p>
              <label className="field-label mt-3" htmlFor={emailId}>
                Want an email when it launches? (optional)
              </label>
              <div className="flex gap-2">
                <input id={emailId} type="email" className="input min-w-0 flex-1" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Tell me
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-subtle">
                Only used to tell you about Pro. <a className="underline" href="https://devsamtools.com/privacy/">Privacy policy</a>
              </p>
            </form>
          )}
          {error && (
            <p className="mt-3 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </dialog>
  );
}
