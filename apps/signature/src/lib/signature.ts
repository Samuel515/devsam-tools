// Builds the signature as HTML that email apps keep intact: tables, inline styles, no classes.
export type Layout = "side" | "stacked" | "bar" | "compact";
export type FontKey = "arial" | "verdana" | "georgia" | "trebuchet";

export type Signature = {
  name: string;
  role: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  /** Public https address of the logo. */
  logo: string;
  logoWidth: number;
  linkedin: string;
  instagram: string;
  x: string;
  facebook: string;
  whatsapp: string;
  layout: Layout;
  font: FontKey;
  accent: string;
};

export const emptySignature: Signature = {
  name: "", role: "", company: "", phone: "", email: "", website: "", address: "", logo: "", logoWidth: 90,
  linkedin: "", instagram: "", x: "", facebook: "", whatsapp: "", layout: "bar", font: "arial", accent: "#1f3a5f",
};

export const sampleSignature: Signature = {
  ...emptySignature,
  name: "Adaeze Bello", role: "Operations Coordinator", company: "Example Logistics", phone: "+234 800 000 0000", email: "adaeze@example.com",
  website: "example.com", address: "12 Sample Street, Ibadan", linkedin: "linkedin.com/in/example", whatsapp: "+234 800 000 0000",
};

/** Gmail's limit for a signature, counting the HTML behind it. */
export const GMAIL_LIMIT = 10_000;

export const fonts: Record<FontKey, { name: string; css: string }> = {
  arial: { name: "Arial", css: "Arial,Helvetica,sans-serif" },
  verdana: { name: "Verdana", css: "Verdana,Geneva,sans-serif" },
  georgia: { name: "Georgia", css: "Georgia,'Times New Roman',serif" },
  trebuchet: { name: "Trebuchet", css: "'Trebuchet MS',Tahoma,sans-serif" },
};

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** A safe https or http address, or null. Bare addresses get https://. */
export function webAddress(s: string): string | null {
  const t = s.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(t) && !/^[\w.-]+\.\w+:\d+/.test(t) ? t : `https://${t}`);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

/** "@name", "name" or a full address on that site. */
function profile(s: string, base: string): string | null {
  const t = s.trim();
  if (!t) return null;
  if (/^@?[\w.-]+$/.test(t) && !/\.(com|org|net|me)$/i.test(t)) return `${base}${t.replace(/^@/, "")}`;
  return webAddress(t);
}

const digits = (s: string) => s.replace(/\D/g, "");

/** What needs fixing: links that don't work and logos that others couldn't see. */
export function problems(s: Signature): string[] {
  const out: string[] = [];
  if (s.website.trim() && !webAddress(s.website)) out.push("The website doesn't look like a web address.");
  if (s.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())) out.push("The email address doesn't look right.");
  if (s.logo.trim() && !webAddress(s.logo)?.startsWith("https://")) out.push("The logo needs a full web address that starts with https://.");
  if (s.whatsapp.trim() && (digits(s.whatsapp).length < 8 || s.whatsapp.trim().startsWith("0"))) out.push("Start the WhatsApp number with the country code, such as +234.");
  for (const [k, label] of [["linkedin", "LinkedIn"], ["instagram", "Instagram"], ["x", "X"], ["facebook", "Facebook"]] as const)
    if (s[k].trim() && !profile(s[k], "https://example.com/")) out.push(`The ${label} link doesn't look right.`);
  return out;
}

export function socials(s: Signature): { label: string; url: string }[] {
  const wa = digits(s.whatsapp);
  return [
    { label: "LinkedIn", url: profile(s.linkedin, "https://www.linkedin.com/in/") },
    { label: "Instagram", url: profile(s.instagram, "https://www.instagram.com/") },
    { label: "X", url: profile(s.x, "https://x.com/") },
    { label: "Facebook", url: profile(s.facebook, "https://www.facebook.com/") },
    { label: "WhatsApp", url: wa.length >= 8 && !s.whatsapp.trim().startsWith("0") ? `https://wa.me/${wa}` : null },
  ].filter((l): l is { label: string; url: string } => !!l.url);
}

