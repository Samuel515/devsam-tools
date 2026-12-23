import type { Guide } from "./types";

// Checked against apps/countdown/src/lib/countdown.ts and components/CountdownApp.tsx.
export const guide: Guide = {
  intro: "Waiting is more fun when you can see it getting shorter. This page makes a countdown to any date, and puts it in a link you can send to others. This guide covers the settings, explains what happens in other time zones, and shows what the link does and doesn't give away.",
  sections: [
    {
      heading: "Making a countdown",
      steps: [
        "Type the name of the event. It can have up to 80 characters.",
        "Choose the date and the time. For something that lasts all day, leave the time at 00:00.",
        "Under **Whose time is that?**, choose the time zone. The next section explains it.",
        "Pick a colour, and write a message for the moment it reaches zero.",
        "Press **Copy link** and send it."
      ],
      after: [
        "The page starts with New Year as an example. Your last countdown is kept in this browser, so you can come back and change it."
      ]
    },
    {
      heading: "Whose time is it?",
      paragraphs: [
        "If everybody is in the same country, both choices give the same result. With guests abroad, the difference matters."
      ],
      list: [
        { title: "Each person's own time", body: "means the clock on the wall, wherever someone is. New Year is the best example. People in Lagos celebrate six hours before people in New York do, so their countdown ends six hours earlier." },
        { title: "A time zone", body: "means one exact moment. Choose this for a wedding, a match, a product launch or an online exam. Everyone's countdown reaches zero together. Someone whose clock is different sees both the local time of the event and their own." }
      ],
      after: [
        "Summer time is included. If clocks change between now and the event, the countdown already knows."
      ]
    },
    {
      heading: "What's in the link",
      paragraphs: [
        "The link holds the name, the date, the time zone, the message and the colour. They come after a `#` sign. Browsers keep that part to themselves and don't send it to the website, so we never see your event. There's no account, and nothing to delete later.",
        "It also means that a link can't be changed. If the date moves, make a new one and tell people to use it. Anyone with the link can read what's in it, so don't include a private address or a phone number.",
        "Some apps cut long links when they show them. If a link arrives broken, the page says so. Ask people to press the link and not to type it."
      ]
    },
    {
      heading: "The preview in a chat",
      paragraphs: [
        "WhatsApp and other apps show a small preview of a link. It will say Event Countdown, because the app can't see your details either. Write a line with the link, such as \"41 days until our wedding\", so people know what they're opening."
      ]
    },
    {
      heading: "What guests see",
      paragraphs: [
        "They see only the countdown: the name, the days, hours, minutes and seconds, and the date. The rest of this page is hidden. They can save the date to their calendar, or show the countdown in full screen on devices that allow it. That's useful for a TV or a projector at a party. Some phones, such as iPhones, may not have the button.",
        "When the time comes, the numbers make way for your message. After a day, it also says how many days ago it was."
      ]
    },
    {
      heading: "Saving to a calendar",
      paragraphs: [
        "**Save to calendar** downloads a small file that Google Calendar, Outlook and Apple Calendar can open. The entry is one hour long, because the page doesn't know how long your event is. Change the length in your calendar, and add a reminder there if you want one. This page can't send reminders."
      ]
    },
    {
      heading: "Ideas",
      list: [
        { title: "Exams:", body: "count down to the first paper, and keep the link on your home screen." },
        { title: "Weddings and birthdays:", body: "put the link in the invitation." },
        { title: "Shops and creators:", body: "share the moment a sale or a new release begins." },
        { title: "Schools and offices:", body: "show it in full screen on the day of an event." },
        { title: "The past:", body: "enter a date that's gone to see how many days ago it was." }
      ]
    },
    {
      heading: "How exact is it?",
      paragraphs: [
        "The countdown uses the clock of the device it's shown on. Phones set their clocks from the network and are rarely more than a second out. A computer with the wrong time will show the wrong countdown.",
        "A day here is 24 hours. If clocks change before the event, the hours can look one off for a while, although the end is still right. To plan a call across countries, use the [Time Zone Planner](/time-zone-planner/). To count years and months from a date, use the [Age Calculator](/age-calculator/)."
      ]
    }
  ]
};
