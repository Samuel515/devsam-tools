// Lets the site open without internet. One worker covers the home page and every tool.
//
// - Pages come from the network first, so a new deploy shows on the next load. Without a connection, the saved copy opens.
// - Files in _astro/ have a hash in their name and never change, so a saved one is always right.
//   They're saved by name alone, because every tool ships its own copy of the same fonts and engines.
// - Each app publishes offline.json with a version and a list of its files (packages/ui/src/offline.ts).
//   Installed copies save every tool. In a browser tab, only what a visitor opened is kept.
//
// To switch all of this off, replace this file with one that deletes the caches below and unregisters itself.
const PAGES = "devsam-pages";
const FILES = "devsam-files";
const LISTS = "devsam-lists";
const OFFLINE = "/offline/";
/** How long a slow connection gets before a saved page opens instead. */
const PATIENCE = 4000;

const nameOf = (path) => path.slice(path.lastIndexOf("/") + 1);
const fileKey = (path) => `/_saved/${nameOf(path)}`;
/** /photo-blur, /photo-blur/ and /photo-blur/?x=1 are the same page. */
const pageKey = (path) => (path.endsWith("/") ? path : `${path}/`);
const good = (r) => r.status === 200 && r.type === "basic" && !r.redirected;
const isPage = (r) => good(r) && (r.headers.get("content-type") || "").startsWith("text/html");

addEventListener("install", (e) => {
  skipWaiting();
  e.waitUntil(savePage(OFFLINE).then((put) => put()).catch(() => {}));
});

addEventListener("activate", (e) => {
  e.waitUntil(Promise.all([clients.claim(), registration.navigationPreload?.enable()]));
});

addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate") openPage(e, url.pathname);
  else if (url.pathname.includes("/_astro/")) e.respondWith(openFile(e, url.pathname));
  else if (/^\/(app-[\w-]+\.png|manifest\.webmanifest|tools\.json|favicon\.\w+)$/.test(url.pathname)) e.respondWith(openExtra(e.request, url.pathname));
});

function openPage(e, path) {
  const live = (async () => {
    const r = (await e.preloadResponse) || (await fetch(e.request));
    if (isPage(r)) await (await caches.open(PAGES)).put(pageKey(path), r.clone());
    return r;
  })();
  // Keeps the worker alive to save the page even when the saved copy was shown first.
  e.waitUntil(live.catch(() => {}));
  e.respondWith(
    (async () => {
      const cache = await caches.open(PAGES);
      const saved = await cache.match(pageKey(path), { ignoreVary: true });
      const slow = saved && new Promise((ok) => setTimeout(ok, PATIENCE, null));
      try {
        const r = await (slow ? Promise.race([live, slow]) : live);
        return saved && (!r || r.status >= 500) ? saved : r;
      } catch {
        return saved || (await cache.match(OFFLINE, { ignoreVary: true })) || Response.error();
      }
    })(),
  );
}

async function openFile(e, path) {
  const cache = await caches.open(FILES);
  const saved = await cache.match(fileKey(path), { ignoreVary: true });
  if (saved) return asOwn(saved);
  try {
    const r = await fetch(e.request);
    if (good(r)) e.waitUntil(cache.put(fileKey(path), r.clone()));
    return r;
  } catch (err) {
    // Open pages explain it, because the tool itself only sees a failed download.
    for (const c of await clients.matchAll({ type: "window" })) if (c.visibilityState === "visible") c.postMessage({ type: "needs-internet" });
    return Response.error();
  }
}

/** The copy may have come from another tool's folder. Without its old address, imports inside it resolve against this one. */
function asOwn(r) {
  const headers = new Headers(r.headers);
  // The saved body is already unpacked.
  headers.delete("content-encoding");
  headers.delete("content-length");
  return new Response(r.body, { status: 200, headers });
}

async function openExtra(request, path) {
  const cache = await caches.open(PAGES);
  try {
    const r = await fetch(request);
    if (good(r)) await cache.put(path, r.clone());
    return r;
  } catch {
    return (await cache.match(path, { ignoreVary: true })) || Response.error();
  }
}

