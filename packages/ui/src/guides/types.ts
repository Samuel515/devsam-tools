// Long-form content for tool guides.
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

export type Guide = {
  /** 2–3 sentences, specific to this tool. */
  intro: string;
  sections: GuideSection[];
};
