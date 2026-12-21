// The page's side of the installable app. The service worker is apps/hub/public/sw.js.
type InstallPrompt = Event & { prompt(): Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    installPrompt?: InstallPrompt;
  }
}

const HOUR = 3_600_000;
const base = document.getElementById("app-client")!.dataset.base!;
const build = document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content ?? "";
const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** localStorage throws in some private windows. */
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* Not remembered. */ } },
};

// ---- Install button ----

const buttons = document.querySelectorAll<HTMLButtonElement>("[data-install]");
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const showButtons = () => {
  const show = !installed() && (!!window.installPrompt || ios);
  buttons.forEach((b) => (b.hidden = !show));
};
showButtons();
addEventListener("install-ready", showButtons);
addEventListener("appinstalled", () => {
  window.installPrompt = undefined;
  showButtons();
  void saveAll(true);
});
buttons.forEach((b) =>
  b.addEventListener("click", async () => {
    const p = window.installPrompt;
    if (!p) return document.querySelector<HTMLDialogElement>("#ios-install")!.showModal();
    // Browsers let each prompt be used once, and send a new one if the visitor says no.
    window.installPrompt = undefined;
    await p.prompt();
    showButtons();
  }),
);

// ---- Notes at the bottom of the page ----

const note = document.getElementById("app-note")!;
const reload = note.querySelector<HTMLButtonElement>("[data-reload]")!;
const say = (text: string, canReload = false) => {
  // "Reload" matters more than anything else this can say.
  if (!note.hidden && !reload.hidden && !canReload) return;
  note.querySelector("[data-text]")!.textContent = text;
  reload.hidden = !canReload;
  note.hidden = false;
};
note.querySelector("[data-close]")!.addEventListener("click", () => (note.hidden = true));
reload.addEventListener("click", () => location.reload());

// ---- Saving for offline use ----

const status = document.querySelectorAll<HTMLElement>("[data-offline-status]");
const tell = (text: string) => status.forEach((s) => ((s.textContent = text), (s.hidden = false)));

/** Asks the worker to save one app. Returns the version it now has. */
async function save(message: { base: string; all?: boolean; page?: string; opened?: string[] }): Promise<string> {
  const worker = (await navigator.serviceWorker.ready).active!;
  return new Promise((ok, no) => {
    const { port1, port2 } = new MessageChannel();
    // The browser may stop a worker that runs too long. The next visit carries on from there.
    const t = setTimeout(() => no(new Error("The offline copy took too long.")), 5 * 60_000);
    port1.onmessage = ({ data }) => {
      clearTimeout(t);
      port1.close();
      if (data.version) ok(data.version);
      else no(new Error(data.error));
    };
    worker.postMessage({ type: "save", ...message }, [port2]);
  });
}

/** Installed copies: brings every tool up to date, then offers a reload if this page is an old version. */
async function saveAll(now = false) {
  if (!navigator.onLine || (!now && Date.now() - Number(store.get("devsam-saved") ?? 0) < HOUR)) return check();
  // Only one window does this at a time.
  await navigator.locks.request("devsam-save", { ifAvailable: true }, async (lock) => {
    if (!lock) return;
    let list: string[];
    try {
      const r = await fetch("/offline.json", { cache: "no-cache" });
      list = ["/", ...((await r.json()) as { tools: string[] }).tools];
    } catch {
      return;
    }
    // The tool on screen first.
    list.sort((a, b) => Number(b === base) - Number(a === base));
    let done = 0;
    for (const b of list) {
      tell(`Saving for offline use: ${done} of ${list.length}`);
      try {
        const version = await save({ base: b, all: true });
        if (b === base) compare(version);
        done++;
      } catch {
        if (!navigator.onLine) break;
      }
    }
    if (done === list.length) {
      store.set("devsam-saved", String(Date.now()));
      tell("Every tool is saved for offline use.");
    } else tell(`${done} of ${list.length} saved for offline use. The rest will be saved next time.`);
  });
}

const compare = (version: string) => {
  if (build && version !== build) say("A new version is ready. Finish what you're doing first, because a reload can clear it.", true);
};
async function check() {
  if (!navigator.onLine) return;
  try {
    compare(((await (await fetch(`${base}offline.json`, { cache: "no-cache" })).json()) as { version: string }).version);
  } catch { /* Offline, or in the middle of a deploy. */ }
}

/** Browser tabs: keeps what this page has already loaded, at most once a day for each page. */
async function saveOpened() {
  const key = `devsam-kept:${location.pathname}`;
  if (store.get(key) === `${build} ${new Date().toDateString()}`) return;
  const opened = performance.getEntriesByType("resource").map((e) => new URL(e.name)).filter((u) => u.origin === location.origin).map((u) => u.pathname);
  await save({ base, page: location.pathname, opened: [...new Set(opened)] });
  store.set(key, `${build} ${new Date().toDateString()}`);
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data?.type === "needs-internet") say("This part needs the internet the first time you use it. Connect, then try again.");
  });
  const start = async () => {
    try {
      await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    } catch {
      return; // Private windows and some in-app browsers don't allow it. The site works as usual.
    }
    if (!installed()) return void setTimeout(() => void saveOpened().catch(() => {}), 3000);
    if (store.get("devsam-saved")) tell("Every tool is saved for offline use.");
    // Without this, the browser may clear saved files when the device is short of space.
    void navigator.storage?.persist?.();
    void saveAll();
    setInterval(() => void saveAll(), HOUR);
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && void saveAll());
    addEventListener("online", () => void saveAll());
  };
  if (document.readyState === "complete") void start();
  else addEventListener("load", () => void start());
}
