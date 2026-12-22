import type { Guide } from "./types";

// Checked against apps/cron/src/lib and components/CronBuilder.tsx.
export const guide: Guide = {
  intro: "Cron runs a command at set times on a server, and a line of five parts tells it when. This guide shows how to build that line, how to read one that somebody else wrote, and the mistakes that make jobs run at the wrong time or not at all.",
  sections: [
    {
      heading: "Building a schedule",
      steps: [
        "Choose an answer under **How often?**, such as **On certain days of the week**.",
        "Set the time and the days. Times use the 24-hour clock, so 6 in the evening is 18:00.",
        "Read the sentence under the line, and check the list of next runs.",
        "Press **Copy**, or copy the whole block for Linux or GitHub Actions further down."
      ],
      after: [
        "You can also type straight into the line. If it matches one of the simple choices, they change to fit. Otherwise the page shows **Something else** and still explains it."
      ]
    },
    {
      heading: "Reading a line",
      paragraphs: [
        "The parts are always in the same order: minute, hour, day of the month, month, day of the week. Take `30 8 * * 1-5`. The minute is 30, the hour is 8, the two stars mean any day and any month, and 1-5 means Monday to Friday. So it runs at 08:30 on working days."
      ],
      list: [
        {
          title: "Days of the week",
          body: "go from 0 for Sunday to 6 for Saturday. 7 is Sunday as well. Names such as MON work in most systems."
        },
        {
          title: "Shortcuts",
          body: "such as `@daily` and `@hourly` can be pasted too. The page shows them as five parts, because not every system knows the short form."
        },
        {
          title: "Six or seven parts",
          body: "mean the line isn't for standard cron. Quartz, Spring and some cloud services add seconds or years, and use extra signs such as `?`, `L` and `#`."
        }
      ]
    },
    {
      heading: "Time zones and clock changes",
      paragraphs: [
        "A cron line doesn't say which time zone it means. The server decides, and many servers are set to UTC. If yours is, a job for 9 in the morning in Lagos has to be written as 8. Choose the server's zone above the list of next runs to see the real times. On Linux, the command `date` shows the zone the server uses.",
        "In countries that change their clocks, one hour is skipped in spring and one is repeated in autumn. This page leaves out a time that doesn't exist and counts a repeated one once. Systems differ here: some run a skipped job as soon as the hour is over, and some run a repeated one twice. For anything important, avoid the hours between 1 and 3 at night, or run the server in UTC."
      ]
    },
    {
      heading: "Mistakes that catch people out",
      list: [
        {
          title: "A star for the minute",
          body: "`* 9 * * *` runs 60 times, once for every minute from 9:00 to 9:59. To run once, put a 0 there."
        },
        {
          title: "Two day settings",
          body: "If you set both the day of the month and the day of the week, the job runs when either one fits. There's no simple line for Friday the 13th. Run it every Friday and let your script check the date."
        },
        {
          title: "Steps that don't fit",
          body: "`*/7` counts from 0 and starts again each hour, so the last gap is shorter. The same goes for hours that don't divide 24, and for days."
        },
        {
          title: "The 31st",
          body: "is skipped in shorter months. Cron has no sign for the last day of the month. Run the job on the 1st instead, or let your script check if tomorrow is the 1st."
        },
        {
          title: "A percent sign in the command",
          body: "means a new line in a crontab. Write it as `\\%`, or put the command in a script file."
        }
      ]
    },
    {
      heading: "If a job doesn't run",
      paragraphs: [
        "Cron starts with almost no settings, so a command that works when you type it can fail there. Write the full path to every program and file, such as `/usr/bin/node` and not only `node`.",
        "Send the output to a file so that you can see what went wrong. Add `>> /tmp/job.log 2>&1` to the end of the line, wait for the next run and read the file. To test quickly, set the job to run every minute, and don't forget to change it back."
      ]
    },
    {
      heading: "GitHub Actions",
      paragraphs: [
        "Paste the block into a file in `.github/workflows`. The time zone line is optional, and without it GitHub uses UTC. Schedules there run every 5 minutes at most, and only from the default branch. In a public repository, GitHub turns them off after 60 days without any activity. They can start late when GitHub is busy, which happens mostly on the hour, so a minute such as 17 is more reliable than 0."
      ]
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Everything is worked out in your browser, and nothing you type is sent or saved. To check a pattern in your script, use the [Regex Tester](/regex-tester/). To compare two versions of a crontab, use the [Diff Checker](/diff-checker/)."
      ]
    }
  ]
};
