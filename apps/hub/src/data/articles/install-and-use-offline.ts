import type { Article } from "./types";

export const article: Article = {
  slug: "install-and-use-offline",
  title: "How to install devsam tools and use them offline",
  metaTitle: "How to Install devsam tools and Use Them Offline",
  description:
    "Install devsam tools as an app on Android, iPhone, Windows or Mac, and use every tool without internet. Includes what needs a connection the first time.",
  published: "2026-12-21",
  updated: "2026-12-22",
  intro:
    "You can install devsam tools like an app on your phone or computer. It gets its own icon and window, and it saves every tool on your device, so you can merge a PDF, convert a photo or make a receipt without internet. There's no app store and no account. This guide shows how to install it on each device, what still needs a connection, and how to remove it.",
  sections: [
    {
      heading: "What installing changes",
      paragraphs: [
        "The tools are the same ones you use in the browser. They already work on your device, without uploading your files. Installing adds two things: an icon that opens the site in its own window, and a saved copy of every tool.",
        "The saved copy is about 16 MB to download and takes up about 53 MB on your device. In an ordinary browser tab, only the pages you open are saved, so a tool you've never opened won't load without a connection.",
      ],
    },
    {
      heading: "Install on Android",
      steps: [
        "Open devsamtools.com in Chrome.",
        "Tap **Install app** on the home page, or open the tools menu at the top right and tap it there.",
        "Follow the instructions on the screen.",
      ],
      after: [
        "If you don't see the button, tap the three dots to the right of the address bar, then **Install and create shortcut**, then **Install**. These are the steps in [Chrome's help page](https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DAndroid), and the wording can differ in older versions.",
      ],
    },
    {
      heading: "Install on iPhone or iPad",
      paragraphs: ["Apple doesn't let websites open an install window, so you add the app from Safari's share menu:"],
      steps: [
        "Open devsamtools.com in Safari.",
        "Tap the **Share** button, a square with an arrow pointing up. In some layouts it's inside the menu button beside the address bar.",
        "Scroll down and tap **Add to Home Screen**. If it isn't listed, tap **Edit Actions** at the bottom and add it.",
        "Turn on **Open as Web App** if you see it, then tap **Add**.",
      ],
      after: [
        "The Open as Web App switch matters. With it off, the icon only opens the site in your browser, and the tools aren't all saved for offline use.",
      ],
    },
    {
      heading: "Install on Windows or Mac",
      list: [
        { title: "Chrome", body: "Click **Install app** on the home page. You can also click the three dots at the top right, then **Cast, save, and share**, then **Install page as app**." },
        { title: "Edge", body: "Click **Install app** on the home page. You can also click the three dots at the top right, then **More tools**, **Apps** and **Install this site as an app**." },
        { title: "Safari on a Mac", body: "Open the **File** menu and choose **Add to Dock**. This needs macOS Sonoma 14 or later." },
      ],
    },
    {
      heading: "Get it ready for offline use",
      paragraphs: ["The tools are saved when you open the app, not while it's installing. Do this once before you rely on it:"],
      steps: [
        "Open the installed app while you're connected to the internet.",
        "Open the tools menu at the top right. It shows how many tools have been saved so far.",
        "Wait until it says **Every tool is saved for offline use**.",
        "To check, turn on airplane mode and open a tool you haven't used before.",
      ],
      after: ["If you close the app too early, nothing breaks. It carries on the next time you open it with a connection."],
    },
    {
      heading: "What needs internet the first time",
      paragraphs: ["A few large parts aren't saved during installation, because many people never use them. Use each one once while you're online, and it's kept for later:"],
      list: [
        { title: "Background Remover", body: "The AI that finds the subject is a download of about 115 to 175 MB, depending on your device. Remove one background on Wi-Fi first, and the [Background Remover](/background-remover/) then works offline. [Sticker Maker](/sticker-maker/) uses the same AI, so one download covers both." },
        { title: "AVIF images", body: "Opening or saving AVIF files needs an extra part. JPG, PNG and WebP work straight away." },
        { title: "MP3 files", body: "[Video to MP3](/video-to-mp3/), [Audio Trimmer](/audio-trimmer/) and [Voice Recorder](/voice-recorder/) each download a small MP3 encoder the first time you use it. The other video and sound tools work straight away." },
        { title: "Online voices", body: "[Text to Speech](/text-to-speech/) works offline with the voices on your device. Voices marked as online need a connection every time." },
        { title: "Content credentials", body: "The [Photo Inspector](/photo-inspector/) downloads its content credentials reader when it's first needed." },
      ],
      after: [
        "Some things always need a connection because they come from another website, such as opening a web address in the [Markdown Reader](/markdown-reader/). Email logos and links also need internet to load.",
      ],
    },
    {
      heading: "How updates work",
      paragraphs: [
        "There's nothing to update by hand. While you're online, the app checks for new versions when you open it, and about once an hour while it stays open. If the page you're on has changed, a note says that a new version is ready.",
        "Finish what you're doing before you tap **Reload**. Reloading can clear a file you've opened or work you haven't downloaded.",
      ],
    },
    {
      heading: "Where your files and saved details go",
      paragraphs: [
        "Your files are still processed on your device and aren't uploaded. The saved copies are the site's own pages and tools, never your files.",
        "Some tools remember details you type, such as a CV or a receipt. On an iPhone or iPad, and with Safari on a Mac, the app keeps its own storage, so a draft you started in the browser may not appear in the app. Download your work before you switch.",
      ],
    },
    {
      heading: "Common problems and fixes",
      list: [
        { title: "There's no Install app button", body: "It only shows when your browser allows installing, and it's hidden once the app is installed. Private windows and browsers built into other apps often don't allow it. Open the site in Chrome, Edge or Safari." },
        { title: "A page says \"You're offline\"", body: "That page hasn't been saved yet. Connect, open the installed app and wait for the tools menu to say every tool is saved." },
        { title: "Saving stops partway", body: "The connection may have dropped, or the device may be short of space. Free up some space, then open the app again while online." },
        { title: "A tool says it needs the internet", body: "It uses one of the parts listed above. Connect, use it once, and it's kept for next time." },
      ],
    },
    {
      heading: "How to uninstall it",
      list: [
        { title: "Android", body: "Open **Settings**, then **Apps**, then **See all apps**. Tap devsam tools, then **Uninstall**." },
        { title: "iPhone or iPad", body: "Touch and hold the icon, then remove it as you would any other app." },
        { title: "Chrome on a computer", body: "Open the app, click the three dots at the top right and choose the uninstall option." },
        { title: "Edge", body: "Go to edge://apps, select **Details** on the app's card, then **Uninstall**." },
        { title: "Safari on a Mac", body: "In Finder, open the **Applications** folder inside your home folder and move the app to the Trash." },
      ],
      after: [
        "In Chrome and Edge, uninstalling doesn't always remove the saved copies, because the app shares its storage with the browser. If you're asked whether to delete the app's data as well, say yes, or clear the data for devsamtools.com in your browser settings. That also deletes saved drafts, so download anything you want to keep first.",
      ],
    },
  ],
  tools: ["background-remover", "pdf-toolkit", "image-converter", "photo-inspector"],
  sources: [
    { label: "Google Chrome Help: Use web apps", url: "https://support.google.com/chrome/answer/9658361" },
    { label: "Apple Support: Turn a website into an app in Safari on iPhone", url: "https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios" },
    { label: "Apple Support: Use Safari web apps on Mac", url: "https://support.apple.com/en-us/104996" },
    { label: "Microsoft Support: Install, manage, or uninstall apps in Microsoft Edge", url: "https://support.microsoft.com/en-us/edge/install-manage-or-uninstall-apps-in-microsoft-edge" },
  ],
};
