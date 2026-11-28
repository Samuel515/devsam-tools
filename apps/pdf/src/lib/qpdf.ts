// qpdf (compiled to WebAssembly) for encryption and decryption.
import wasmUrl from "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url";

type QpdfModule = {
  callMain: (args: string[]) => number;
  FS: { writeFile: (p: string, d: Uint8Array) => void; readFile: (p: string) => Uint8Array; unlink: (p: string) => void };
};

/** Runs one qpdf command in a fresh instance (qpdf keeps global state between runs). */
async function qpdf(input: Uint8Array, args: (inPath: string, outPath: string) => string[]) {
  const { default: createModule } = await import("@neslinesli93/qpdf-wasm");
  const mod = (await (createModule as unknown as (o: object) => Promise<QpdfModule>)({
    locateFile: () => wasmUrl,
    noInitialRun: true,
    print: () => {},
    printErr: () => {},
  })) as QpdfModule;
  mod.FS.writeFile("/in.pdf", input);
  let code: number;
  try {
    code = mod.callMain(args("/in.pdf", "/out.pdf"));
  } catch (e) {
    code = (e as { status?: number }).status ?? 1;
  }
  let output: Uint8Array | null = null;
  try {
    output = mod.FS.readFile("/out.pdf");
  } catch {
    output = null;
  }
  return { code, output };
}

export type LockState = "none" | "restrictions" | "password";

/** Whether a PDF is encrypted, and whether it needs a password to open. */
export async function lockState(bytes: Uint8Array): Promise<LockState> {
  // Exit codes: --show-encryption fails (2) only when a password is needed to open the file;
  // --is-encrypted then returns 0 for encrypted (restrictions only) and 2 for not encrypted.
  if ((await qpdf(bytes, (i) => ["--show-encryption", i])).code !== 0) return "password";
  return (await qpdf(bytes, (i) => ["--is-encrypted", i])).code === 0 ? "restrictions" : "none";
}

export async function unlock(bytes: Uint8Array, password: string) {
  const r = await qpdf(bytes, (i, o) => [`--password=${password}`, "--decrypt", i, o]);
  if (r.output && r.code !== 2) return r.output;
  throw new Error(password ? "That password is incorrect." : "This PDF couldn't be unlocked.");
}

export type Permissions = { print: boolean; copy: boolean; modify: boolean };

export async function protect(bytes: Uint8Array, password: string, perms: Permissions) {
  // A separate random owner password makes the restrictions meaningful.
  const owner = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");
  const r = await qpdf(bytes, (i, o) => [
    "--encrypt",
    password,
    owner,
    "256",
    `--print=${perms.print ? "full" : "none"}`,
    `--extract=${perms.copy ? "y" : "n"}`,
    `--modify=${perms.modify ? "all" : "none"}`,
    "--",
    i,
    o,
  ]);
  if (r.output && r.code !== 2) return r.output;
  throw new Error("This PDF couldn't be protected. If it's already password protected, unlock it first.");
}
