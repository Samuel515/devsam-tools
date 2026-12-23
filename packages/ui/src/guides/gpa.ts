import type { Guide } from "./types";

// Checked against apps/gpa/src/lib/gpa.ts and components/GpaCalculator.tsx.
export const guide: Guide = {
  intro: "Your GPA is an average, but not a simple one. Each grade counts more or less depending on the size of the course. This guide shows how the sum works, so you can check any result by hand, and explains what the page does in the less obvious cases.",
  sections: [
    {
      heading: "Entering your results",
      steps: [
        "Choose **Nigeria, 5.0** or **US, 4.0** at the top.",
        "For each course, type the units (called credits in the US) and choose the grade. The name is only for you.",
        "Press **Add a course** if you need more rows, and **Add a semester** for the next one.",
        "Read your result in the box. It changes with every entry."
      ],
      after: [
        "Rows that are only half filled in aren't counted. The page lists them, so a missing grade can't change your average without you noticing. Empty rows are ignored."
      ]
    },
    {
      heading: "How the sum works",
      paragraphs: [
        "Every grade is worth a number of points. Multiply the points by the units of the course, add up the results, and divide by all the units.",
        "Here is a small example on the 5.0 scale. You have an A in a 3-unit course, a B in a 2-unit course and an F in a 1-unit course. That is 15 points, 8 points and 0 points, so 23 in total. Divide by 6 units, and your GPA is 3.83.",
        "The CGPA uses the same sum over all semesters together. It isn't the average of your GPAs. If the next semester has a C in a 4-unit course, that adds 12 points and 4 units. The CGPA is 35 divided by 10, which is 3.50. The plain average of 3.83 and 3.00 would be 3.42, and that would be wrong."
      ]
    },
    {
      heading: "The Nigerian 5.0 scale",
      paragraphs: [
        "The National Universities Commission publishes this scale in its curriculum documents. An A is 70 to 100 and gives 5 points. A B is 60 to 69 and gives 4, a C is 50 to 59 and gives 3, a D is 45 to 49 and gives 2, and an E is 40 to 44 and gives 1. An F gives nothing.",
        "The class of degree comes from the CGPA:"
      ],
      list: [
        { title: "First Class:", body: "4.50 to 5.00." },
        { title: "Second Class Upper:", body: "3.50 to 4.49." },
        { title: "Second Class Lower:", body: "2.40 to 3.49." },
        { title: "Third Class:", body: "1.50 to 2.39." },
        { title: "Pass:", body: "1.00 to 1.49. Some universities no longer award it, so check with yours." }
      ],
      after: [
        "The page compares the exact figure with these limits. A CGPA of 4.496 is shown as 4.50, but it's still just below the line for First Class. When that happens, the page tells you. Your school decides how it rounds."
      ]
    },
    {
      heading: "The US 4.0 scale",
      paragraphs: [
        "An A is worth 4.0, a B 3.0, a C 2.0 and a D 1.0. A minus takes off 0.3 and a plus adds 0.3, so an A- is 3.7 and a B+ is 3.3. An A+ is 4.0 here, the same as an A, which is the most common choice.",
        "There are no percentages on this scale, because the marks needed for each letter differ between colleges, and often between teachers. Use the letter on your transcript."
      ]
    },
    {
      heading: "If your school does it differently",
      paragraphs: [
        "Open **Grade points** and type the numbers from your handbook. The result changes at once. On the 5.0 scale, the class of degree then disappears, because the limits above belong to the usual points. **Put back the usual points** undoes your changes.",
        "Repeated courses are another difference. Some schools count both attempts, others only the better one. Enter the ones your school counts. Leave out courses that are marked only pass or fail, if your school doesn't give points for them."
      ]
    },
    {
      heading: "Starting from the CGPA you have",
      paragraphs: [
        "You don't have to type every old course. Open **Earlier semesters** and enter your CGPA so far with its units. The new courses are added to it.",
        "The result can differ by 0.01 from your school's, because the CGPA you typed was already rounded."
      ]
    },
    {
      heading: "Aiming for a target",
      paragraphs: [
        "Under **Reach a target**, type the CGPA you want and the units you still have to take. The page tells you the average you need over those units, and it says so if the target is out of reach.",
        "For example, with 3.20 over 60 units, you need 3.95 over the next 40 units to reach 3.50. The earlier you look, the more units you have left to make a difference."
      ]
    },
    {
      heading: "Your privacy",
      paragraphs: [
        "Your courses and grades are saved in this browser only. They aren't sent anywhere. On a shared computer, press **Clear everything** when you finish. **Copy results** gives you a short text with the GPA for each semester and the total."
      ]
    }
  ]
};
