import type { Guide } from "./types";

// Checked against apps/regex/src/lib/regex.ts and components/RegexTester.tsx.
export const guide: Guide = {
  intro:
    "A regular expression is a short pattern that describes text, such as a date or an email address. Regex Tester shows what your pattern finds while you write it. This guide builds one up from nothing, explains the flags and groups, and covers the mistakes that cause most of the trouble.",
  sections: [
    {
      heading: "Testing an expression",
      steps: [
        "Type the expression in the box at the top. If you paste one with slashes and flags, such as /abc/gi, they go to the right places.",
        "Put your own text under **Test text**.",
        "Look at the highlighted matches, and at the table of details below.",
        "Turn flags on or off, and tick **Replace the matches** to try a replacement.",
        "Press **Copy as code** to get the expression ready for JavaScript.",
      ],
    },
    {
      heading: "Your first pattern, step by step",
      paragraphs: ["Say you want to find order numbers such as AB-1234:"],
      list: [
        { title: "Start with the exact text.", body: "AB-1234 finds only that one order." },
        { title: "Swap the digits.", body: "AB-\\d\\d\\d\\d finds AB- with any four digits. AB-\\d{4} is the same, and shorter." },
        { title: "Swap the letters.", body: "[A-Z]{2}-\\d{4} accepts any two capital letters." },
        { title: "Mark the edges.", body: "\\b[A-Z]{2}-\\d{4}\\b no longer matches inside something longer, such as XAB-12345." },
      ],
      after: ["Work in small steps like this, and watch the matches after each one. When they suddenly disappear, the last thing you typed is the cause."],
    },
    {
      heading: "What the flags do",
      list: [
        { title: "g, Find all:", body: "without it you only get the first match." },
        { title: "i, Ignore capitals:", body: "a also matches A." },
        { title: "m, Each line:", body: "^ and $ match at the start and end of every line, not only of the whole text." },
        { title: "s, Dot matches all:", body: "a dot normally stops at a line break. With s it doesn't." },
        { title: "u, Unicode:", body: "treats an emoji as one character, and lets you use \\p{L} for any letter in any language." },
        { title: "y, Sticky:", body: "each match has to start exactly where the last one ended. It's rare outside of parsers." },
      ],
    },
    {
      heading: "Groups",
      paragraphs: [
        "Round brackets do two jobs. They hold part of a pattern together, as in (?:ab)+, and they remember what was found. For dates, (\\d{4})-(\\d{2}) gives you the year and the month separately. The table shows each group with its number.",
        "Names are easier to follow than numbers. With (?<year>\\d{4}) the group is called year, in the table and in your code. If you only need the brackets to hold something together, begin them with ?: and they won't be remembered.",
        "A group can take no part in a match, for example when it's optional. The table says so. In JavaScript the value is undefined then, which often causes errors if your code doesn't expect it.",
      ],
    },
    {
      heading: "Replacing text",
      paragraphs: [
        "In the replacement, $1 stands for the first group, $<year> for a named one, and $& for the whole match. So the pattern (\\w+), (\\w+) with the replacement $2 $1 turns Obi, Ada into Ada Obi. For a real dollar sign, write $$.",
        "Without the g flag, only the first match is replaced.",
      ],
    },
    {
      heading: "Common mistakes",
      list: [
        { title: "Forgetting to escape.", body: "A dot means any character, so 1.5 also matches 145. Write 1\\.5. The same goes for ? + * ( ) [ ] { } ^ $ | and the backslash." },
        { title: "Taking too much.", body: "<.+> on <b>hi</b> takes the whole text, because + takes as much as it can. Use <.+?> or, better, <[^>]+>." },
        { title: "Accented letters.", body: "\\w doesn't include é, ọ or ñ. Use [\\p{L}\\d_] with the u flag." },
        { title: "Being too strict.", body: "Names have hyphens and apostrophes, and phone numbers have spaces. Test with real examples." },
      ],
    },
    {
      heading: "When a pattern never finishes",
      paragraphs: [
        "Some patterns look harmless and then freeze a program. The usual cause is a repeat inside a repeat, such as (a+)+$. On a text that almost matches, the engine tries every way of dividing the letters, and the number of ways doubles with each letter.",
        "Here the work is stopped after two seconds, and your tab keeps working. On a server, the same pattern could block everybody. If you see that message, rewrite the pattern so that each part can only match in one way, before you use it on text from other people.",
      ],
    },
    {
      heading: "When not to use one",
      paragraphs: ["Regular expressions are poor at anything with nested parts, such as HTML, JSON or code. Use a proper parser for those. For email addresses, a simple check is enough, because the only real test is to send a message. To tidy or decode data, [Dev Formatter](/dev-formatter/) is quicker, and [Diff Checker](/diff-checker/) shows what a replacement changed."],
    },
    {
      heading: "Privacy",
      paragraphs: ["The expression and the text stay in your browser. The page shows the first 2,000 matches, and details for the first 100, but replacing always covers the whole text."],
    },
  ],
};
