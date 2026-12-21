import type { Family } from "@devsam/ui/lib/pdfdoc";
import type { SectionKey } from "./model.ts";

export type TemplateId = "engineering" | "corporate" | "modern" | "graduate" | "academic" | "skills" | "care" | "creative";

export type Template = {
  id: TemplateId;
  name: string;
  /** Who it suits. */
  suits: string;
  family: Family;
  accent: string;
  header: "left" | "center" | "band" | "sidebar";
  heading: "rule" | "caps" | "center" | "tab";
  /** Where dates go: at the end of the line, or in their own column. */
  dates: "right" | "column";
  order: SectionKey[];
  titles?: Partial<Record<SectionKey, string>>;
};

export const sectionTitles: Record<SectionKey, string> = {
  profile: "Profile", skills: "Skills", experience: "Experience", projects: "Projects", education: "Education", certificates: "Certifications",
  publications: "Publications", awards: "Awards", languages: "Languages", referees: "Referees", extra: "Other sections",
};

const tail: SectionKey[] = ["awards", "languages", "extra", "referees"];

export const templates: Template[] = [
  { id: "engineering", name: "Engineering", suits: "Software, IT, data and engineering", family: "carlito", accent: "#1f3a5f", header: "left", heading: "rule", dates: "right", order: ["profile", "skills", "experience", "projects", "education", "certificates", "publications", ...tail], titles: { projects: "Selected projects" } },
  { id: "corporate", name: "Corporate", suits: "Banking, law, accounting, government and NGOs", family: "gentium", accent: "#111111", header: "center", heading: "center", dates: "right", order: ["profile", "experience", "education", "certificates", "skills", "projects", "publications", ...tail], titles: { experience: "Professional experience" } },
  { id: "modern", name: "Modern", suits: "Marketing, sales, product and startups", family: "lato", accent: "#0f5c5c", header: "band", heading: "caps", dates: "right", order: ["profile", "experience", "skills", "projects", "education", "certificates", "publications", ...tail] },
  { id: "graduate", name: "Graduate", suits: "Students, NYSC, internships and first jobs", family: "fira", accent: "#7a2e4d", header: "left", heading: "caps", dates: "right", order: ["profile", "education", "projects", "experience", "skills", "certificates", "publications", ...tail] },
  { id: "academic", name: "Academic", suits: "Lecturing, research and postgraduate study", family: "gentium", accent: "#3a2f6b", header: "left", heading: "rule", dates: "column", order: ["profile", "education", "experience", "publications", "projects", "awards", "certificates", "skills", "languages", "extra", "referees"], titles: { profile: "Research interests", experience: "Research and teaching", projects: "Research projects", awards: "Grants and awards" } },
  { id: "skills", name: "Skills first", suits: "Career changers and gaps in work history", family: "carlito", accent: "#7a3b12", header: "center", heading: "tab", dates: "right", order: ["profile", "skills", "projects", "certificates", "experience", "education", "publications", ...tail], titles: { skills: "Key skills", projects: "Achievements", experience: "Work history" } },
  { id: "care", name: "Health and teaching", suits: "Nursing, medicine, pharmacy and schools", family: "lato", accent: "#1b5e3b", header: "left", heading: "tab", dates: "column", order: ["profile", "certificates", "experience", "education", "skills", "publications", "projects", ...tail], titles: { certificates: "Licences and certifications", experience: "Professional experience" } },
  { id: "creative", name: "Creative", suits: "Design, media, writing and content", family: "fira", accent: "#4b2a7b", header: "sidebar", heading: "caps", dates: "right", order: ["profile", "experience", "projects", "education", "publications", "skills", "certificates", ...tail], titles: { projects: "Selected work" } },
];

export const getTemplate = (id: TemplateId) => templates.find((t) => t.id === id) ?? templates[0]!;

/** Sections that sit in the coloured column of a two-column template. */
export const sideSections: SectionKey[] = ["skills", "certificates", "languages", "awards"];
