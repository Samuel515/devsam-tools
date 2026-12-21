import type { Guide } from "./types";

// Checked against apps/cv/src/lib/templates.ts, render.ts and components/CvBuilder.tsx.
export const guide: Guide = {
  intro:
    "CV Builder turns the details you type into a finished PDF, using one of eight templates. This guide covers which template to pick, what to write in each part, how to keep a CV readable for the software some employers use, and where your draft is kept.",
  sections: [
    {
      heading: "Match the template to the job",
      paragraphs: [
        "A CV is read quickly, so the strongest evidence should come first. What counts as strongest depends on the job, and each template has its own order of sections.",
      ],
      list: [
        { title: "Engineering", body: "puts skills straight after the profile, then experience and selected projects. Use it for software, IT, data and engineering jobs, where the tools you know are checked first." },
        { title: "Corporate", body: "is a plain serif layout with centred headings, led by experience. It suits banks, law and accounting firms, government and NGOs." },
        { title: "Modern", body: "has a coloured band behind your name. It works for marketing, sales, product and startup roles." },
        { title: "Graduate", body: "moves education and projects above work history, for students, NYSC, internships and first jobs." },
        { title: "Academic", body: "has a separate date column and leads with research interests, education, research and teaching, and publications. Academic CVs can run to several pages." },
        { title: "Skills first", body: "opens with key skills and achievements before the list of jobs. It helps when you're changing career or have gaps." },
        { title: "Health and teaching", body: "places licences and certifications directly under the profile, because employers often need to confirm them first." },
        { title: "Creative", body: "uses two columns, with contact details and skills in a coloured strip. Send it directly to a person, not through an online portal." },
      ],
      after: ["Switching template keeps everything you've typed. It resets the colour and the section order to that template's own, and you can change both again."],
    },
    {
      heading: "Writing each part",
      list: [
        { title: "Profile", body: "needs two or three sentences: what you do, your best evidence, and the kind of role you want. Change it for each application." },
        { title: "Experience", body: "goes in with your latest job first. Write one point per line, and start with what you did and what changed because of it. \"Cut late deliveries from 12% to 4%\" says more than \"responsible for deliveries\"." },
        { title: "Education", body: "has a details box for your grade, final project or key courses. Once you have a few years of work behind you, a line or two is enough." },
        { title: "Skills", body: "can be grouped, such as Tools and Languages. List what you could talk about in an interview." },
        { title: "Referees", body: "can be named, or replaced with \"Available on request\". Ask people before you share their contact details." },
      ],
      after: [
        "For anything else, such as volunteering or memberships, add your own section with its own heading. To make words bold, put two stars on each side of them. A bold phrase at the start of a point helps someone who is skimming.",
      ],
    },
    {
      heading: "CVs and applicant tracking systems",
      paragraphs: [
        "Larger employers often use software, called an applicant tracking system or ATS, to collect and search applications. Careers services such as [Warwick's](https://warwick.ac.uk/services/careers/applications/cvs) and [Sheffield's](https://sheffield.ac.uk/careers/support/apply/applications/tracking-systems) give similar advice: keep the layout simple, use standard headings, and avoid tables, text boxes and graphics.",
        "Seven of the eight templates follow that. They have one main column, plain headings and real text in the order you'd read it. Letters are written one by one instead of as joined shapes, so words like \"efficient\" copy out correctly. You can test any CV yourself: open the PDF, select everything, copy it and paste it into a blank note. If the text is complete and in order, software has a fair chance of reading it too.",
        "Use words from the job advert where they're true of you, and follow the employer's instructions on file type. This tool makes PDFs only.",
      ],
    },
    {
      heading: "Length and page size",
      paragraphs: [
        "One page is plenty for a first job, and two pages are common for people with more experience. The number of pages is shown beside the download button.",
        "If you're just over, set **Text size** to **Fit one page**. The builder reduces the text in small steps, stopping at 80% of normal size. If it still doesn't fit, it tells you, and the answer is to cut words instead of shrinking further. Old jobs and weaker points are the best place to start.",
        "Choose A4 for Nigeria, the UK and most of the world, and Letter for the United States and Canada.",
      ],
    },
    {
      heading: "Your draft and your privacy",
      paragraphs: [
        "Your CV is saved in your browser as you type, so you can close the page and carry on later. It isn't sent to us, and clearing your browser data removes it. **Save a copy** downloads a small file that **Open saved CV** can read on another device. It holds your personal details, so treat it like the CV itself.",
        "On a shared or cybercafé computer, download your PDF, save a copy if you need one, then press **Clear**. Remember to remove the files from the Downloads folder too.",
        "If a job portal has a size limit, these PDFs are usually well under it. To attach certificates to your CV as one file, use Merge in [PDF Tools](/pdf-toolkit/).",
      ],
    },
  ],
};
