import type { Guide } from "./types";

// Checked against apps/loan/src/lib/loan.ts and components/LoanCalculator.tsx. The amounts come from that code.
export const guide: Guide = {
  intro: "Two loans with the same interest rate can cost very different amounts. This guide shows how to read the results, why a flat rate costs more than it looks, and what to check before you sign.",
  sections: [
    {
      heading: "Working out a loan",
      steps: [
        "Enter the **Amount borrowed** and choose your currency.",
        "Enter the interest rate, and say whether it's **per year** or **per month**. Lenders quote both, and mixing them up changes the answer completely.",
        "Enter how long the loan lasts, in months or years.",
        "Choose **Reducing balance** or **Flat rate**. The next part explains the difference.",
        "Read the monthly payment, then look at the total interest. That's the real price of the loan."
      ],
      after: [
        "If you add the date of the first payment, the schedule shows a month beside every payment, and you'll see when the last one is due."
      ]
    },
    {
      heading: "Reducing balance and flat rate",
      paragraphs: [
        "With a **reducing balance**, you pay interest only on what you still owe. Each payment is the same size, but the interest part gets smaller every month as the loan goes down. Most bank loans and mortgages work like this.",
        "With a **flat rate**, interest is charged on the full amount every month until the end, even when you've already paid most of it back. It's common with quick loans, car dealers and some small lenders.",
        "Take 1,000,000 for 12 months at 2% a month. With a reducing balance you pay 94,559.60 a month and about 134,715 in interest. With a flat rate you pay 103,333.33 a month and 240,000 in interest. The rate has the same name but costs almost twice as much."
      ],
      after: [
        "When you choose **Flat rate**, the page also shows the reducing-balance rate that costs the same. In this example it's about 3.48% a month instead of 2%. Use that number to compare a flat-rate offer with a normal bank loan."
      ]
    },
    {
      heading: "A longer loan costs more",
      paragraphs: [
        "Spreading a loan over more months makes each payment smaller, but you pay interest for longer. Borrow 5,000,000 at 24% a year for three years and you pay about 196,164 a month and 2.06 million in interest. Over five years, the payment drops to about 143,840, but the interest grows to 3.63 million.",
        "Try a few lengths and watch both numbers. A good choice is often the shortest loan whose payment you could still manage in a bad month."
      ]
    },
    {
      heading: "Paying extra",
      paragraphs: [
        "With a reducing balance, anything you pay on top goes straight off the loan, so every later month costs less interest. Put an amount in **Extra each month** to see what you'd save and how much sooner you'd finish. On the five-year loan above, an extra 20,000 a month ends it a year early and saves about 832,000.",
        "Check two things with the lender first. Ask if there's a fee for paying early, and make sure that extra money goes towards the loan itself and not towards your next payment. With a flat rate, paying early often saves nothing, so the box isn't shown there."
      ]
    },
    {
      heading: "Reading the schedule",
      list: [
        { title: "Off the loan", body: "is the part of a payment that lowers what you owe." },
        { title: "Interest", body: "is the part the lender keeps." },
        { title: "Still owed", body: "is what's left after that payment. It's also roughly what you'd need to clear the loan on that day." }
      ],
      after: [
        "Early payments on a long loan are mostly interest. The chart shows this for each year. Point at a column, or move with the arrow keys, to see its numbers. **Download CSV** saves every payment to a file that opens in Excel or Google Sheets.",
        "The last payment can differ from the others by a small amount. Payments are rounded to the nearest kobo or cent, and the last one makes up the difference, so the total is exact."
      ]
    },
    {
      heading: "What the calculator leaves out",
      paragraphs: [
        "Many loans have costs that aren't interest: a processing or management fee, insurance, legal costs, or a charge for paying late. Some lenders take the fee out before they send the money, so you receive less than you borrowed but pay interest on all of it. Ask for every cost in writing and add them to the total here.",
        "Your lender's numbers can also differ a little. Some count the exact days in each month, and some round every payment up. A difference of a few units is normal. If it's much bigger, ask what else is in the price. The rate can change during the loan too, and this page assumes that it stays the same."
      ]
    },
    {
      heading: "Before you sign",
      list: [
        { body: "Compare the total to pay back, not only the monthly payment." },
        { body: "Ask whether the rate is flat or reducing, and per month or per year." },
        { body: "Ask whether the rate can change, and what happens if you miss a payment." },
        { body: "Check that you could still pay if your income dropped for a month or two." }
      ],
      after: [
        "This page does the sums. It isn't financial advice, and it can't tell you if a loan is right for you."
      ]
    },
    {
      heading: "Privacy",
      paragraphs: [
        "All the sums are done in your browser. What you type is saved on this device so that it's there next time, and it isn't sent anywhere. To see what the same money could grow to if you saved it, use the [Compound Interest Calculator](/compound-interest-calculator/)."
      ]
    }
  ]
};
