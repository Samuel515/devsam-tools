import type { Guide } from "./types";

// Checked against packages/ui/src/lib/sound.ts and packages/ui/src/react/sound.tsx.
export const guide: Guide = {
  intro:
    "Audio Trimmer cuts a sound file down to the part you need: a chorus for a ringtone, one answer from an interview, or a lecture without the ten minutes before it starts. It can also take a part out of the middle and join the ends. This guide covers exact cuts, fades, ringtones for iPhone and Android, and which format to save.",
  sections: [
    {
      heading: "Cutting a file",
      steps: [
        "Add your audio file. The wave appears as the file is read.",
        "Drag the two handles around the part you want.",
        "Press **Play this part** to hear it.",
        "Choose a format under **Save as**, and a fade if you want one.",
        "Press the **Make** button, listen to the result, and download it.",
      ],
      after: ["The new file gets the old name with “-cut” at the end, so it won't replace your original."],
    },
    {
      heading: "Getting the cut in the right place",
      paragraphs: [
        "The wave shows how loud the sound is. Flat stretches are silence, and tall bars are loud. In speech, the gaps between sentences are easy to see, and they're the best places to cut.",
        "For an exact cut, type the time in the **Start** and **End** boxes. They take hundredths of a second, such as 1:05.25. You can also play the file, pause it, and press **Start here** or **End here**.",
      ],
      list: [
        { title: "Music:", body: "start right on a beat. Try a few times that are a few hundredths apart, and listen to each." },
        { title: "Speech:", body: "leave a short gap before the first word, or it sounds clipped." },
      ],
    },
    {
      heading: "Removing a part from the middle",
      paragraphs: [
        "Choose **Cut it out**, and the part between the handles is removed instead of kept. The sound before and after it is joined. **Play the join** starts two seconds before the cut and skips over it, so you can hear how it will sound.",
        "If the join is too sudden, move the handles so that both ends fall in a quiet moment. To remove several parts, save the file and open the new one again. Save as WAV between steps, so the sound isn't encoded several times.",
      ],
    },
    {
      heading: "Fades",
      paragraphs: [
        "A fade in starts from silence and gets louder. A fade out does the opposite. Even half a second hides the click that a hard cut can leave. Two or three seconds suits the end of a song.",
        "Fades are added when the file is made, so you'll hear them in the result, not when you play the part first. They apply to the start and end of the new file, not to a join in the middle.",
      ],
    },
    {
      heading: "Making a ringtone",
      paragraphs: ["For **Android**, save an MP3 of about 30 seconds. Then open Settings, find the ringtone setting under Sound, and add your file. The names of the menus differ between phones."],
      list: [
        { title: "iPhone with iOS 26 or later:", body: "save the file to the Files app, open it, press Share, and look for Use as Ringtone. Technology sites report that this works with MP3 and M4A files of 30 seconds or less." },
        { title: "Older iPhones:", body: "choose **iPhone ringtone (M4R)**, then add the file from a computer or through Apple's GarageBand app." },
      ],
      after: ["When you choose the iPhone format, the handles can't be more than 30 seconds apart. That's the limit Apple gives for ringtones made in GarageBand on an iPhone."],
    },
    {
      heading: "Which format to save",
      list: [
        { title: "MP3:", body: "plays on almost anything. Choose it if you're not sure." },
        { title: "M4A:", body: "sounds a little better than an MP3 of the same size, and works on all recent phones and computers." },
        { title: "WAV:", body: "adds no loss, but takes about 10 MB a minute in stereo. Use it if you'll edit the file again." },
      ],
      after: [
        "The quality setting is in kilobits per second (kbps). 128 is enough for speech and 192 is good for music. MP3 goes up to 320, while M4A stops at 192. A high number can't bring back detail the original has already lost.",
        "M4A and ringtone files need an encoder that some browsers don't have. If they're missing from the list, use Chrome, Edge or a recent version of Safari.",
      ],
    },
    {
      heading: "If a file won't open",
      list: [
        { title: "It's a video.", body: "Take its sound out with [Video to MP3](/video-to-mp3/) first." },
        { title: "It's protected.", body: "Songs downloaded inside a streaming app are locked to that app, so no other program can open them." },
        { title: "It's very long, on an older phone.", body: "Some browsers have to read the whole file at once. For those the limit is 20 minutes. A computer, or an updated phone, doesn't have it." },
      ],
    },
    {
      heading: "Privacy and permission",
      paragraphs: [
        "Your file is opened, cut and saved by your own browser. It isn't uploaded. The first time you make an MP3, the page downloads a small encoder. After that it works without a connection.",
        "Details stored in the original, such as the artist and album picture, aren't copied to the new file. Using a song you own as your own ringtone is usually no problem, but sharing or selling cut versions of other people's music needs their permission.",
      ],
    },
  ],
};
