import type { Guide } from "./types";

// Checked against apps/cite/src/lib/cite.ts and components/CiteApp.tsx.
export const guide: Guide = {
  intro: "A reference tells your reader exactly where you found something. The facts are always the same: who, when, what and where. Only the order and the punctuation change between styles. This guide explains how to use the page, and the rules it follows, so you can check the result.",
  sections: [
    {
      heading: "Making a reference",
      steps: [
        "Choose the style your school asks for: **APA 7**, **MLA 9** or **Harvard**.",
        "Under **What are you citing?**, choose the kind of source.",
        "Fill in what you know. You can leave a field empty.",
        "Check the notes below the reference. They tell you what's missing.",
        "Press **Copy**, or **Add to my list** to collect all your sources in one place."
      ],
      after: [
        "Type names as they're printed. Put the last name in its own field, and write first names in full if you have them. APA and Harvard shorten them to initials, and MLA needs the whole name."
      ]
    },
    {
      heading: "How the styles differ",
      list: [
        { title: "APA", body: "puts the year straight after the author and joins the last two authors with &. Only the first word of a title gets a capital, along with names." },
        { title: "MLA", body: "writes the first name in full and moves the year towards the end. Titles of articles go in double quotation marks, and important words start with a capital." },
        { title: "Harvard", body: "looks close to APA, but uses the word and, single quotation marks, and Available at before a web address." }
      ],
      after: [
        "The page doesn't change your capitals. It can't tell a name from an ordinary word, and a wrong capital is worse than one you chose yourself. The rule for each style is written under the title field."
      ]
    },
    {
      heading: "Citing in your text",
      paragraphs: [
        "Every source in your list also needs a short mark in the text, at the point where you use it. The page gives you two forms. One goes in brackets at the end of a sentence. The other is for when the author is part of your sentence, such as: Adichie (2006) describes the war.",
        "Add the page number when you quote someone's exact words. MLA always uses the page and never the year."
      ]
    },
    {
      heading: "Several authors",
      paragraphs: [
        "With many authors, the citation in your text gets shorter. It names the first one and adds et al., which means and others."
      ],
      list: [
        { title: "APA and MLA", body: "do this from three authors." },
        { title: "Harvard", body: "does it from four." }
      ],
      after: [
        "In the list itself, APA names up to 20 authors. Harvard names all of them here. MLA names only the first when there are three or more."
      ]
    },
    {
      heading: "When something is missing",
      list: [
        { title: "No author:", body: "the title moves to the front, and the citation in your text uses a short form of it." },
        { title: "An organisation wrote it:", body: "tick **This is an organisation**, so the name isn't split or shortened. If it also published the work, it isn't written twice." },
        { title: "No date:", body: "APA writes n.d. and Harvard writes no date. MLA leaves the date out." },
        { title: "No page numbers:", body: "leave the field empty. Web pages rarely have them." }
      ]
    },
    {
      heading: "The date you read a page",
      paragraphs: [
        "Web pages change, so Harvard asks for the day you read one. MLA says it's optional, but it helps when the page has no date of its own. APA doesn't normally use it. The field appears for Harvard and MLA once you enter a web address. If you give a DOI, Harvard leaves the date out, because a DOI always leads to the same work."
      ]
    },
    {
      heading: "Your list",
      paragraphs: [
        "Sources are sorted by author, and by title when there's no author. If the same people wrote two works in one year, APA and Harvard add a letter, such as 2001a and 2001b. The letters follow the titles, so they can change when you add another work. Check your text once the list is finished.",
        "Switch the style, and every reference is written again. **Copy the list** keeps the italics and the hanging indent when you paste into Word or Google Docs. If your program shows plain text, put the italics back by hand."
      ]
    },
    {
      heading: "How far to trust it",
      paragraphs: [
        "The formats were compared with examples from university library guides. The Harvard version follows Cite Them Right. Harvard has no single rule book, and teachers sometimes have their own wishes, so your school's guide comes first.",
        "The page covers the five most common sources. For a film, a law or an interview, look in your library's guide. Your list is saved in this browser and isn't sent anywhere, so copy it into your document before you clear your browsing data."
      ]
    }
  ]
};
