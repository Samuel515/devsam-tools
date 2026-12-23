import type { Guide } from "./types";

// Checked against apps/timer/src/lib and components/StudyTimer.tsx.
export const guide: Guide = {
  intro: "It's easier to start studying when you know that a break is coming. This timer runs short sessions of focus with breaks between them, a method many people know as Pomodoro. This guide shows how to set it up, how to use the breaks, and how to make sure you hear it.",
  sections: [
    {
      heading: "A normal round",
      steps: [
        "Pick one thing to work on, and put your phone out of reach.",
        "Press **Start** and work until you hear the sound. The first session is 25 minutes.",
        "Take a 5-minute break when it ends. Stand up and look at something far away.",
        "After four sessions, the timer gives you a long break of 15 minutes. Then it begins again."
      ],
      after: [
        "The time left also shows in the browser tab, so you can work in another tab or program. Below the buttons you can see how many sessions you've done since the last long break, and your total for today."
      ]
    },
    {
      heading: "Making it fit you",
      list: [
        { title: "Lengths.", body: "Any whole number of minutes from 1 to 180. If 25 minutes ends just as you get going, try 50 and 10. If it feels long, start with 15 and 3." },
        { title: "Sessions per round", body: "sets how many come before a long break." },
        { title: "Start the next part by itself", body: "keeps the timer going without a click. Without it, the timer waits for you after every part, which is better if you tend to forget the breaks." },
        { title: "Sound at the end.", body: "Choose a bell, a chime or beeps, or no sound at all. **Test** plays it at the volume you set." }
      ],
      after: [
        "A new length doesn't change a session that has already begun. It counts from the next one, or after you press **Reset**. Your settings are saved on this device."
      ]
    },
    {
      heading: "Pause, reset and skip",
      paragraphs: [
        "**Pause** stops the clock and keeps your place. **Reset** takes the current part back to its full length. **Skip** goes to the next part. A focus session that you skip or reset isn't counted, so today's total shows only the sessions you finished.",
        "You can also choose **Focus**, **Short break** or **Long break** at the top at any time. This stops the timer and sets it to that part."
      ]
    },
    {
      heading: "Making sure you hear it",
      paragraphs: [
        "Keep the page open. It can be in a background tab or a minimised window, but closing it stops the sound. Browsers slow down pages in the background, so this timer watches the clock in a way that isn't slowed down. The time stays right even if the page was asleep for a while.",
        "Phones are stricter. When the screen locks, the browser usually goes to sleep, and the sound may come only when you unlock it. Turn on **Keep the screen on while it runs** and leave the page in front. This uses more battery, and some phones refuse it when the battery is low. If you need to lock your phone, its own clock app is the better choice.",
        "If you hear nothing on a computer, press **Test**. Then check that the tab isn't muted and that the sound goes to the right speakers. A computer that goes to sleep can't ring either."
      ]
    },
    {
      heading: "If you close the page or lose power",
      paragraphs: [
        "The timer remembers when the current part should end. If you reload the page or open it again in time, it carries on from the right place. If the time ran out while it was closed, a focus session is still counted, and the next part waits for you to press **Start**. After more than a minute away, it never starts the next part by itself, so a closed laptop doesn't collect study time."
      ]
    },
    {
      heading: "Using the breaks well",
      list: [
        { body: "Leave the desk if you can. Fill your water, stretch, or look out of the window." },
        { body: "Be careful with social media. Five minutes easily becomes thirty, and your head doesn't rest." },
        { body: "Stop when the break starts, even in the middle of a sentence. It makes it easier to begin again." },
        { body: "Use the long break to eat something or go outside." }
      ]
    },
    {
      heading: "Planning a study day",
      paragraphs: [
        "Sessions are a good way to plan. Before you begin, guess how many a task will need: one to read a chapter, two for a set of exercises. After a week you'll know how long things really take you.",
        "Few people can do more than eight to ten good sessions in a day. If you did six and finished what you planned, that's a good day. Use the first few minutes of each session to write down what you remember from the last one. It feels harder than reading the page again, and you'll remember more.",
        "If something else comes to mind while you work, write it on paper and go back to your task. It'll still be there in the break."
      ]
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Your settings, the timer and your totals for the last few days stay in this browser and are never sent anywhere. To have your notes read aloud during a break, try [Text to Speech](/text-to-speech/). To warm up your fingers, take the [Typing Speed Test](/typing-speed-test/)."
      ]
    }
  ]
};
