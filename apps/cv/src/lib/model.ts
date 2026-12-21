// What a CV holds. Everything is text the visitor types; empty parts are left out of the PDF.
export type Job = { id: string; role: string; org: string; start: string; end: string; points: string };
export type School = { id: string; award: string; school: string; start: string; end: string; details: string };
export type Project = { id: string; name: string; link: string; body: string };
export type Skill = { id: string; label: string; items: string };
export type Certificate = { id: string; name: string; issuer: string; year: string };
export type Referee = { id: string; name: string; role: string; contact: string };
export type Extra = { id: string; title: string; body: string };

export type SectionKey = "profile" | "skills" | "experience" | "projects" | "education" | "certificates" | "publications" | "awards" | "languages" | "referees" | "extra";

export type Cv = {
  name: string;
  title: string;
  location: string;
  phone: string;
  email: string;
  /** One web address per line. */
  links: string;
  profile: string;
  skills: Skill[];
  experience: Job[];
  projects: Project[];
  education: School[];
  certificates: Certificate[];
  /** One per line. */
  publications: string;
  awards: string;
  languages: string;
  referees: Referee[];
  onRequest: boolean;
  extra: Extra[];
};

export const emptyCv: Cv = {
  name: "", title: "", location: "", phone: "", email: "", links: "", profile: "",
  skills: [{ id: "s1", label: "", items: "" }],
  experience: [{ id: "j1", role: "", org: "", start: "", end: "", points: "" }],
  projects: [],
  education: [{ id: "e1", award: "", school: "", start: "", end: "", details: "" }],
  certificates: [], publications: "", awards: "", languages: "", referees: [], onRequest: false, extra: [],
};

export const lines = (s: string) => s.split("\n").map((l) => l.replace(/^\s*[-•*](?!\*)\s*/, "").trim()).filter(Boolean);
const some = (...v: string[]) => v.some((x) => x.trim());

export const used = {
  skills: (cv: Cv) => cv.skills.filter((s) => some(s.items)),
  experience: (cv: Cv) => cv.experience.filter((j) => some(j.role, j.org, j.points)),
  projects: (cv: Cv) => cv.projects.filter((p) => some(p.name, p.body)),
  education: (cv: Cv) => cv.education.filter((e) => some(e.award, e.school, e.details)),
  certificates: (cv: Cv) => cv.certificates.filter((c) => some(c.name)),
  referees: (cv: Cv) => cv.referees.filter((r) => some(r.name)),
  extra: (cv: Cv) => cv.extra.filter((x) => some(x.title) && some(x.body)),
};

export function hasSection(cv: Cv, k: SectionKey): boolean {
  switch (k) {
    case "profile": return some(cv.profile);
    case "publications": case "awards": case "languages": return lines(cv[k]).length > 0;
    case "referees": return cv.onRequest || used.referees(cv).length > 0;
    default: return used[k](cv).length > 0;
  }
}

/** A made-up person, for trying the templates. */
export const sampleCv: Cv = {
  name: "Adaeze Bello",
  title: "Operations Coordinator",
  location: "Ibadan, Nigeria",
  phone: "+234 800 000 0000",
  email: "adaeze@example.com",
  links: "linkedin.com/in/example\nexample.com",
  profile: "Operations coordinator with five years in logistics and retail. I plan deliveries, manage suppliers and fix the small process problems that slow a team down.",
  skills: [
    { id: "s1", label: "Operations", items: "Inventory planning, supplier management, route scheduling" },
    { id: "s2", label: "Tools", items: "Excel, Google Sheets, Power BI, Odoo" },
  ],
  experience: [
    { id: "j1", role: "Operations Coordinator", org: "Example Logistics, Ibadan", start: "Mar 2023", end: "Present", points: "**Deliveries:** plan routes for 14 drivers and cut late deliveries from 12% to 4% in a year.\nMoved stock records from paper to a shared system used by three warehouses.\nTrain new staff and write the team's process guides." },
    { id: "j2", role: "Store Supervisor", org: "Sample Stores, Lagos", start: "Jan 2021", end: "Feb 2023", points: "Supervised a team of eight across two shifts.\nReduced stock losses by introducing weekly counts." },
  ],
  projects: [{ id: "p1", name: "Community food drive", link: "", body: "Organised transport and storage for 1,200 food packs over two weekends." }],
  education: [{ id: "e1", award: "BSc Business Administration", school: "Example University", start: "2016", end: "2020", details: "Second Class Upper. Final project on last-mile delivery costs." }],
  certificates: [{ id: "c1", name: "Supply Chain Foundations", issuer: "Example Institute", year: "2024" }],
  publications: "", awards: "Employee of the Year, Example Logistics, 2024",
  languages: "English, Yoruba, Igbo",
  referees: [], onRequest: true, extra: [],
};

/** Reads a saved draft, ignoring anything that isn't the right shape. */
export function readCv(raw: unknown): Cv {
  if (!raw || typeof raw !== "object") throw new Error("This isn't a CV file saved from this page.");
  const o = raw as Record<string, unknown>;
  if (typeof o.name !== "string" || !Array.isArray(o.experience)) throw new Error("This isn't a CV file saved from this page.");
  const out: Record<string, unknown> = { ...emptyCv };
  const shapes: Record<string, string[]> = {
    skills: ["label", "items"], experience: ["role", "org", "start", "end", "points"], projects: ["name", "link", "body"], education: ["award", "school", "start", "end", "details"],
    certificates: ["name", "issuer", "year"], referees: ["name", "role", "contact"], extra: ["title", "body"],
  };
  for (const [k, v] of Object.entries(emptyCv)) {
    const got = o[k];
    if (typeof v === "string" || typeof v === "boolean") {
      if (typeof got === typeof v) out[k] = got;
    } else if (Array.isArray(got)) {
      out[k] = got
        .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
        .map((x, i) => Object.fromEntries([["id", `${k}-${i}`], ...shapes[k]!.map((f) => [f, typeof x[f] === "string" ? x[f] : ""])]));
    }
  }
  return out as Cv;
}
