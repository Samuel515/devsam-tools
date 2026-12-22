// Fills the "All tools" menu and the list at the bottom of tool pages from /tools.json (apps/hub/src/pages/tools.json.ts).
// The list isn't built into each page, so adding a tool doesn't rebuild the others.
// Until it loads, or if it can't, both show a link to the home page.

export type MenuTool = {
  name: string;
  short: string;
  tagline: string;
  path: string;
  category: string;
  glyph: string;
  fill: string;
  keywords: string[];
  rank: number;
};
export type Menu = { categories: string[]; tools: MenuTool[] };

let menu: Promise<Menu> | undefined;
export function loadMenu(): Promise<Menu> {
  menu ??= fetch("/tools.json")
    .then((r) => {
      if (!r.ok) throw new Error(`/tools.json gave ${r.status}`);
      return r.json() as Promise<Menu>;
    })
    .catch((e) => {
      menu = undefined; // The next click tries again.
      throw e;
    });
  return menu;
}

/** The same markup as components/ToolIcon.astro, size "sm". */
export function icon(t: MenuTool): HTMLElement {
  const tile = document.createElement("span");
  tile.className = "tile size-7 font-mono text-[10px] font-bold tracking-tight !rounded-lg !border-2 !shadow-[2px_2px_0_var(--ink)]";
  tile.style.background = t.fill;
  tile.textContent = t.glyph;
  tile.setAttribute("aria-hidden", "true");
  return tile;
}

const el = (tag: string, className = "", ...children: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = className;
  e.append(...children);
  return e;
};
const here = document.getElementById("app-client")?.dataset.base;

function link(t: MenuTool, className: string, ...children: (Node | string)[]) {
  const a = el("a", className, ...children) as HTMLAnchorElement;
  a.href = t.path;
  if (t.path === here) a.setAttribute("aria-current", "page");
  return a;
}

const groups = ({ categories, tools }: Menu) =>
  categories.map((c) => ({ name: c, tools: tools.filter((t) => t.category === c) })).filter((g) => g.tools.length);

async function fill(box: HTMLElement, draw: (m: Menu) => HTMLElement[]) {
  if (box.dataset.full) return;
  try {
    const m = await loadMenu();
    if (box.dataset.full) return;
    box.dataset.full = "yes";
    box.replaceChildren(...draw(m));
  } catch {
    // The link to the home page stays.
  }
}

const header = document.querySelector<HTMLElement>("#tools-menu [data-tools]");
const openHeader = () =>
  header &&
  void fill(header, (m) =>
    groups(m).map((g) =>
      el(
        "div",
        "mb-1",
        el("p", "label flex justify-between px-2.5 pt-2 pb-1.5", g.name, el("span", "", String(g.tools.length))),
        el(
          "ul",
          "",
          ...g.tools.map((t) =>
            el("li", "", link(t, `flex items-center gap-3 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-hover${t.path === here ? " bg-hover" : ""}`, icon(t), el("span", "min-w-0 truncate text-sm font-bold", t.name))),
          ),
        ),
      ),
    ),
  );
const details = document.getElementById("tools-menu");
// Starts before the click, so the list is usually there when the menu opens.
for (const event of ["pointerenter", "focusin", "toggle"]) details?.addEventListener(event, openHeader);

const list = document.querySelector<HTMLElement>("#all-tools-list");
if (list) {
  const near = new IntersectionObserver(
    ([e]) => {
      if (!e!.isIntersecting) return;
      void fill(list, (m) =>
        groups(m).map((g) =>
          el(
            "div",
            "",
            el("p", "label mb-2", g.name),
            el(
              "ul",
              "flex flex-wrap gap-2",
              ...g.tools.map((t) => {
                const dot = el("span", "size-2.5 rounded-full border-[1.5px] border-ink");
                dot.style.background = t.fill;
                dot.setAttribute("aria-hidden", "true");
                const a = link(t, "pill", dot, t.name);
                a.title = t.tagline;
                return el("li", "", a);
              }),
            ),
          ),
        ),
      );
    },
    { rootMargin: "1500px" },
  );
  near.observe(list);
}
