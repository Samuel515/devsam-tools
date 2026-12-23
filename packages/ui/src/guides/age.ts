import type { Guide } from "./types";

// Checked against apps/age/src/lib/age.ts and components/AgeCalculator.tsx.
export const guide: Guide = {
  intro: "Counting an age in years is easy. Counting it in years, months and days is harder, because months have different lengths and some birthdays fall on 29 February. This guide explains how the calculator counts, and how to use it for forms, school and age limits.",
  sections: [
    {
      heading: "Finding an exact age",
      steps: [
        "Enter the **Date of birth**. You can type it or pick it from the calendar.",
        "Leave the second date as it is for the age today, or choose another day.",
        "Read the age in years, months and days. The total in months, weeks and days is below it.",
        "Press **Copy** to paste the age into a form or message."
      ],
      after: [
        "The order of day and month in the date box follows your device's language settings. On a device set to American English, the month comes first. If a result looks wrong, check that first."
      ]
    },
    {
      heading: "Age on another date",
      paragraphs: [
        "Forms often ask for an age on a certain day and not today. A school may want children who are five by 1 September. A job or a competition may ask for people under 30 on the closing date. Put that day in **Age on this date** and read the answer.",
        "It works for days in the past as well. You can find out how old someone was on their wedding day, or when a photo was taken. **Today** brings the current date back."
      ]
    },
    {
      heading: "How years, months and days are counted",
      paragraphs: [
        "The calculator first counts the full months since the birth. A month is full when the same day number comes round again: from 17 May to 17 June is one month. Twelve of them make a year. The days that are left over since the last full month are the days in the answer.",
        "Some months are too short to have the same day. For someone born on 31 January, the first month is full on the last day of February. That's why 31 January to 1 March is one month and one day.",
        "Other calculators may differ by a day or so for births at the end of a month, because there's no single rule for this. The number of years is the same everywhere, apart from people born on 29 February. The total in days is exact, because a day is always a day."
      ]
    },
    {
      heading: "Born on 29 February",
      paragraphs: [
        "This date comes only in leap years, so in other years the birthday has to fall on another day. Some countries use 28 February and others use 1 March. When you enter a birth on 29 February, a choice appears for this. Pick the day that counts where you live, because it decides on which day someone turns 18.",
        "A year is a leap year when it can be divided by 4. Years that end in 00 are the exception, and count only if they can be divided by 400. So 2000 was a leap year and 2100 won't be."
      ]
    },
    {
      heading: "What else the page shows",
      list: [
        { title: "The day of the week", body: "on which the person was born." },
        { title: "The next birthday,", body: "with the day of the week, the age it brings and the number of days to wait. This is handy for planning a party." },
        { title: "Round numbers of days,", body: "such as the day someone is 10,000 days old. That happens a little after they turn 27, and few people notice it." }
      ],
      after: [
        "These are all counted from the date in **Age on this date**, so if you change it, they change too."
      ]
    },
    {
      heading: "Other uses",
      list: [
        { title: "The time between two dates.", body: "Put the earlier one in the first box. It works for a job, a tenancy or a marriage as well as a person." },
        { title: "A baby's age.", body: "Clinics and vaccination cards often use weeks or months. Both totals are listed." },
        { title: "The age gap between two people.", body: "Enter the older person's birthday in the first box and the younger person's in the second." },
        { title: "Pets and things.", body: "It's a quick way to see how old a car, a phone or a warranty is." }
      ]
    },
    {
      heading: "Good to know",
      paragraphs: [
        "The day of birth itself is day 0, so a baby born yesterday is one day old. In some countries people count a newborn as one year old, or everyone gets older at New Year. This page uses the usual international way, where an age goes up on the birthday.",
        "Hours aren't counted, so the time of birth and time zones don't matter. For very old dates, the page uses today's calendar all the way back. Before 1582 people used another one, and many countries changed over much later, so the day of the week for those dates can differ from old records."
      ]
    },
    {
      heading: "Privacy",
      paragraphs: [
        "A date of birth is personal, so nothing on this page is sent or saved. The dates are gone when you close it. If you need the age for an application, the [CV Builder](/cv-builder/) also works without uploading anything."
      ]
    }
  ]
};
