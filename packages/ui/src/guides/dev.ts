import type { Guide } from "./types";

// Checked against apps/dev/src/lib (codec, hash, uuid) and components.
export const guide: Guide = {
  intro:
    "Dev Formatter has six small tools: a JSON formatter, Base64, URL encoding, a JWT decoder, a hash generator and a UUID generator. This guide explains what each one does, how to read JSON error messages, and which hash or UUID to choose.",
  sections: [
    {
      heading: "JSON: format, validate, minify",
      paragraphs: [
        "Paste JSON and the formatted version appears straight away. Choose 2 spaces, 4 spaces or tabs for indentation, or **Minify** to remove all the whitespace for the smallest possible output. Tick **Sort keys** to put object keys in alphabetical order at every level. That makes two API responses easier to compare.",
        "When the JSON is valid, a summary line shows the number of keys, how deeply it's nested, and the output size. When it isn't, you get a plain-English error with the line and column where the problem was found.",
      ],
    },
    {
      heading: "Reading JSON error messages",
      paragraphs: [
        "JSON is stricter than the JavaScript it came from. Most errors are one of a handful of mistakes, and the formatter names each one:",
      ],
      list: [
        { title: "Trailing comma", body: "A comma after the last item, as in `[1, 2, 3,]` or `{\"a\": 1,}`, is allowed in JavaScript but not in JSON. Remove it." },
        { title: "Single quotes", body: "Strings and keys must use double quotes: `{\"name\": \"Ada\"}`, not `{'name': 'Ada'}`." },
        { title: "Never closed", body: "A `{`, `[` or `\"` was opened and the text ended before it was closed. The real mistake is often much earlier than the line reported, so look for the bracket that doesn't have a partner." },
        { title: "Invalid escape", body: "Backslashes must be doubled in JSON. A Windows path like `C:\\Users` has to be written as `C:\\\\Users`." },
      ],
      after: ["Comments aren't allowed in JSON either. If you're pasting from a config file that has `//` comments, remove them first."],
    },
    {
      heading: "Base64: text, files and data URLs",
      paragraphs: [
        "Base64 turns any data into plain letters, numbers and a few symbols, so it can travel through systems that only handle text, such as email and JSON. It is **not** encryption. Anyone can decode it.",
        "In **Encode** mode, type text to convert it, using UTF-8 so accents and emoji survive. Turn on the URL-safe option to get the variant that uses `-` and `_` instead of `+` and `/`. You can also encode a file, as a data URL or as plain Base64.",
        "In **Decode** mode, paste Base64 or a full `data:` URL. If the result is text, it's shown. If it's a file such as a PNG or PDF, you can download it.",
      ],
    },
    {
      heading: "URL encoding: query value or whole URL?",
      paragraphs: [
        "URLs can only contain a limited set of characters, so spaces, accents and symbols are written as `%` followed by two hex digits. A space becomes `%20`, and `é` becomes `%C3%A9`. The encoder has two scopes, and picking the right one matters:",
      ],
      list: [
        { title: "Query value", body: "encodes everything that has a special meaning in a URL, including `&`, `=`, `?` and `/`. Use it for a single value you're putting into a link, such as a search term or a redirect address. Otherwise an `&` in the value would split it into two parameters." },
        { title: "Whole URL", body: "leaves the structure characters alone and only encodes what's unsafe, such as spaces. Use it to tidy a complete link." },
      ],
      after: [
        "Decoding reverses either one. A full URL is also split into its parts, with a table of its parameters, which is the quickest way to read a long tracking link.",
      ],
    },
    {
      heading: "JWT: what decoding shows, and what it doesn't",
      paragraphs: [
        "A JSON Web Token has three parts separated by dots: a header, a payload and a signature. The first two are just Base64URL-encoded JSON, so anyone holding the token can read them. Paste a token and the decoder shows the header (including the signing algorithm, `alg`), the payload claims, and the issued, not-before and expiry times as readable dates. It also tells you whether the token has expired, compared with your device's clock.",
        "What it does **not** do is verify the signature. Verifying needs the secret key or the issuer's public key, and a secret key should never be pasted into any website. A forged token decodes just as neatly as a real one, so leave trust decisions to your server.",
      ],
    },
    {
      heading: "Hash: checking a download",
      paragraphs: [
        "Choose **File** and drop the file you downloaded, then paste the hash from the website into the compare box. The page finds out from its length whether it's MD5, SHA-1, SHA-256 or another kind. A match means your file is the same as theirs, byte for byte.",
        "For new work, use SHA-256. MD5 and SHA-1 still catch files that were damaged on the way, but someone can build two different files with the same one. None of these are right for storing passwords, because they're too fast. Use bcrypt, scrypt or Argon2 on your server.",
        "If the hash of a text isn't what you expected, look for a space or line break at the end. In a terminal, `echo` adds a line break, and `echo -n` doesn't.",
      ],
    },
    {
      heading: "UUID: random or in time order",
      paragraphs: [
        "**Version 4** is random and tells nobody anything. **Version 7** starts with the time in milliseconds, so new rows go at the end of a database index instead of all over it. Its time can be read by anyone, so use version 4 where that matters. Paste a UUID under **Read a UUID** to see its version and, for versions 1, 6 and 7, when it was made.",
      ],
    },
    {
      heading: "Where your data goes",
      paragraphs: [
        "Everything runs in your browser and nothing is sent to a server. What you type in JSON, Base64 and URL is remembered on this device until you clear it. Tokens and text to hash are never saved. To turn JSON into a spreadsheet, use the [CSV Converter](/csv-converter/).",
      ],
    },
  ],
};