// ---- Saving and updating ----

addEventListener("message", (e) => {
  if (e.data?.type !== "save") return;
  e.waitUntil(
    save(e.data).then(
      (version) => e.ports[0]?.postMessage({ version }),
      (err) => e.ports[0]?.postMessage({ error: String(err) }),
    ),
  );
});

const readList = async (base) => (await (await caches.open(LISTS)).match(base))?.json();

async function savePage(path, version = "") {
  const r = await fetch(path, { cache: "no-cache" });
  if (!isPage(r)) throw new Error(`${path} gave ${r.status}`);
  // In the middle of a deploy, a page can be older or newer than the list. Try again next time.
  if (version && !(await r.clone().text()).includes(version)) throw new Error(`${path} is another version`);
  return () => caches.open(PAGES).then((c) => c.put(path, r));
}

async function saveFile(path) {
  const cache = await caches.open(FILES);
  if (await cache.match(fileKey(path), { ignoreVary: true })) return;
  const r = await fetch(path);
  if (!good(r)) throw new Error(`${path} gave ${r.status}`);
  await cache.put(fileKey(path), r);
}

/** Runs `job` for every item, a few at a time. */
async function each(items, job) {
  const queue = [...items];
  const out = [];
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) out.push(await job(queue.shift())); }));
  return out;
}

/**
 * Brings one app's saved copy up to date and returns its version. With `all`, every page and file is saved.
 * Without it, only `opened`: the files the visitor's page has already loaded.
 */
async function save({ base, all = false, page, opened = [] }) {
  const r = await fetch(`${base}offline.json`, { cache: "no-cache" });
  if (!good(r)) throw new Error(`${base}offline.json gave ${r.status}`);
  const next = await r.json();
  const old = await readList(base);
  // A tab must not undo what the installed copy saved.
  all ||= !!old?.all;
  if (old?.version === next.version && old.all === all && all) return next.version;

  if (all) {
    await each(next.files, (f) => saveFile(`${base}_astro/${f}`));
    // Files first, then all pages together, so a saved page never points at a file that isn't there.
    const put = await each(next.pages, (p) => savePage(p, next.version));
    await Promise.all(put.map((p) => p()));
    const cache = await caches.open(PAGES);
    await each(next.extra ?? [], (x) => cache.add(new Request(x, { cache: "no-cache" })));
  } else {
    await each(opened.filter((p) => p.startsWith(`${base}_astro/`)), (p) => saveFile(p).catch(() => {}));
    // Saved pages from another version may need files that are about to go.
    if (old && old.version !== next.version) await dropPages(old.pages.filter((p) => p !== page));
    if (next.pages.includes(page)) await savePage(page).then((p) => p());
  }

  const names = [...next.files, ...next.later].map(nameOf);
  // Tabs opened before the update may still ask for the last version's files, so those stay until the update after this one.
  const before = old && old.version !== next.version ? old.names : (old?.before ?? []);
  await (await caches.open(LISTS)).put(base, new Response(JSON.stringify({ version: next.version, all, names, before, pages: next.pages, tools: next.tools })));
  await tidy(base, next.pages);
  return next.version;
}

async function dropPages(paths) {
  const cache = await caches.open(PAGES);
  for (const p of paths) await cache.delete(p, { ignoreVary: true });
}

/** Deletes saved files that no app lists any more, and this app's removed pages. */
async function tidy(base, pages) {
  const lists = await caches.open(LISTS);
  const bases = (await lists.keys()).map((k) => new URL(k.url).pathname);
  const keep = new Set();
  for (const b of bases) {
    const l = await readList(b);
    for (const n of [...l.names, ...l.before]) keep.add(n);
  }
  const files = await caches.open(FILES);
  for (const k of await files.keys()) if (!keep.has(nameOf(new URL(k.url).pathname))) await files.delete(k);
  if (base === "/") return;
  const saved = await caches.open(PAGES);
  for (const k of await saved.keys()) {
    const p = new URL(k.url).pathname;
    if (p.startsWith(base) && !pages.includes(p)) await saved.delete(k);
  }
}
