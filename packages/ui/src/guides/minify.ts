import type { Guide } from "./types";

// Checked against apps/minify/src/lib/minify.worker.ts and components/Minifier.tsx.
export const guide: Guide = {
  intro:
    "Code Minifier makes JavaScript, CSS, HTML and JSON files smaller by removing everything a browser doesn't need to run them. This guide explains what gets removed in each language, what each option does, when a build tool is the better choice, and how to check the output before it goes live.",
  sections: [
    {
      heading: "What minification removes",
      paragraphs: [
        "Code is written for people: indentation, line breaks, comments, long descriptive names. Browsers don't need any of that. Minification strips it out and rewrites what's left in the shortest form that behaves the same way. Smaller files download faster, which matters most on mobile data and slow connections.",
        "After each run the tool shows the original size, the minified size, the percentage saved, and the size of both versions when gzipped. The gzipped figure is the useful one, because most web servers compress files before sending them. Minified code still shrinks further with gzip, but the gap between the original and the minified version is smaller than the raw numbers suggest.",
      ],
    },
    {
      heading: "Each language, and its options",
      list: [
        { title: "JavaScript", body: "uses Terser, the same minifier many build tools use. It removes whitespace and comments, rewrites expressions more compactly, and drops code that can never run. **Shorten names** renames local variables to one or two letters, usually the biggest saving. **Remove console.*** deletes `console.log` and similar calls. **ES module** treats the file as a module, which allows `import` and `export` and some extra optimisations; turn it off for old-style scripts. **Keep license comments** preserves comments marked `@license`, `@preserve` or starting with `/*!`." },
        { title: "CSS", body: "uses CSSO. Beyond removing whitespace and comments, **Merge rules** combines duplicate selectors and repeated declarations into fewer rules. License comments in the `/*! ... */` form can be kept." },
        { title: "HTML", body: "collapses whitespace between tags, removes comments, drops attributes that are already the default (such as `type=\"text/javascript\"`), shortens boolean attributes like `disabled=\"disabled\"` to just `disabled`, and can minify CSS and JavaScript inside `<style>` and `<script>` tags." },
        { title: "JSON", body: "removes every space and line break. If the JSON isn't valid, you'll get an error instead. The [Dev Formatter](/tools/dev-formatter/) explains JSON errors in more detail and can format the result back for reading." },
      ],
    },
    {
      heading: "Using the minifier",
      steps: [
        "Choose the language at the top.",
        "Paste your code, or open a file (.js, .mjs, .css, .html or .json).",
        "Adjust the options if you need to. The output updates as you go.",
        "Copy the result or download it as a file.",
      ],
      after: [
        "If the code has a syntax error, the output panel shows the error message and the line and column where it happened. Minifiers have to parse your code fully, so they're stricter than a quick glance; fix the error at that location and the output appears.",
      ],
    },
    {
      heading: "When to use a build tool instead",
      paragraphs: [
        "This tool is ideal for one-off jobs: a script for a WordPress theme, a snippet for a landing page, a widget you're embedding, a JSON config you need to make smaller, or checking how much a file would shrink. For an ongoing project, a build tool such as Vite, esbuild, webpack or Parcel is better. Those tools minify every time you build, bundle many files into a few, and remove unused code across modules.",
        "There's also the question of debugging. Minified code is hard to read in an error message: everything is on one line and the names are meaningless. Build tools solve this with **source maps**, separate files that let the browser's developer tools show the original code. This minifier doesn't produce source maps, so keep your original files, and deploy minified code only once it's tested.",
      ],
    },
    {
      heading: "Checking the output before you deploy",
      list: [
        { title: "Test it in a browser", body: "Load the page with the minified file and click through the features that use it. Check the browser console for errors." },
        { title: "Watch for global names", body: "Shorten names only renames local variables, so code that other scripts call by name keeps working. But if your code looks up its own variables by name at runtime, for example with `eval`, renaming can break it. Turn the option off if that applies." },
        { title: "Removing console calls", body: "Make sure no logic depends on a console call, for example a function called inside `console.log(...)` for its side effects." },
        { title: "HTML whitespace", body: "Collapsing whitespace can remove a space between two inline elements, such as two links side by side. Check spacing in places like menus and buttons." },
        { title: "Keep the source", body: "Never edit the minified file. Make changes in the original and minify again." },
      ],
    },
    {
      heading: "Minifying is not protecting",
      paragraphs: [
        "Minified code looks unreadable, but any browser's developer tools can reformat it with one click, and the logic is still all there. If you want to make copying harder, the [JavaScript Obfuscator](/tools/javascript-obfuscator/) goes further, with real costs in size and speed that its guide explains.",
        "Everything runs in your browser, in a background worker so the page stays responsive. Your code isn't uploaded anywhere.",
      ],
    },
  ],
};
