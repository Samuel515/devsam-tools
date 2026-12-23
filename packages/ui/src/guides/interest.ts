import type { Guide } from "./types";

// Checked against apps/interest/src/lib/growth.ts and components/InterestCalculator.tsx. The amounts come from that code.
export const guide: Guide = {
  intro: "Compound interest means that your interest earns interest too. This guide shows how to use the calculator for a savings plan or a goal, what each setting does, and why a big number in 20 years may buy less than you think.",
  sections: [
    {
      heading: "Seeing how savings grow",
      steps: [
        "Choose **See how it grows**.",
        "Enter what you've **Already saved**. Use 0 if you're starting from nothing.",
        "Enter a **Regular deposit**, and choose if you make it every month or every year.",
        "Enter the interest rate for a year and the number of years.",
        "Read the final amount, and compare what you paid in with what the interest added."
      ],
      after: [
        "Under the results, the chart shows each year as a column with two parts: your own money and the interest. Point at a column, or use the arrow keys, to read its numbers. The table below lists every year, and **Download CSV** saves it for Excel or Google Sheets."
      ]
    },
    {
      heading: "Working back from a goal",
      paragraphs: [
        "Choose **Reach an amount** when you know what you need and want to know what to save. Enter the goal, the years and the rate, and the page gives the deposit. For example, to have 5,000,000 in five years at 10% a year, starting from nothing, you'd save about 64,569 at the end of every month.",
        "The deposit is rounded up to the nearest kobo or cent, so you end on the goal or slightly above it. If what you've already saved gets there alone, the answer is 0."
      ]
    },
    {
      heading: "Why time matters most",
      paragraphs: [
        "Put away 20,000 a month at 10% a year. After 10 years you've paid in 2.4 million and have about 4.1 million. After 20 years you've paid in 4.8 million, but you have about 15.2 million. You paid in twice as much and ended with almost four times as much, because the early deposits had longer to grow.",
        "The same happens with debt. A loan or card that adds interest to unpaid interest grows in exactly this way. For a loan with fixed payments, use the [Loan Calculator](/loan-calculator/)."
      ]
    },
    {
      heading: "What the settings do",
      list: [
        {
          title: "Interest is added",
          body: "says how often the bank puts interest into the account. More often is slightly better. At 12% a year, adding it once gives exactly 12% after a year, adding it monthly gives 12.68%, and daily gives 12.75%. The page shows this as **Interest rate over a full year**, and it's the fairest number for comparing two accounts."
        },
        {
          title: "Paid in at",
          body: "the start of the month gives each deposit one more month to grow. In the 10-year example above, that adds about 34,000."
        },
        {
          title: "Deposit every",
          body: "month or year. Months and interest dates don't have to match. If interest is added once a year, a deposit made halfway through earns its share for the months it was there."
        },
        {
          title: "Inflation",
          body: "is optional. It shows what the final amount would buy at today's prices."
        }
      ]
    },
    {
      heading: "Don't forget rising prices",
      paragraphs: [
        "Money loses value when prices go up. If prices rise by 15% a year, 1,000,000 in ten years will buy what about 247,000 buys today. So if your savings earn 10% while prices rise by 15%, the balance goes up but you can buy less with it.",
        "Enter an inflation rate to see the final amount **In today's money**. Nobody knows future inflation, so try a low and a high number. Your national statistics office or central bank publishes the current one."
      ]
    },
    {
      heading: "What the calculator can't know",
      list: [
        { title: "Rates change.", body: "The page uses one rate for all the years. Savings accounts can change theirs at any time." },
        { title: "Investments go up and down.", body: "Shares and funds don't grow by the same amount every year, and they can lose money. A steady line is only an average." },
        { title: "Tax and fees", body: "aren't included. A yearly fee of 1% is roughly the same as a rate that's 1% lower, so take it off before you enter the rate." },
        { title: "Life happens.", body: "Try the plan again with a smaller deposit, to see where you'd be if you missed some months." }
      ],
      after: [
        "Be careful with anyone who promises a high, certain return. Put their rate in here for a few years. If the result looks too good to be true, it probably is. This page does the sums and isn't financial advice."
      ]
    },
    {
      heading: "The formula",
      paragraphs: [
        "For one amount without deposits, the balance is `P × (1 + r/n)^(n × t)`. P is the starting amount, r is the yearly rate as a fraction (10% is 0.1), n is how many times a year interest is added, and t is the number of years. The calculator does this month by month and adds your deposits as it goes. It rounds only what you see, so results can differ from a bank's by a few units."
      ]
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Everything is worked out in your browser. Your numbers are saved on this device so that they're there when you come back, and they're never sent anywhere."
      ]
    }
  ]
};
