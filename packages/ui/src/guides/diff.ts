import type { Guide } from "./types";

// Checked against apps/diff/src/lib/compare.ts and components/DiffChecker.tsx.
export const guide: Guide = {
  intro:
    "Diff Checker puts two versions of a text next to each other and marks what changed. It works for contracts, essays, lists, settings and code. This guide shows how to read the result, when to ignore spaces and capitals, and how to deal with texts that come from Word or PDF files.",
  sections: [
    {
      heading: "Comparing two texts",
      steps: [
        "Paste the older version into **Original text**, or press **Open file**.",
        "Paste the newer version into **Changed text**.",
        "Read the result underneath. It updates each time you change something.",
      ],
      after: ["If you mixed up the two sides, press **Swap**. To see how it works first, press **Try an example**."],
    },
    {
      heading: "Reading the result",
      paragraphs: [
        "The line above the result counts what changed: lines that are different, lines that were added and lines that were removed. Below it, a minus sign marks the old version of a line and a plus sign marks the new one. Inside a changed line, the exact words are in a stronger colour, so a single new digit in a long paragraph is easy to spot.",
        "**Side by side** is best on a computer. The two texts stay level, and a grey space shows where one of them has no matching line. **One column** puts the old lines above the new ones. It needs less width, so it's what you get on a phone.",
        "The numbers on the left are line numbers. They count each text separately, so they drift apart after an added or removed line.",
      ],
    },
    {
      heading: "Long texts",
      paragraphs: [
        "**Hide unchanged parts** folds everything that's the same, and leaves three lines around each change so that you can see where you are. Press a folded part to open it. Untick the option to see the whole text.",
        "Each file can be up to 5 MB, which is a very long book. A text of more than about 200,000 characters is shown as a short preview that you can't edit, because such a long text box makes browsers slow. Two long texts that have almost nothing in common take the most work. If the comparison takes too long, the page stops and says so. Compare one chapter or one section at a time instead.",
      ],
    },
    {
      heading: "What to ignore",
      list: [
        { title: "Ignore extra spaces", body: "skips differences in indentation, double spaces and spaces at the end of a line. Use it for code that was only reformatted, or text copied from a website." },
        { title: "Ignore capitals", body: "treats Total and total as the same. It helps with lists of names or email addresses." },
      ],
      after: [
        "Leave both off for contracts and settings. In some file types, such as Python and YAML, spaces change the meaning.",
        "Windows and other systems store the end of a line in different ways. Counting that would mark every line as changed, so the page only mentions it in a sentence.",
      ],
    },
    {
      heading: "Word, PDF and Excel files",
      paragraphs: [
        "The page compares plain text, so it can't open these files. Open the document, select everything, copy it and paste it here. You'll see changes in the words, but not in bold text, fonts, pictures or page layout.",
        "Text from a PDF often has a line break at the end of every printed line. If a sentence was added, all the lines after it move, and many will be marked. When you can, get the text from the original document instead of the PDF.",
        "For a spreadsheet, save each version as a CSV file and open those. Sort both by the same column first, or moved rows will look like changes.",
      ],
    },
    {
      heading: "Moved text",
      paragraphs: ["If a paragraph moved from the top to the bottom, it's shown as removed in one place and added in another. That's how nearly all comparison tools work, because they read both texts from top to bottom. If you see a removed block, look for the same block further down before you decide that it's gone."],
    },
    {
      heading: "Checking a contract or an agreement",
      paragraphs: [
        "When somebody sends back a document with a few small changes, compare it with the version you sent. It takes a minute, and it also shows the changes nobody mentioned. Look closely at numbers, dates, names, and small words such as not, may and must.",
        "The page finds the changes. It can't tell you what they mean, so ask a lawyer about anything important.",
      ],
    },
    {
      heading: "Patches for developers",
      paragraphs: ["**Copy patch** and **Patch file** give you the changes in the unified format that Git uses, always with the original spaces and capitals, whatever you chose to ignore. The file names in it come from the files you opened, or are original.txt and changed.txt. Edit the names if you want to apply the patch in a project. For JSON, tidy both sides with [Dev Formatter](/dev-formatter/) first, so that only real changes are left."],
    },
    {
      heading: "Privacy",
      paragraphs: ["Both texts stay in your browser. They aren't uploaded or saved, and they're gone when you close or reload the page."],
    },
  ],
};
