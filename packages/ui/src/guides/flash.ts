import type { Guide } from "./types";

// Checked against apps/flash/src/lib/cards.ts, lib/print.ts and components/Flashcards.tsx.
export const guide: Guide = {
  intro: "Flashcards are an old way to learn, and a good one, because you have to find the answer in your own memory. This page adds a timetable: cards you know wait longer each time, and cards you miss come back soon. This guide explains how that works, how to bring in cards you already have, and how to print them.",
  sections: [
    {
      heading: "Your first deck",
      steps: [
        "Type a name under **New deck** and press **Create**. One deck for each subject or chapter is easiest to manage.",
        "Fill in the question and the answer, and press **Add card**. On a keyboard, Ctrl and Enter does the same.",
        "Press **Study** when you have a few cards.",
        "Think of the answer, turn the card, and say whether you knew it."
      ],
      after: [
        "On a computer you can do this without the mouse. Space turns the card, 1 means no and 2 means yes."
      ]
    },
    {
      heading: "When cards come back",
      paragraphs: [
        "Every new card is ready to study at once. When you know it, it comes back the next day. If you know it again, it waits 3 days, then 7, then 16, and after that 35. These gaps grow because a memory lasts longer each time you bring it back just before it fades.",
        "If you miss a card, it starts from the beginning. It also comes back in the same session, after three other cards, until you get it right.",
        "**For today** shows only the cards that are due. **All cards** goes through the whole deck, which is useful the night before an exam. Knowing a card before its day doesn't make the wait longer, so extra practice never upsets the timetable. Missing one still sends it back to the start."
      ]
    },
    {
      heading: "Being honest with yourself",
      paragraphs: [
        "Decide on your answer before you turn the card. If you were nearly right, press **No**. It costs you a few seconds now, and it's the cards you half know that go wrong in an exam.",
        "At the end you see how many you knew the first time, and you can go over the ones you missed again."
      ]
    },
    {
      heading: "Adding many cards at once",
      paragraphs: [
        "Open **Add many cards at once** and paste a list, or open a CSV or text file. Each line becomes one card. The two sides can be separated by a tab, a semicolon, a comma, a dash with spaces around it, an equals sign with spaces around it, or a colon and a space. The page looks for the one that most lines have, and shows the first card so you can check it."
      ],
      list: [
        { title: "From Excel or Google Sheets:", body: "put questions in the first column and answers in the second, then copy both columns and paste them." },
        { title: "From Quizlet:", body: "if your set can be exported, copy the text with a tab between the term and the definition." },
        { title: "From Anki:", body: "export the notes as plain text. Bold and colours are left out, and so are pictures and sounds." }
      ],
      after: [
        "Lines with only one side are skipped, and you're told how many. A deck can hold 2,000 cards."
      ]
    },
    {
      heading: "Languages and both directions",
      paragraphs: [
        "Tick **Show the answer side first** to turn the deck around. If your cards ask for the French word, you'll see the French and have to remember the meaning. Both directions share one timetable, so use the harder one for daily study."
      ]
    },
    {
      heading: "Printing",
      paragraphs: [
        "Open **Print or save the deck**. There are two ways to print:"
      ],
      list: [
        { title: "Both sides, 8 cards a page.", body: "In the print window, turn on two-sided printing and choose the long edge. The answers are placed so that each one lands behind its question." },
        { title: "One side, 4 cards to fold.", body: "Question and answer are next to each other. Cut along the full lines, fold on the dashed line, and glue or tape it shut." }
      ],
      after: [
        "Print at actual size, or 100%. Long text is made smaller to fit. If a card still has too much text, or has characters the font lacks, such as Chinese or emoji, the page tells you after it makes the file. Try one page first, because printers don't all turn the paper the same way."
      ]
    },
    {
      heading: "Keeping your cards safe",
      paragraphs: [
        "Decks are saved in your browser, on this device. Nothing is uploaded and there's no account, which also means nobody can bring them back if you clear the browser's data. A private window forgets them as soon as you close it.",
        "**Back up all decks** saves everything in one file, with your progress. **Open a backup** adds those decks on another phone or computer. It never replaces the ones that are already there. **CSV file** saves the cards of one deck for Excel or another flashcard app, without the progress.",
        "For a break between sessions, the [Study Timer](/study-timer/) counts 25 minutes and tells you when to stop."
      ]
    }
  ]
};
