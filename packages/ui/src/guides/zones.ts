import type { Guide } from "./types";

// Checked against apps/zones/src/lib/plan.ts, lib/places.ts and components/ZonePlanner.tsx.
export const guide: Guide = {
  intro: "Working out the time in one other city is simple. With three or four, and clocks that change in some of them, mistakes are easy to make. This page puts the hours next to each other and suggests when to meet. This guide explains the colours, the suggestions, and the traps to look out for.",
  sections: [
    {
      heading: "Planning a meeting",
      steps: [
        "The page starts with your own time zone, London and New York. Remove the ones you don't need.",
        "Type a city or a country under **Add a city or country**, and press the right one. You can have up to 12 places.",
        "Choose the day and the length of the meeting.",
        "Press one of the **Best times**, or press any hour in the chart.",
        "Use **Copy the times** to paste the time for every city into a chat or an email."
      ],
      after: [
        "The first place in the list decides which day is shown. Use the arrows to move another one to the top."
      ]
    },
    {
      heading: "Reading the chart",
      paragraphs: [
        "Every row is a place, and every column is the same moment. If you look straight down from 14:00 in Lagos, you see the time in all the other cities. A day name marks where a new day begins."
      ],
      list: [
        { title: "Green", body: "is inside working hours. These are 9:00 to 17:00 until you change them. The same hours are used for every place." },
        { title: "Yellow", body: "is early or late, from 7:00 and up to 22:00. Most people are awake, but not at work." },
        { title: "Grey", body: "is night." }
      ],
      after: [
        "Some countries are half an hour off, such as India, or 45 minutes, such as Nepal. Their rows show the minutes as well. On a phone, slide the chart sideways to see the rest of the day."
      ]
    },
    {
      heading: "How the best times are chosen",
      paragraphs: [
        "The page tries every half hour of the day. First it looks for a time when nobody has to meet at night. Among those, it takes the ones where most people are in working hours. If several are equal, it prefers the one closest to the middle of everyone's working day. You get up to three, at least an hour apart.",
        "The whole meeting counts, not only the start. A two-hour meeting at 16:00 runs past 17:00, so it isn't green.",
        "Sometimes there's no good answer. Los Angeles, Lagos and Tokyo share no time when all three are awake. The page then says that someone has to meet at night, and shows the least bad choices."
      ]
    },
    {
      heading: "When clocks change",
      paragraphs: [
        "Many countries move their clocks twice a year, but not on the same date. The United States changes a few weeks before Europe in spring, and a week after it in autumn. Nigeria, India and Japan don't change at all. So the gap between Lagos and New York is six hours in winter and five in summer.",
        "Everything here is worked out for the day you choose. If clocks in one of your places move within the two weeks after the meeting, a yellow note tells you. That matters for weekly calls: when a meeting stays at 15:00 in one city, it moves by an hour in the others."
      ]
    },
    {
      heading: "Sharing the time",
      list: [
        { title: "Copy the times", body: "gives one line for each place, with the day, the start and the end. Nobody has to work it out, which avoids most mistakes." },
        { title: "Calendar file", body: "saves the meeting for Google Calendar, Outlook or Apple Calendar. It holds one exact moment, so you can send the same file to everyone." }
      ],
      after: [
        "Avoid writing only \"3 pm\" or \"3 pm EST\". People often write EST in summer when they mean EDT, which is an hour different, and IST can be India, Ireland or Israel. A city name is always clear."
      ]
    },
    {
      heading: "Finding a place",
      paragraphs: [
        "You can search by city, country or a few common short names, such as WAT, CET or PST. Accents don't matter. If your town isn't there, choose a larger city with the same clock. Large countries can have several zones, so for the United States, Canada, Brazil or Australia, look for the city and not only the country. UTC is there too, for flights and computer systems."
      ]
    },
    {
      heading: "Good to know",
      paragraphs: [
        "The page doesn't know about weekends and holidays. In much of the Middle East, Friday is a day off and Sunday may be a working day. The day is written next to every time, so have a look before you send it.",
        "The rules for each zone come from your browser. Governments sometimes change them with little warning, so keep your browser up to date, and check again if a country has just announced a change.",
        "Your places and settings are saved in this browser and not sent anywhere. If you need to repeat something on a server at a set time, the [Cron Expression Builder](/cron-expression-builder/) helps with that. To count down to the meeting, use the [Event Countdown](/event-countdown/)."
      ]
    }
  ]
};
