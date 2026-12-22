import type { Guide } from "./types";

// Checked against apps/speak/src/components/Reader.tsx and packages/ui/src/lib/speech.ts.
export const guide: Guide = {
  intro:
    "Text to Speech reads your text aloud with the voices already in your browser and device. Use it to check an essay, listen to notes, or rest your eyes. This guide explains how to follow along, how to get better voices, which voices send your text over the internet, and why the speech can't be saved as a file.",
  sections: [
    {
      heading: "Listening to your text",
      steps: [
        "Paste or type your text, or open a TXT file.",
        "Choose a voice. The list is grouped by language.",
        "Choose a speed. Normal is a good start.",
        "Press **Read aloud**.",
      ],
      after: [
        "The sentence being read is highlighted, and the page keeps it in view. Press any other sentence to jump to it. You can change the voice or the speed while it reads, and the current sentence starts again with the new setting.",
        "**Pause** stops the voice, and **Carry on** repeats the sentence you were in from its beginning. **Stop and edit** takes you back to the text box.",
      ],
    },
    {
      heading: "Checking your own writing",
      paragraphs: [
        "When you read your own work, you tend to see what you meant to write. A voice reads what's really there. Listen for these:",
      ],
      list: [
        { title: "Missing or repeated words.", body: "They're easy to skip with your eyes and obvious to your ears." },
        { title: "Sentences that run on.", body: "If you lose the thread, so will your reader." },
        { title: "The same word again and again.", body: "Repetition stands out when it's spoken." },
        { title: "Missing commas and full stops.", body: "The voice rushes through places where you wanted a pause." },
      ],
      after: ["Keep the speed at normal or a little slower for this. [Word Counter](/word-counter/) can tell you the length once you've finished."],
    },
    {
      heading: "Studying by ear",
      paragraphs: [
        "Paste one topic at a time, so you can find your place again. Start at normal speed and move up as you get used to the voice. Many people are comfortable at 1.25 or 1.5 times. For a new language, use a voice that belongs to that language, and try 0.8.",
        "Each line is read separately, so headings and lists get a natural pause even without a full stop.",
      ],
    },
    {
      heading: "Voices on your device and online voices",
      paragraphs: [
        "Some browsers offer two kinds of voice. Voices on your device do the work on your device. Online voices are run by a company, usually the maker of your browser, and often sound more natural. To use one, your browser sends that company the text it's going to read.",
        "This page marks those voices “online, sends your text”, shows a notice when you pick one, and never picks one for you. For private letters, medical notes or work documents, stay with a voice that isn't marked.",
        "The marks come from your browser. On a phone, the phone's own speech engine reads the text, and its settings may allow better voices over the internet. Look in the speech settings if that matters to you.",
      ],
    },
    {
      heading: "Getting better voices",
      paragraphs: ["The voices come from your device, so that's where you add more. The exact names of the menus change between versions:"],
      list: [
        { title: "Windows:", body: "look for Speech under Time & language in Settings." },
        { title: "Mac:", body: "look for the spoken content or read and speak settings, under Accessibility." },
        { title: "iPhone and iPad:", body: "look for the spoken content or read and speak settings, under Accessibility." },
        { title: "Android:", body: "search the settings for “text-to-speech”." },
      ],
      after: ["Reload this page after adding a voice. Not every voice on a device is offered to websites, so some may not appear."],
    },
    {
      heading: "Why you can't download the speech",
      paragraphs: [
        "Browsers let a page play their built-in voices, but they don't hand the sound over, so there's nothing to save. That's why this tool is for listening only. Pages that offer an MP3 usually make it on their own servers, which means sending them your text.",
        "If you need a recording, read the text yourself with [Voice Recorder](/voice-recorder/).",
      ],
    },
    {
      heading: "If it stops or stays silent",
      list: [
        { title: "No sound:", body: "check the volume. On an iPhone, check the silent switch too." },
        { title: "The voice didn't start:", body: "choose another one. Online voices need a connection." },
        { title: "Strange pronunciation:", body: "the voice may be for a different language from your text. Names and abbreviations can also go wrong, so spell them the way they sound." },
        { title: "It stops when the phone locks:", body: "phones often silence a page when the screen is off. Keep it on while you listen." },
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "This page doesn't send your text to us. It keeps your text, voice and speed in your browser, so they're there when you come back. On a shared computer, press **Clear** when you've finished. The only time text leaves your device is when you choose a voice that works online.",
      ],
    },
  ],
};
