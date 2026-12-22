import type { Guide } from "./types";

// Checked against apps/camtest/src/components/DeviceTest.tsx and packages/ui/src/lib/capture.ts.
export const guide: Guide = {
  intro:
    "Two minutes before an interview is a bad time to find out that your microphone is muted. This page checks your camera, microphone and speakers one at a time, without joining a call or signing in. This guide explains what each test shows, and what to do when one of them fails.",
  sections: [
    {
      heading: "Checking everything before a call",
      steps: [
        "Press **Test camera** and allow it. You should see yourself.",
        "Press **Test microphone** and allow it. Talk, and check that the bar moves.",
        "Press **Record 5 seconds and listen**, say a sentence, and hear how you sound to other people.",
        "Under **Speakers**, press **Left**, **Right** and **Both**.",
        "Turn the camera and microphone off, or close the page, so that your call app can use them.",
      ],
      after: ["Use the same browser and the same headset that you'll use for the call. A test with other equipment doesn't tell you much."],
    },
    {
      heading: "What the camera test tells you",
      paragraphs: [
        "Below the picture you'll see its size and how many frames it shows each second. 1280 × 720 at around 30 frames is good for any call. Calls usually send a smaller picture than your camera can make, so a high number here isn't a promise of what others see.",
        "In a dim room, many cameras show fewer frames so that each one gets more light. If the number is low or the picture is grainy, turn on a lamp in front of you. A window behind you turns your face into a shadow, so face it instead.",
        "The picture is shown like a mirror, because that's how you're used to seeing yourself. Untick **Show it like a mirror** to see it the way other people do, for example to check that writing can be read.",
      ],
    },
    {
      heading: "What the microphone test tells you",
      paragraphs: [
        "The bar shows how loud the sound is right now. When it hears something clearly, the page says that your microphone works. A tap or a fan can move the bar too, so record the five-second clip to be sure it's your voice.",
      ],
      list: [
        { title: "Too quiet:", body: "move closer, or raise the input volume in your computer's sound settings." },
        { title: "Echo:", body: "you're probably in an empty room, or the microphone hears your speakers. Use headphones." },
        { title: "Muffled:", body: "the microphone may be covered by a case, a hand or a scarf." },
        { title: "Crackling:", body: "check the cable. With Bluetooth, move closer or charge the headset." },
      ],
    },
    {
      heading: "When a device won't start",
      list: [
        { title: "Not allowed:", body: "you or your browser said no. Press the icon beside the web address, allow the device, and try again. Your computer has its own privacy settings too, and they can block every website at once." },
        { title: "Not found:", body: "the device isn't connected or is switched off. Plug it in again, or try another port. Some laptops have a key or a switch that turns the camera off completely." },
        { title: "It's there, but it won't start:", body: "another app is probably using it. Close other video call apps, including any still running in the background. If that doesn't help, restart the computer." },
        { title: "The picture is black:", body: "look for a sliding cover over the lens. The page tells you when the camera is on but shows only black." },
      ],
    },
    {
      heading: "Choosing between several devices",
      paragraphs: [
        "If you have more than one camera or microphone, a list appears after you've allowed the first one. Browsers hide the names until then. Pick each one to see which is which.",
        "The choice here only affects this page. Call apps remember their own, so note the name of the device that works, and choose the same one in the app's audio and video settings.",
      ],
    },
    {
      heading: "It works here but not in the call",
      paragraphs: ["That's useful to know, because it means the device itself is fine. Check these in the call app:"],
      list: [
        { body: "The right camera, microphone and speaker are chosen in its settings." },
        { body: "The app is allowed to use them. A desktop app and a website have separate permissions." },
        { body: "You aren't muted in the call, and the host hasn't muted you." },
        { body: "This page isn't still using the camera. On some computers, only one app can use it at a time." },
      ],
      after: ["Picture and sound that break up during a call usually come from the internet connection, which this page doesn't test."],
    },
    {
      heading: "On a phone",
      paragraphs: [
        "The test works in phone browsers too. If the phone has more than one camera, you can switch between the front and the back. Turn off the mirror for the back camera. Call apps ask for permission separately from the browser, so a pass here doesn't mean the app is allowed.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The picture and sound go from your devices to your own screen and speakers. They aren't sent anywhere, and nobody else can see or hear you. The five-second clip stays in the open page. It's replaced when you record another, and it's gone when you leave. The camera light should go out when you turn the camera off here. If it doesn't, another app is using the camera.",
      ],
    },
  ],
};
