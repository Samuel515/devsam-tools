import { link } from "@devsam/ui/lib/link";
import { useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { baseName, formatBytes } from "@devsam/ui/lib/files";
import { lockState, protect, unlock, type LockState, type Permissions } from "../../lib/qpdf";
import { ErrorNote, PDF_ACCEPT, savePdf } from "./common";

type Picked = { file: File; bytes: Uint8Array; state: LockState };

export default function Security({ action }: { action: "unlock" | "protect" }) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [checking, setChecking] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [perms, setPerms] = useState<Permissions>({ print: true, copy: true, modify: true });
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const pick = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError("");
    setDone(false);
    setChecking(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      setPicked({ file, bytes, state: await lockState(bytes) });
    } catch (e) {
      setError((e as Error).message || "This file couldn't be read.");
    } finally {
      setChecking(false);
    }
  };

  if (!picked) {
    return (
      <div>
        <Dropzone onFiles={(f) => void pick(f)} accept={PDF_ACCEPT} multiple={false} title={action === "unlock" ? "Drop a password-protected PDF" : "Drop a PDF to protect"} hint="PDF · stays on your device" />
        {checking && (
          <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted">
            <Spinner /> Checking the file…
          </p>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </div>
    );
  }

  const name = baseName(picked.file.name);
  const st = picked.state;

  const run = async () => {
    setWorking(true);
    setError("");
    setDone(false);
    try {
      if (action === "unlock") {
        savePdf(await unlock(picked.bytes, st === "password" ? password : ""), `${name}-unlocked.pdf`);
      } else {
        if (password.length < 4) throw new Error("Use a password of at least 4 characters.");
        if (password !== confirm) throw new Error("The two passwords don't match.");
        savePdf(await protect(picked.bytes, password, perms), `${name}-protected.pdf`);
      }
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };

  const blocked = action === "unlock" ? st === "none" || (st === "password" && !password) : st !== "none" || !password || !confirm;

  return (
    <form
      className="mx-auto max-w-lg space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!blocked) void run();
      }}
    >
      <div className="flex items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
        <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
          <Icon d={st === "none" ? icons.file : "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4"} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{picked.file.name}</p>
          <p className="font-mono text-xs text-subtle">
            {formatBytes(picked.file.size)} · {st === "password" ? "password protected" : st === "restrictions" ? "has restrictions" : "not protected"}
          </p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setPicked(null); setPassword(""); setConfirm(""); setError(""); setDone(false); }}>
          Choose another
        </button>
      </div>

      {action === "unlock" && st === "none" && <p className="text-sm text-muted">This PDF isn't password protected, so there's nothing to unlock.</p>}
      {action === "unlock" && st === "restrictions" && <p className="text-sm text-muted">This PDF opens without a password but restricts printing, copying or editing. Unlocking removes those restrictions.</p>}
      {action === "protect" && st !== "none" && (
        <p className="text-sm text-muted">
          This PDF is already protected. <a className="text-accent underline" href={link("/unlock-pdf/")}>Unlock it</a> first, then add a new password.
        </p>
      )}

      {((action === "unlock" && st === "password") || (action === "protect" && st === "none")) && (
        <>
          <label className="block">
            <span className="field-label">{action === "unlock" ? "Password" : "New password"}</span>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                className="input w-full pr-16"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={action === "unlock" ? "current-password" : "new-password"}
                autoFocus
              />
              <button type="button" className="btn btn-ghost btn-sm absolute top-1/2 right-1 -translate-y-1/2" onClick={() => setShow((s) => !s)}>
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          {action === "protect" && (
            <>
              <label className="block">
                <span className="field-label">Confirm password</span>
                <input type={show ? "text" : "password"} className="input w-full" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </label>
              <fieldset className="space-y-2">
                <legend className="field-label">Allow people who open it to</legend>
                {(
                  [
                    ["print", "Print"],
                    ["copy", "Copy text and images"],
                    ["modify", "Edit and fill in forms"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={perms[k]} onChange={(e) => setPerms({ ...perms, [k]: e.target.checked })} />
                    {label}
                  </label>
                ))}
              </fieldset>
              <p className="text-xs text-subtle">
                Encrypted with AES-256. Keep the password safe: it can't be recovered. Need a strong one? Try the{" "}
                <a className="underline" href="https://devsamc.xyz/tools/password-generator/">
                  Password Generator
                </a>
                .
              </p>
            </>
          )}
        </>
      )}

      {!(action === "protect" && st !== "none") && !(action === "unlock" && st === "none") && (
        <button type="submit" className="btn btn-primary w-full" disabled={blocked || working}>
          {working ? <Spinner /> : <Icon d={icons.download} />} {action === "unlock" ? "Unlock PDF" : "Protect PDF"}
        </button>
      )}
      {done && <p className="text-sm text-accent">Done. Check your downloads.</p>}
      {error && <ErrorNote>{error}</ErrorNote>}
    </form>
  );
}
