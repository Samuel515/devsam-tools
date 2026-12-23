import type { Guide } from "./types";

// Checked against apps/keyboard/src/lib/keys.ts and components/KeyTester.tsx.
export const guide: Guide = {
  intro: "A broken key isn't always easy to notice. You may only find out when a password fails. This page shows each key as it reaches your computer. This guide explains how to test a keyboard properly, and how to tell a broken key from one that the computer keeps for itself.",
  sections: [
    {
      heading: "Running the test",
      steps: [
        "Choose **Laptop**, **No number pad** or **Full size**.",
        "Press **Start the test**.",
        "Press every key once, row by row.",
        "Look for keys that stayed white. They're also listed below the keyboard once there are 40 or fewer left.",
        "Press **Stop** with the mouse, or press Esc three times in a row."
      ],
      after: [
        "While the test runs, keys do nothing except light up. Tab doesn't move around the page, and F5 doesn't reload it. When you stop, they work normally again. **Start over** clears the result."
      ]
    },
    {
      heading: "Reading the colours",
      list: [
        { title: "White", body: "means the key hasn't been pressed yet, or that it doesn't work." },
        { title: "Coloured", body: "means the key worked at least once." },
        { title: "Dark", body: "means the key is down at this moment. If it stays dark after you let go, it may be stuck." },
        { title: "Dashed", body: "keys are missing on many laptops, so they aren't counted." }
      ]
    },
    {
      heading: "The numbers below",
      paragraphs: [
        "**Last key** names the key by its position, so you can see whether it was the left or the right Shift. Below that is the character it typed, and how often it was pressed.",
        "Use the count to find a key that fails now and then. Press it slowly 20 times. If the count is lower, some presses didn't arrive. If it's higher, the key types twice, which is a common fault in older keyboards. Holding a key down counts as one press."
      ]
    },
    {
      heading: "Several keys at once",
      paragraphs: [
        "**Most at once** is the largest number of keys that were down together. This matters for games and for fast typing. Many simple keyboards handle only certain groups of three or more keys. Press another one, and it's ignored.",
        "That isn't a fault. It's how the keyboard is built. Try the groups you use, such as W, A, Shift and Space, instead of pressing keys at random."
      ]
    },
    {
      heading: "Keys that don't show up",
      paragraphs: [
        "A web page only sees what the computer passes on. A few keys often stay white, although nothing is wrong with them:"
      ],
      list: [
        { title: "Fn", body: "works inside the keyboard. It isn't in the picture for that reason." },
        { title: "Brightness and volume keys", body: "are often handled by the laptop itself. If the volume changes, the key works." },
        { title: "Windows or Command", body: "may open its menu and take you away from the page. Click on the page and go on." },
        { title: "Print Screen", body: "may show up only when you let it go." },
        { title: "F1 to F12", body: "can be set to do other things on a laptop. Hold Fn and press them again." },
        { title: "Some combinations,", body: "such as Ctrl and W, still belong to the browser. Press keys one at a time to be safe." }
      ]
    },
    {
      heading: "Languages and layouts",
      paragraphs: [
        "The test uses the position of each key and not the letter on it. A French or German keyboard works the same way, and in Chrome and Edge the picture shows the letters of your own layout. Keys that exist only on some keyboards, such as the one beside the left Shift in Europe, are listed under **Other keys that worked**.",
        "On a Mac, the picture shows Cmd and Opt instead of Win and Alt. The order of those keys may differ from yours, but the right one still lights up."
      ]
    },
    {
      heading: "If a key doesn't work",
      steps: [
        "Try it in another program, so you know the browser isn't the cause.",
        "Restart the computer.",
        "Turn it off, hold the keyboard upside down and tap it gently, or use compressed air.",
        "Connect another keyboard. If the same key fails there, too, look at the settings and not at the keyboard.",
        "If it still fails on a laptop, a repair shop can usually replace the keyboard."
      ],
      after: [
        "After a spill, turn the computer off at once and let it dry for a day or two before you test it."
      ]
    },
    {
      heading: "Your privacy",
      paragraphs: [
        "Your key presses are counted in the page and forgotten when you close it. Nothing is saved or sent, apart from the keyboard type you chose, which this browser remembers. Even so, there's no need to type a password here. Press the keys in order instead."
      ]
    }
  ]
};