const colour = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#1f3a5f");

export function signatureHtml(s: Signature): string {
  const font = fonts[s.font]?.css ?? fonts.arial.css;
  const accent = colour(s.accent);
  const e = (v: string) => escapeHtml(v.trim());
  const base = `font-family:${font};font-size:13px;line-height:1.5;color:#333333;`;
  const a = (url: string, text: string, c = "#333333") => `<a href="${escapeHtml(url)}" style="color:${c};text-decoration:none;">${escapeHtml(text)}</a>`;
  const web = webAddress(s.website);

  const name = s.name.trim() ? `<span style="font-size:16px;font-weight:bold;color:${accent};">${e(s.name)}</span>` : "";
  const job = [s.role, s.company].filter((x) => x.trim()).map((x, i) => (i || !s.role.trim() ? `<strong>${e(x)}</strong>` : e(x))).join(", ");
  const phone = s.phone.trim() ? a(`tel:${s.phone.replace(/[^\d+]/g, "")}`, s.phone.trim()) : "";
  const email = s.email.trim() ? a(`mailto:${s.email.trim()}`, s.email.trim()) : "";
  const site = web ? a(web, s.website.trim().replace(/^https?:\/\//i, "").replace(/\/$/, ""), accent) : "";
  const social = socials(s).map((l) => a(l.url, l.label, accent)).join(" &nbsp;|&nbsp; ");
  const bar = " &nbsp;|&nbsp; ";

  const logoUrl = webAddress(s.logo);
  const width = Math.min(300, Math.max(30, Math.round(s.logoWidth) || 90));
  const alt = e(s.company) || "Logo";
  const img = logoUrl?.startsWith("https://") ? `<img src="${escapeHtml(logoUrl)}" alt="${alt}" width="${width}" style="display:block;width:${width}px;height:auto;border:0;">` : "";
  const logo = img && web ? `<a href="${escapeHtml(web)}" style="text-decoration:none;">${img}</a>` : img;

  const line = (html: string, extra = "") => (html ? `<div style="${extra}">${html}</div>` : "");
  const table = (rows: string) => `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="${base}border-collapse:collapse;">${rows}</table>`;
  const cell = (html: string, style: string) => `<td valign="top" style="${base}${style}">${html}</td>`;

  if (s.layout === "compact") {
    const one = [name.replace("font-size:16px", "font-size:14px"), job].filter(Boolean).join(bar);
    const two = [phone, email, site].filter(Boolean).join(bar);
    return table(`<tr>${logo ? cell(logo, "padding:0 12px 0 0;") : ""}${cell(line(one) + line(two) + line(e(s.address)) + line(social), "")}</tr>`);
  }

  const contact = line([phone, email].filter(Boolean).join(bar)) + line(site) + line(e(s.address)) + line(social, "padding-top:6px;");
  const words = line(name) + line(job) + (contact ? line(contact, "padding-top:8px;") : "");
  if (s.layout === "side") return table(`<tr>${logo ? cell(logo, "padding:0 16px 0 0;") : ""}${cell(words, logo ? `padding:0 0 0 16px;border-left:2px solid ${accent};` : "")}</tr>`);
  if (s.layout === "stacked") return table(`<tr>${cell(words, "")}</tr>${logo ? `<tr>${cell(logo, "padding:12px 0 0 0;")}</tr>` : ""}`);
  return table(`<tr>${cell(words + (logo ? line(logo, "padding-top:10px;") : ""), `padding:2px 0 2px 14px;border-left:4px solid ${accent};`)}</tr>`);
}

/** Plain version, for apps that don't accept formatting. */
export function signatureText(s: Signature): string {
  return [s.name, [s.role, s.company].map((x) => x.trim()).filter(Boolean).join(", "), s.phone, s.email, s.website, s.address, ...socials(s).map((l) => `${l.label}: ${l.url}`)]
    .map((x) => x.trim())
    .filter(Boolean)
    .join("\n");
}
