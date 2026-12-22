import type { Guide } from "./types";

// Checked against apps/voice/src/components/Recorder.tsx, packages/ui/src/react/sound.tsx and lib/capture.ts.
export const guide: Guide = {
  intro:
    "Voice Recorder turns your browser into a simple sound recorder. Talk, press Stop, cut off the untidy ends, and save an MP3 that you can send to anyone. This guide covers permission, getting a clear sound, trimming, and how to make sure a long recording isn't lost.",
  sections: [
    {
      heading: "Making a recording",
      steps: [
        "Press **Start recording**. Your browser asks whether this page may use the microphone. Allow it.",
        "Talk. The wave moves when it hears you, and the clock shows how long you've recorded.",
        "Press **Pause** if you're interrupted, and **Carry on** when you're ready.",
        "Press **Stop**.",
        "Trim the recording if you need to, choose a format, and press **Make MP3**. Then download it.",
      ],
      after: ["Files are named with the date and time, such as “Recording 2026-12-22 15.30”, so several recordings stay in order."],
    },
    {
      heading: "Getting a clear sound",
      list: [
        { title: "Choose a quiet, soft room.", body: "Curtains, carpets and beds soak up echo. Kitchens and empty rooms make it worse." },
        { title: "Get close.", body: "About a hand's width from the microphone is good. Speak slightly past it, not straight into it, so that p and b sounds don't pop." },
        { title: "Watch the wave.", body: "Bars around the middle of the height are fine. If they often reach the top, move back a little, or the sound will be harsh." },
        { title: "Make a ten-second test.", body: "Listen to it with headphones before you record something long." },
      ],
    },
    {
      heading: "Reduce background noise: on or off?",
      paragraphs: [
        "This setting asks your browser to remove steady noise, cancel echo and even out the volume, as a video call does. It helps with speech, especially on a laptop.",
        "Turn it off for singing, instruments or the sounds of a place. The cleaning is made for voices, so it can cut off long notes or make music rise and fall. How strong it is depends on your browser and device.",
      ],
    },
    {
      heading: "Choosing a microphone",
      paragraphs: [
        "If your device has more than one microphone, a list appears after you've allowed the page to record once. Browsers hide the names until then. A headset or USB microphone nearly always sounds better than the one inside a laptop.",
        "If nothing is heard in the first few seconds, the page tells you. The usual reasons are a mute switch on the headset, or the wrong microphone being chosen.",
      ],
    },
    {
      heading: "Trimming before you save",
      paragraphs: [
        "After you press Stop, the recording opens in the same editor as [Audio Trimmer](/audio-trimmer/). Drag the handles to remove the silence at each end. To remove a mistake from the middle, put the handles around it and choose **Cut it out**.",
        "You can save the recording more than once, for example a short clip and then the whole thing. If you'd like the file exactly as your browser recorded it, press **Download the original recording** at the bottom.",
      ],
    },
    {
      heading: "Which format to save",
      list: [
        { title: "MP3 at 128 kbps:", body: "about 1 MB a minute. Fine for speech, and easy to send." },
        { title: "MP3 at 192 kbps or more:", body: "better for music." },
        { title: "WAV:", body: "larger, but nothing more is lost if you'll edit it in another program." },
      ],
      after: ["Many transcription services accept MP3 files. On WhatsApp, the file arrives as audio with its name, not as a voice note."],
    },
    {
      heading: "Long recordings",
      paragraphs: [
        "The page sets no time limit. The recording is held by the open tab until you download it, so these habits keep it safe:",
      ],
      list: [
        { body: "Plug in your phone or laptop, and close other heavy apps." },
        { body: "Keep the page open and on screen. The page asks your device to stay awake, but locking a phone or taking a call can stop the microphone." },
        { body: "For something you can't repeat, use a second device as a backup." },
        { body: "Download the file as soon as you finish." },
      ],
      after: ["If the microphone is unplugged, the recording ends and what you have so far is kept. If you try to close the page or start again before downloading, it asks you first. It can't bring a recording back if the browser crashes."],
    },
    {
      heading: "If the microphone is blocked",
      paragraphs: [
        "Press the icon beside the web address, allow the microphone, and try again. On a Mac, also check Privacy & Security in System Settings. On Windows, look for the microphone page in the privacy settings. If another app is using the microphone, close it. [Webcam and Mic Test](/webcam-mic-test/) helps you find the cause.",
      ],
    },
    {
      heading: "Privacy and permission",
      paragraphs: [
        "Your voice is recorded, edited and saved by your own browser, and is never uploaded. The page downloads a small MP3 encoder when you first record. Tell people before you record them. In many places you need their agreement.",
      ],
    },
  ],
};
