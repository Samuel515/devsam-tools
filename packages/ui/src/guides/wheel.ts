import type { Guide } from "./types";

// Checked against apps/wheel/src/lib/wheel.ts and components/SpinWheel.tsx.
export const guide: Guide = {
  intro: "A spinning wheel makes a random choice that everyone can watch. It suits a raffle, a classroom, or a family that can't agree on dinner. This guide shows how to set it up, explains how the winner is chosen, and gives some advice for draws where a prize is at stake.",
  sections: [
    {
      heading: "Your first spin",
      steps: [
        "Delete the example and type your own names or choices, one on each line. You can also paste a list from a spreadsheet or a chat.",
        "Press **Spin**. The wheel turns for about five seconds.",
        "The slice under the pointer wins, and its name appears in large letters below the wheel."
      ],
      after: [
        "Empty lines are ignored. For numbered tickets, type the highest number next to **Or use numbers from 1 to** and press **Fill**. This replaces the list."
      ]
    },
    {
      heading: "How the winner is chosen",
      paragraphs: [
        "The page picks the winner the moment you press the button. It uses the random numbers that your browser also uses for security, which can't be guessed. Then it turns the wheel so that it stops on that slice. Where it stops inside the slice is random too, and has no meaning.",
        "Every slice is the same size and has the same chance. With 20 names, each has 1 chance in 20 on every spin. The wheel doesn't remember earlier spins, so the same name can win twice in a row. With 20 names, that happens once in 20 spins on average. It looks odd, but it's what fair looks like.",
        "There's no way to choose the winner in advance."
      ]
    },
    {
      heading: "Taking winners off",
      paragraphs: [
        "For several prizes, you usually want several people. After a spin, press **Take it off the wheel** to remove that slice. Or tick **Take each winner off the wheel**, and it happens by itself. The winner then stays in view until you press **Spin again**, so everybody can see where the wheel stopped.",
        "If a name is on the list more than once, only the slice that won is removed. Delete the other lines by hand if that person should be out."
      ]
    },
    {
      heading: "Giving some entries a better chance",
      paragraphs: [
        "Write an entry on two lines and it gets two slices, so its chance is doubled. That's handy when people buy more than one ticket, or when you'd like pizza to win a bit more often. **Mix the order** spreads the copies around the wheel. This changes how it looks, not the chances."
      ]
    },
    {
      heading: "Ideas",
      list: [
        { title: "In class:", body: "choose who answers next. Take each name off until everybody has had a turn." },
        { title: "Giveaways:", body: "paste the names of everyone who commented, and record your screen while you spin." },
        { title: "Chores:", body: "put the jobs on the wheel, and let each person spin for one." },
        { title: "Games:", body: "use it for dares, teams or who goes first." },
        { title: "Small decisions:", body: "if you're disappointed by what the wheel says, you've found out what you wanted." }
      ]
    },
    {
      heading: "Draws with a real prize",
      paragraphs: [
        "Show the full list before you spin, and say how many winners there will be. Decide what happens if a winner doesn't answer. Spin once for each prize, because a second spin always looks like cheating, even if there was a good reason.",
        "Recording the screen gives you something to show later. The [Screen Recorder](/screen-recorder/) does this in a computer's browser. **Copy list** gives you the winners in the order they were drawn.",
        "Many countries have rules for raffles and competitions, above all when people pay to enter. The wheel only makes the choice. Check what your local rules ask for."
      ]
    },
    {
      heading: "Large lists",
      paragraphs: [
        "The wheel holds up to 1,000 entries. If you paste more, the page tells you how many were left out. Names are shortened on the wheel when they don't fit, and past about 150 entries the slices are too thin for any text. The full name of the winner always appears below."
      ]
    },
    {
      heading: "Sound and movement",
      paragraphs: [
        "Three short notes play when the wheel stops. Untick **Play a sound at the end** to turn them off. If your device is set to reduce movement, the wheel goes straight to the result."
      ]
    },
    {
      heading: "What's saved",
      paragraphs: [
        "Your list, the winners and the two settings are kept in this browser, so they're still there tomorrow. Nothing is sent anywhere. On a shared computer, press **Clear** and **Clear list** when you're done. After the first visit, the page also works without internet if you've installed the site as an app."
      ]
    }
  ]
};
