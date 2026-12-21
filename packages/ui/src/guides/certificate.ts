import type { Guide } from "./types";

// Checked against apps/certificate/src/lib/{people,certificate}.ts and components/CertificateMaker.tsx.
export const guide: Guide = {
  intro:
    "Certificate Maker fills a certificate design with your wording and prints a name on each one. It works for a single award or for a whole class. This guide covers the wording, making many certificates from a list, signatures, numbering and printing.",
  sections: [
    {
      heading: "Making one certificate",
      steps: [
        "Type the person's name under **Names**.",
        "Add your school, company or group, and change the title if it isn't a certificate of completion.",
        "Say what it's for, such as the course, the event or the achievement.",
        "Add the date and the people who sign.",
        "Pick a design, font and colour, then press **Download PDF**.",
      ],
      after: ["Long names shrink to stay on one line, and only a very long one runs on to a second. Long wording shrinks to fit the page. If the text starts to look small, shorten the wording."],
    },
    {
      heading: "Making a whole set from a list",
      paragraphs: [
        "Put one name on each line, up to 500 at a time. You can type them, paste a column from Excel or Google Sheets, or open a CSV file. The arrows under the preview step through everyone, so you can check names before you download.",
        "There are two downloads. **One PDF, a page each** is best for printing. **Separate PDFs** gives a ZIP with one file for each person, named after them, which is best for sending by email or WhatsApp.",
        "If a name appears twice, a note tells you. Two people can share a name, so it's only a reminder to check.",
      ],
    },
    {
      heading: "Different details for each person",
      paragraphs: [
        "Paste a table when each person needs their own course, score or position. The first row must hold headings, and the first heading must be **Name**. A table could have the headings Name, Course and Score.",
        "Then use a heading in curly brackets anywhere in the wording: `for completing {Course} with a score of {Score}`. Each certificate gets that person's details. Capital letters don't matter.",
        "If you use a heading that isn't in your table, the page tells you which one and waits for you to fix it. If someone's cell is empty, you get a note with their name.",
      ],
      after: ["Without a heading row, every line counts as one name, even if it has a comma in it. That way \"Okafor, Ngozi\" stays together."],
    },
    {
      heading: "Wording that works",
      list: [
        { title: "Completion", body: "is for people who finished a course: \"for completing the Basic Computer Skills course\"." },
        { title: "Participation", body: "is for people who took part in an event, a workshop or a competition." },
        { title: "Achievement", body: "is for a result, so say what it was: \"for first place in the 2026 Science Quiz\"." },
        { title: "Appreciation", body: "is for volunteers, speakers and sponsors. Name what they did." },
      ],
      after: ["Include the dates or the number of hours for training. Employers often look for them. Only describe a course as accredited if it is, and only issue certificates for a group you represent."],
    },
    {
      heading: "Signatures and numbers",
      paragraphs: [
        "You can add up to two signatures, each with a name and role. To sign by hand, leave out the picture and sign above the line after printing.",
        "To add a signature picture, sign plain white paper with a dark pen, take a clear photo and crop it closely. The [Background Remover](/background-remover/) has a mode for signatures that takes the paper away. Think before you add one: anyone who receives the file could copy it.",
        "A certificate number helps you check later that a certificate is real. Type the first one, such as `CERT-001`, and it goes up by one for each person. The zeros at the front are kept. Save your list of names in the same order, so you know who has which number. The page doesn't keep a register for you.",
      ],
    },
    {
      heading: "Choosing a design",
      list: [
        { title: "Classic", body: "has a thin double border and suits most schools and formal awards." },
        { title: "Frame", body: "has a thick coloured border. It looks strong on the wall and uses more ink." },
        { title: "Bands", body: "has colour across the top and bottom." },
        { title: "Side panel", body: "puts your logo and name on a block of colour at the left." },
        { title: "Minimal", body: "is mostly white, which suits companies and keeps ink costs low." },
      ],
      after: ["The serif font looks traditional. Names with Yoruba, Igbo and Hausa letters and tone marks print correctly in every font."],
    },
    {
      heading: "Printing",
      paragraphs: [
        "Certificates are landscape, on A4 or US Letter. Print one test page on plain paper first. Then use thicker paper or card if your printer takes it.",
        "Most home printers can't print right to the edge, so the coloured designs come out with a thin white margin. A print shop can print on larger paper and trim it. If you want no margin at home, choose Classic or Minimal, where nothing touches the edge.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The certificates are made in your browser. The list of names, your logo and any signature pictures stay on your device and are saved in this browser so you can come back to them. Press **Clear everything** when you finish on a shared computer. To put headed paper in the same colours, try the [Letterhead Maker](/letterhead-maker/).",
      ],
    },
  ],
};
