import type { Guide } from "./types";

// Checked against apps/words/src/lib/count.ts and components/WordCounter.tsx.
export const guide: Guide = {
  intro:
    "Word Counter gives you live statistics for any text you type or paste: words, characters, sentences, reading and speaking time, and the words you use most. This guide explains exactly how each number is worked out, how to use the built-in limits, and how to get the most from the keyword list.",
  sections: [
    {
      heading: "What it counts, and how",
      list: [
        { title: "Words", body: "are runs of letters or numbers. Contractions and hyphenated words such as \"don't\" and \"well-known\" count as one word. Accented letters and tone marks, as in French, Yoruba or Vietnamese, are handled properly. The rule works for any language that separates words with spaces; it isn't designed for Chinese or Japanese, which don't." },
        { title: "Characters", body: "counts everything, including spaces and line breaks. An emoji counts as one character, as people expect, even though computers often store it as two." },
        { title: "Characters without spaces", body: "is the same count with all spaces, tabs and line breaks removed. Some assignments and translation quotes use this figure." },
        { title: "Sentences", body: "end with a full stop, question mark, exclamation mark or ellipsis. Abbreviations like \"e.g.\" or \"Dr.\" can make this count a little high." },
        { title: "Paragraphs", body: "are blocks of text separated by a blank line. A single line break doesn't start a new paragraph." },
        { title: "Lines", body: "counts every line break, including empty lines." },
      ],
      after: [
        "You also get the average word length in letters, the average sentence length in words, and the longest word. Long average sentences, above about 20–25 words, are a common sign that text is harder to read than it needs to be.",
      ],
    },
    {
      heading: "How reading and speaking time are estimated",
      paragraphs: [
        "**Reading time** divides the word count by 238 words per minute, a commonly used average for adults reading silently. **Speaking time** divides by 150 words per minute, a typical pace for a talk or presentation.",
        "Both are estimates. Technical text, unfamiliar topics and second-language reading are slower; light reading is faster. For a speech, rehearse with a timer: nerves usually speed people up, and pauses for slides and questions slow them down. A 10-minute slot fits roughly 1,500 words, minus time for pauses.",
      ],
    },
    {
      heading: "Checking text against common limits",
      paragraphs: [
        "The **Limits** panel compares your character count with six common targets and shows how much room you have left or how far over you are:",
      ],
      list: [
        { title: "X (Twitter) post", body: "280 characters for a standard account." },
        { title: "SMS message", body: "160 characters for one standard text message. Longer messages are split into parts, and some characters, such as emoji, reduce how much fits in each part." },
        { title: "Meta description", body: "160 characters, a common guideline for the summary search engines may show under your page title." },
        { title: "Page title", body: "60 characters, a common guideline for the title shown in search results." },
        { title: "Instagram caption", body: "2,200 characters." },
        { title: "LinkedIn post", body: "3,000 characters." },
      ],
      after: [
        "The title and description figures are guidelines, not rules: search engines cut text off by its width in pixels, so a title full of wide letters may be trimmed earlier. Put the important words first. Platforms also change their limits from time to time, so if a post is rejected, check the platform's own help pages.",
        "For essays and applications, the limit is usually in words, not characters. Check whether your institution counts titles, headings, footnotes and references, and paste only the parts that count.",
      ],
    },
    {
      heading: "Using the keyword list",
      paragraphs: [
        "**Top words** lists the 12 words you use most, with how many times each appears and its share of all words. By default it skips very common words (\"the\", \"and\", \"is\" and about 70 others) and single letters, so the list shows what your text is actually about. Untick **Skip common words** to see everything.",
        "Use it to spot words you repeat without noticing, such as \"very\", \"really\" or the same adjective three times in a paragraph. For web pages, check that the topic you want to be found for actually appears in your text, in the words people would search for. Don't chase a particular percentage: writing that repeats a phrase unnaturally reads badly to people and does nothing for search rankings.",
      ],
    },
    {
      heading: "Changing case and other tidying",
      paragraphs: [
        "Buttons above the text box convert everything to UPPERCASE, lowercase, Title Case or Sentence case. Sentence case capitalises the first letter after each full stop, question mark or exclamation mark, which fixes text accidentally typed with Caps Lock on. Proper nouns will need capitals added back by hand.",
        "Copy puts the whole text on your clipboard, and Clear empties the box. Your text is saved in your browser as you type, so it's still there if you close the tab by mistake. It stays on your device until you clear it.",
      ],
    },
    {
      heading: "Privacy, and related tools",
      paragraphs: [
        "Counting happens in your browser as you type, so drafts, essays and confidential documents are never sent anywhere. If your text is written in Markdown, preview and export it with the [Markdown Reader](/tools/markdown-reader/), which shows its own word count and reading time.",
      ],
    },
  ],
};
