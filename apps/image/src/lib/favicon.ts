// The files a website needs for its icon, and the tags that point to them.

export type Setup = {
  /** App name for phones. */
  name: string;
  /** Colour behind the logo, or "" for clear. */
  background: string;
  /** Space around the logo, as a percentage of the icon. */
  padding: number;
  /** Corner size, as a percentage of the icon. */
  corners: number;
  theme: string;
  /** Folder the files go in, such as "/" or "/icons/". */
  folder: string;
};
export type IconFile = { file: string; size: number; /** Phones cut these into their own shape, so they need a solid square. */ solid: boolean; /** The logo has to stay inside a circle. */ safe?: boolean };

export const ICO_SIZES = [16, 32, 48];
export const ICONS: IconFile[] = [
  { file: "favicon-96x96.png", size: 96, solid: false },
  { file: "apple-touch-icon.png", size: 180, solid: true },
  { file: "icon-192.png", size: 192, solid: false },
  { file: "icon-512.png", size: 512, solid: false },
  { file: "icon-maskable-512.png", size: 512, solid: true, safe: true },
];

/** Where the logo goes in a square icon, keeping its shape. */
export function place(logo: { width: number; height: number }, size: number, padding: number, safe = false) {
  const room = size * (1 - (2 * padding) / 100);
  // Android may cut away everything outside a circle that's 80% as wide as the icon, so the corners have to fit in it.
  const scale = safe ? Math.min(room, size * 0.8) / Math.hypot(logo.width, logo.height) : room / Math.max(logo.width, logo.height);
  const w = logo.width * scale, h = logo.height * scale;
  return { x: (size - w) / 2, y: (size - h) / 2, w, h };
}

const decodeSafe = (p: string) => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};
export const cleanFolder = (s: string) => {
  const parts = s
    .trim()
    .replace(/^https?:\/\/[^/]+/i, "")
    .split(/[/\\]+/)
    .filter((p) => p && p !== "." && p !== "..")
    .map((p) => encodeURIComponent(decodeSafe(p)));
  return parts.length ? `/${parts.join("/")}/` : "/";
};
const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export function htmlTags(s: Setup, svg: boolean): string {
  const f = cleanFolder(s.folder), name = s.name.trim();
  return [
    `<link rel="icon" href="${f}favicon.ico" sizes="48x48">`,
    `<link rel="icon" href="${f}favicon-96x96.png" type="image/png" sizes="96x96">`,
    ...(svg ? [`<link rel="icon" href="${f}favicon.svg" type="image/svg+xml">`] : []),
    `<link rel="apple-touch-icon" href="${f}apple-touch-icon.png">`,
    ...(name ? [`<meta name="apple-mobile-web-app-title" content="${attr(name)}">`] : []),
    `<link rel="manifest" href="${f}site.webmanifest">`,
    `<meta name="theme-color" content="${s.theme}">`,
  ].join("\n");
}

export function manifest(s: Setup): string {
  const f = cleanFolder(s.folder), name = s.name.trim() || "My website";
  return `${JSON.stringify(
    {
      name,
      short_name: name,
      start_url: "/",
      display: "standalone",
      theme_color: s.theme,
      background_color: s.background || "#ffffff",
      icons: [
        { src: `${f}icon-192.png`, sizes: "192x192", type: "image/png" },
        { src: `${f}icon-512.png`, sizes: "512x512", type: "image/png" },
        { src: `${f}icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    null,
    2,
  )}\n`;
}

/** Puts an SVG logo in a square icon with the chosen background, corners and space. */
export function wrapSvg(dataUrl: string, logo: { width: number; height: number }, s: Setup): string {
  const p = place(logo, 100, s.padding), n = (v: number) => String(Number(v.toFixed(3)));
  const r = n(s.corners);
  const image = `<image href="${attr(dataUrl)}" x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}"${s.corners ? ' clip-path="url(#c)"' : ""}/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${s.corners ? `<clipPath id="c"><rect width="100" height="100" rx="${r}"/></clipPath>` : ""}${s.background ? `<rect width="100" height="100" rx="${r}" fill="${s.background}"/>` : ""}${image}</svg>\n`;
}
