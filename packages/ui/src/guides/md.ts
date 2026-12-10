import type { Guide } from "./types";

// Checked against apps/md/src/components/MarkdownApp.tsx, lib/render.ts and styles/md.css.
export const guide: Guide = {
  intro:
    "Markdown Reader turns plain .md files into a formatted page you can read, edit and export. This guide covers what Markdown is, which features the reader understands, how to get a clean PDF or HTML file out of it, and why a document sometimes renders differently than you expected.",
  sections: [
    {
      heading: "What Markdown is, in one minute",
      paragraphs: [
        "Markdown is a way of writing formatted text with ordinary characters. A line starting with `#` becomes a heading, text wrapped in `**` becomes bold, and a line starting with `-` becomes a bullet point. The file stays plain text, so it opens in any editor.",
        "That's why it's everywhere in software: README files on GitHub, project documentation, changelogs, and notes apps such as Obsidian all use it. The catch is that a raw .md file looks cluttered on its own. A reader like this one shows it the way it was meant to look.",
      ],
    },
    {
      heading: "What the reader renders",
      paragraphs: ["The reader follows GitHub-flavoured Markdown, the variant most people write today. On top of the basics (headings, bold, italics, links, images, quotes and lists) it handles:"],
      list: [
        { title: "Tables", body: "written with pipes and dashes, shown as proper tables that scroll sideways on small screens." },
        { title: "Task lists", body: "such as `- [ ]` and `- [x]`, shown as checkboxes." },
        { title: "Strikethrough", body: "with `~~double tildes~~`." },
        { title: "Fenced code blocks", body: "with syntax highlighting for common languages. Put the language name straight after the three opening backticks (for example `js` or `python`) for the most accurate colours. Every code block gets a Copy button." },
        { title: "Automatic links", body: "Plain web addresses become clickable, and links to other websites open in a new tab." },
        { title: "Heading anchors and a contents list", body: "Each heading gets its own link, and on wider screens an \"On this page\" panel lists the headings so you can jump around long documents." },
      ],
      after: [
        "Some extensions you may have seen elsewhere aren't supported: maths formulas, Mermaid diagrams and footnotes will show as plain text. Raw HTML inside the Markdown is allowed, but it's cleaned first, so scripts and other unsafe code are removed.",
      ],
    },
    {
      heading: "Opening and editing a file",
      paragraphs: [
        "You can open a document in three ways: choose a file, drop it anywhere on the page, or paste a link. The reader accepts .md, .markdown, .mdx and .txt files, along with a few rarer Markdown extensions. For links, you can paste a normal GitHub or GitLab file page and the reader fetches the raw file for you.",
        "There are three views. **Read** shows only the formatted page. **Edit** shows the plain text so you can change it. **Split** shows both side by side, and the preview scrolls along with the editor so you can see the effect of each change. In the editor, the Tab key inserts two spaces instead of jumping out of the text box, which helps with nested lists and code.",
        "Your document, view and text size are saved in your browser as you work, so closing the tab doesn't lose anything.",
      ],
    },
    {
      heading: "Exporting to PDF, HTML or Markdown",
      paragraphs: ["Open the download menu at the top right of the tool. It has three options."],
      steps: [
        "**Download .md** saves your current text, including any edits, as a Markdown file.",
        "**Download HTML** saves a single standalone web page with simple built-in styles. It needs no other files, works offline, and switches to dark colours automatically if the reader's device is set to dark mode.",
        "**Print or save as PDF** opens your browser's print dialog. Choose \"Save as PDF\" (or \"Microsoft Print to PDF\" on Windows) as the printer to get a PDF file. Only the document prints: the toolbar, contents panel and site navigation are hidden.",
      ],
    },
    {
      heading: "Tips for a clean printed PDF",
      list: [
        { title: "Check the preview first", body: "The print dialog shows every page before you save. Scroll through it to catch tables or images that split awkwardly." },
        { title: "Margins", body: "The reader sets 18 mm page margins. If you need more room, choose \"Minimum\" or \"Custom\" margins in the print dialog's extra settings." },
        { title: "Headers and footers", body: "Browsers add the date, page title and web address to each page by default. Untick \"Headers and footers\" for a cleaner document." },
        { title: "Long code lines", body: "Code blocks wrap onto the next line in print, so nothing is cut off at the page edge, and they print on a light grey background." },
        { title: "Page breaks", body: "There's no manual page-break control, so the browser decides where pages end. If a heading lands at the very bottom of a page, adding a little text above it or changing the paper size usually moves it." },
      ],
    },
    {
      heading: "When the output doesn't look right",
      list: [
        { title: "Two lines merged into one", body: "In Markdown a single line break doesn't start a new line. Leave a blank line between paragraphs, or end the line with two spaces." },
        { title: "A table shows as plain text", body: "Tables need a header row and a separator row of dashes (`| --- |`) directly under it, with no blank line between them." },
        { title: "A list continues the code block, or the other way round", body: "Code blocks need a closing fence. If one is missing, everything after it is treated as code." },
        { title: "Images don't appear", body: "Relative image paths such as `images/logo.png` point to files on your computer that the reader can't see. Images with full web addresses work." },
        { title: "A link won't open", body: "Some websites block other pages from reading their files. Use a GitHub, GitLab or raw file link, or download the file and open it directly." },
      ],
    },
    {
      heading: "Where your files go",
      paragraphs: [
        "Files you open are read and rendered in your browser and are never uploaded. The only network request is when you paste a link, and that request goes straight from your browser to the site hosting the file. If you need a word count with more detail, paste the text into the [Word Counter](/tools/word-counter/), and use the [Dev Formatter](/tools/dev-formatter/) to tidy any JSON snippets before you add them to your docs.",
      ],
    },
  ],
};
