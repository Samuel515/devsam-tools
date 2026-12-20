// Long-form articles at devsamtools.com/guides/<slug>/.
// Text fields support two inline marks: **bold** and [link text](/path/ or https://...).

export type GuideSection = {
  heading: string;
  paragraphs?: string[];
  /** Ordered list, rendered after the paragraphs. */
  steps?: string[];
  /** Unordered list, rendered after the steps. A title makes the item lead with a bold phrase. */
  list?: { title?: string; body: string }[];
  /** Paragraphs rendered after the lists. */
  after?: string[];
};

export type Article = {
  slug: string;
  /** Page heading. */
  title: string;
  /** <title> tag; defaults to the heading. */
  metaTitle?: string;
  description: string;
  /** ISO date, e.g. 2026-12-04. */
  published: string;
  updated: string;
  intro: string;
  sections: GuideSection[];
  /** Paths of the tools this article uses, e.g. "pdf-compressor". */
  tools: string[];
  /** External sources for facts the article states. */
  sources: { label: string; url: string }[];
};
