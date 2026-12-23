import type { Guide } from "./types";

// Checked against apps/typing/src/lib and components/TypingTest.tsx.
export const guide: Guide = {
  intro: "A typing test gives two numbers: how fast you type and how often you hit the right key. This guide explains how both are worked out here, how to get a fair result, and how to get faster without picking up bad habits.",
  sections: [
    {
      heading: "Taking the test",
      steps: [
        "Choose what to type: **Words**, **Sentences** or **My text**.",
        "Choose a time, from 15 seconds to 5 minutes. One minute is the usual choice.",
        "Click or tap the text and start typing. The clock starts with your first key.",
        "Press the space bar after each word. You can go back with Backspace to fix a mistake.",
        "When the time is up, your result appears. **Try again** starts a new test."
      ],
      after: [
        "The next letter has a yellow background. Letters you got wrong turn red, and a finished word with a mistake in it is underlined. If you skip a letter, only that word is marked, and the next word starts clean."
      ]
    },
    {
      heading: "What the numbers mean",
      list: [
        { title: "Words a minute", body: "counts a word as five characters, with spaces included. This is the usual rule, and it makes long and short words fair. Only words without a mistake count, together with the space after them." },
        { title: "Accuracy", body: "is the share of keys that were right the first time. A mistake still counts after you've fixed it, because fixing it took time." },
        { title: "Before mistakes", body: "is your speed with everything you typed, right or wrong. If it's much higher than your real speed, you're typing too fast for your fingers." },
        { title: "Keys to practise", body: "lists the letters you missed most often in this test." }
      ]
    },
    {
      heading: "What's a good speed?",
      paragraphs: [
        "Many adults who type every day reach about 40 to 60 words a minute. People who look at the keys and use two fingers are often below 35. Around 70 is fast, and people who type for a living can go well above that. For office jobs with a typing test, the advert usually says what they want, so check it before you practise.",
        "Accuracy matters more than it seems. At 90%, one key in ten is wrong, and you spend a lot of time going back. Aim for 95% or better, and let the speed follow."
      ]
    },
    {
      heading: "Getting a fair result",
      list: [
        { body: "Take three tests and look at the middle one. Any single test can be lucky or unlucky." },
        { body: "Compare tests of the same length. Most people are faster over 15 seconds than over 5 minutes." },
        { body: "**Sentences** are harder than **Words**, because they have capital letters, commas and numbers. They're closer to real work." },
        { body: "Use the keyboard you normally use. A new laptop can cost you 10 words a minute for the first few days." }
      ],
      after: [
        "Your best speed for each kind of test and each time is saved on this device. **Clear my best scores** removes them all."
      ]
    },
    {
      heading: "How to get faster",
      paragraphs: [
        "Slow down first. Type at a speed where you make almost no mistakes, and stay there until it feels easy. Your fingers learn whatever you repeat, and that includes the mistakes.",
        "Put your index fingers on F and J. Most keyboards have a small bump on those keys so that you can find them without looking. Each finger then has its own keys above and below. It feels slower for the first week or two, and then it gets faster than looking down.",
        "Ten minutes a day works better than an hour at the weekend. Look at **Keys to practise** after a test, and write a few sentences full of those letters in **My text**."
      ]
    },
    {
      heading: "Using your own text",
      paragraphs: [
        "**My text** takes anything you paste or write: a speech, code comments, vocabulary, or a text in another language. The test ends when you finish the text or when the time runs out, whichever comes first. Line breaks become spaces, and curly quotes count the same as straight ones.",
        "No best score is kept for your own text, because every text is different."
      ]
    },
    {
      heading: "On a phone",
      paragraphs: [
        "The test works with a phone's keyboard too. The page asks the keyboard not to correct your typing, but some keyboards still suggest words. If you tap a suggestion or slide over the letters, the whole word counts at once, so the result says more about the keyboard than about you. Turn suggestions off for a true result.",
        "Phones and computers are different skills, so don't compare the two."
      ]
    },
    {
      heading: "Privacy",
      paragraphs: [
        "What you type stays in your browser and is never sent anywhere. Only your best speeds are saved, on this device. Pasting into the test itself is switched off, since that would only test your clipboard. For longer practice with breaks, use the [Study Timer](/study-timer/), and count the words in your text with the [Word Counter](/word-counter/)."
      ]
    }
  ]
};
