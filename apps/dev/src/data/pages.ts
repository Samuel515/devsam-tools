import type { Mode } from "../components/DevTools";
import type { Topic } from "@devsam/ui/components/TopicSection.astro";

export type DevPage = {
  slug: string;
  mode: Mode;
  title: string;
  description: string;
  h1: string;
  intro: string;
  howTo: string;
  steps: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  label: string;
  topic: Topic;
};

const privacy = {
  q: "Is my data sent anywhere?",
  a: "No. Everything runs in your browser, so API responses, tokens and config files never leave your device. It also works offline once the page has loaded.",
};

export const pages: DevPage[] = [
  {
    slug: "",
    label: "JSON formatter",
    topic: {
      "heading": "Why format JSON?",
      "paragraphs": [
        "APIs and log files usually send JSON as one long line, which is almost impossible to read or debug. Formatting adds indentation and line breaks so you can see the structure at a glance.",
        "Validating at the same time catches the mistakes that break JSON parsers: trailing commas, single quotes, missing commas and unclosed brackets. Each error is reported with its exact line and column."
      ],
      "list": [
        {
          "title": "Debugging APIs:",
          "body": "paste a response to inspect nested data."
        },
        {
          "title": "Comparing files:",
          "body": "Sort keys makes two JSON files line up."
        },
        {
          "title": "Shipping config:",
          "body": "Minify removes whitespace for the smallest payload."
        }
      ]
    },
    mode: "json",
    title: "JSON Formatter & Validator — Beautify and Minify JSON Online | devsam",
    description: "Format, validate and minify JSON instantly. Shows the exact line and column of errors, sorts keys, and runs in your browser.",
    h1: "Format and validate JSON",
    intro: "Paste JSON to pretty-print it, find errors with their exact line and column, sort keys or minify it, all as you type.",
    howTo: "How to format JSON",
    steps: [
      { title: "Paste your JSON", body: "Paste an API response, config file or any JSON into the input box." },
      { title: "See it formatted", body: "The output updates as you type. Errors show the exact line and column so you can fix them fast." },
      { title: "Copy or save", body: "Choose 2 spaces, 4 spaces, tabs or Minify, then copy the result or save it as a .json file." },
    ],
    faqs: [
      privacy,
      { q: "How do I find an error in my JSON?", a: "Invalid JSON shows a red message with the line and column of the problem. Common causes are trailing commas, single quotes instead of double quotes, and missing commas between items." },
      { q: "What does Minify do?", a: "Minify removes all spaces and line breaks, which makes JSON smaller for sending over a network or storing." },
      { q: "What does Sort keys do?", a: "It orders every object's keys alphabetically, at every level. This makes two JSON files much easier to compare." },
    ],
  },
  {
    slug: "base64",
    label: "Base64",
    topic: {
      "heading": "What Base64 is for",
      "paragraphs": [
        "Base64 turns any data, including images and files, into plain text made of letters, numbers, + and /. That lets binary data travel through systems that only handle text, such as JSON, email and HTML attributes.",
        "It isn't encryption: anyone can decode it. It also makes data about a third larger, so use it for embedding small files, not for storing large ones."
      ],
      "list": [
        {
          "title": "Data URLs:",
          "body": "embed small images directly in HTML or CSS."
        },
        {
          "title": "APIs and tokens:",
          "body": "many APIs and JWTs use URL-safe Base64."
        },
        {
          "title": "Email attachments:",
          "body": "are Base64-encoded behind the scenes."
        }
      ]
    },
    mode: "base64",
    title: "Base64 Encode & Decode Online — Text and Files | devsam",
    description: "Encode text or files to Base64 and decode Base64 back to text or files. UTF-8 safe, URL-safe option, data URLs. Free and private.",
    h1: "Base64 encode and decode",
    intro: "Convert text or whole files to Base64, or decode Base64 and data URLs back to text or a downloadable file.",
    howTo: "How to encode or decode Base64",
    steps: [
      { title: "Choose a direction", body: "Pick Encode or Decode. To encode a file, such as an image, click Encode a file." },
      { title: "Paste your input", body: "The result appears as you type. Decoding accepts standard, URL-safe and data: URL Base64." },
      { title: "Copy or download", body: "Copy the result, or download it as a file when it decodes to an image, PDF or other binary data." },
    ],
    faqs: [
      privacy,
      { q: "Does it handle emoji and non-English text?", a: "Yes. Text is encoded as UTF-8 first, so accents, emoji and every script round-trip correctly." },
      { q: "What is URL-safe Base64?", a: "It replaces + and / with - and _ and drops the = padding, so the result can go in URLs and file names. It's used in JWTs." },
      { q: "How do I turn an image into a data URL?", a: "Choose Encode, click Encode a file and pick the image. Copy data URL gives you a string you can use directly in HTML or CSS." },
    ],
  },
  {
    slug: "url-encode",
    label: "URL encode",
    topic: {
      "heading": "Why URLs need encoding",
      "paragraphs": [
        "URLs can only contain a limited set of characters. Spaces, accents and symbols like & or ? must be replaced with percent codes such as %20, or the link breaks or means something different.",
        "Encoding a query value makes it safe to insert into a link, for example a search term containing &. Decoding turns an unreadable encoded link back into text you can read."
      ]
    },
    mode: "url",
    title: "URL Encode & Decode Online — Percent-Encoding Tool | devsam",
    description: "Encode or decode URLs and query strings with percent-encoding, and see any URL broken into its parts and parameters. Free and private.",
    h1: "URL encode and decode",
    intro: "Percent-encode text for safe use in URLs, decode encoded strings, and see any link broken down into its parts.",
    howTo: "How to URL-encode text",
    steps: [
      { title: "Choose a direction", body: "Encode turns spaces and symbols into codes like %20. Decode does the reverse." },
      { title: "Pick what to encode", body: "Query value encodes everything that isn't safe in a parameter. Whole URL keeps characters like / and ? intact." },
      { title: "Inspect the link", body: "Paste a full URL to see its host, path and every query parameter in a table." },
    ],
    faqs: [
      privacy,
      { q: "When should I use Query value or Whole URL?", a: "Use Query value for a single parameter, such as a search term, because it encodes &, = and /. Use Whole URL to clean up a complete link while keeping its structure." },
      { q: "Why does a + turn into a space when decoding?", a: "In query strings, + traditionally means a space. Decoding follows that rule, which matches how browsers read form data." },
    ],
  },
  {
    slug: "jwt-decoder",
    label: "JWT decoder",
    topic: {
      "heading": "What's inside a JWT",
      "paragraphs": [
        "A JSON Web Token has three parts separated by dots: a header saying how it's signed, a payload of claims such as the user ID and expiry time, and a signature. The header and payload are just Base64URL-encoded JSON, so anyone holding the token can read them.",
        "Decoding is useful when debugging sign-in problems: you can check which user a token belongs to, which permissions it carries and whether it has expired."
      ],
      "list": [
        {
          "title": "exp:",
          "body": "when the token expires. Expired tokens are rejected by servers."
        },
        {
          "title": "iat:",
          "body": "when the token was issued."
        },
        {
          "title": "sub:",
          "body": "the subject, usually the user ID."
        }
      ]
    },
    mode: "jwt",
    title: "JWT Decoder — Decode JSON Web Tokens Online Safely | devsam",
    description: "Decode a JWT to read its header and payload, with issued and expiry times shown in your time zone. Runs in your browser; tokens are never stored.",
    h1: "Decode a JWT",
    intro: "Paste a JSON Web Token to read its header and claims, and see at a glance when it was issued and whether it has expired.",
    howTo: "How to decode a JWT",
    steps: [
      { title: "Paste the token", body: "Paste a JWT, with or without the word Bearer in front." },
      { title: "Read the claims", body: "The header and payload appear as formatted JSON, with issued, not-before and expiry times converted to readable dates." },
      { title: "Copy what you need", body: "Copy the header or payload JSON with one click." },
    ],
    faqs: [
      privacy,
      { q: "Is it safe to paste a real token here?", a: "Decoding happens entirely in your browser and the token isn't saved, even in this browser. Still, treat live tokens like passwords and prefer expired or test tokens when you can." },
      { q: "Does this verify the signature?", a: "No. Verifying needs the signing secret or public key, which you should never paste into a website. Use your server or a library for verification." },
      { q: "Why does it say Expired?", a: "The exp claim is a time in seconds. If it's earlier than now, the token has expired and servers will reject it." },
    ],
  },
  {
    slug: "hash-generator",
    label: "Hash generator",
    topic: {
      heading: "What a hash is for",
      paragraphs: [
        "A hash is a short code worked out from a text or a file. The same content always gives the same code, and changing a single letter gives a completely different one. You can't turn a hash back into the content.",
        "That makes it a quick way to check that two things are the same. If a website lists a SHA-256 for a download, work out the hash of the file you got. When they match, the file arrived whole and unchanged."
      ],
      list: [
        {
          title: "SHA-256:",
          body: "the usual choice today, and the one most download pages list."
        },
        {
          title: "MD5 and SHA-1:",
          body: "fine for finding accidental damage. Someone can make a fake file with the same hash, so don't rely on them for safety."
        },
        {
          title: "CRC32:",
          body: "a very short code used inside ZIP files. It only catches accidents."
        }
      ]
    },
    mode: "hash",
    title: "Hash Generator: MD5, SHA-1, SHA-256 and SHA-512 Online",
    description: "Get the MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC32 of any text or file, and check it against one you were given. Your files are never uploaded.",
    h1: "Make or check a hash",
    intro: "Type text or drop a file of any size to get all its hashes at once. Paste a hash you were given to see if they match.",
    howTo: "How to check a downloaded file",
    steps: [
      {
        title: "Choose File",
        body: "Drop the file you downloaded. Large ones show their progress."
      },
      {
        title: "Paste the hash",
        body: "Copy it from the download page into the compare box. A whole line with the file name works too."
      },
      {
        title: "See if they match",
        body: "The kind of hash is found by its length, so you don't have to choose it."
      }
    ],
    faqs: [
      {
        q: "Is my file uploaded?",
        a: "No. Your browser reads it in small pieces and works out the hashes on your device."
      },
      {
        q: "Is there a size limit?",
        a: "No. The file is never loaded whole, so size only changes how long it takes."
      },
      {
        q: "Can I use this to store passwords?",
        a: "No. These hashes are made to be fast, so stolen ones can be guessed quickly. Use bcrypt, scrypt or Argon2 on your server."
      },
      {
        q: "Why is my hash different from the one another tool gives?",
        a: "Usually an extra space or line break. Many command line tools add a line break to the end of the text."
      },
      {
        q: "Can a hash be turned back into the text?",
        a: "No. Websites that seem to do it look the hash up in a list of common words."
      }
    ]
  },
  {
    slug: "uuid-generator",
    label: "UUID generator",
    topic: {
      heading: "Version 4 or version 7?",
      paragraphs: [
        "A UUID is a 128-bit ID that you can make anywhere without asking a central system, because two of them practically never match. Microsoft calls the same thing a GUID.",
        "Both kinds are safe to use together, and they fit in the same database column."
      ],
      list: [
        {
          title: "Version 4:",
          body: "122 random bits and nothing else. Use it when the ID shouldn't give anything away."
        },
        {
          title: "Version 7:",
          body: "starts with the time, so new IDs sort after old ones. Databases store these faster. Anyone who sees one can tell when it was made."
        }
      ]
    },
    mode: "uuid",
    title: "UUID Generator: Version 4 and Version 7, One or Thousands",
    description: "Make random UUIDs (GUIDs) or time-ordered version 7 ones, up to 10,000 at a time. Copy or save them, or paste one to see its version and time.",
    h1: "Make UUIDs",
    intro: "Make one UUID or 10,000, random or in time order. You can also paste one to see its version and when it was made.",
    howTo: "How to make UUIDs",
    steps: [
      {
        title: "Pick a version",
        body: "Version 4 is random. Version 7 sorts by time."
      },
      {
        title: "Say how many",
        body: "Up to 10,000 at once, with or without hyphens, capitals, quotes or braces."
      },
      {
        title: "Copy or save",
        body: "Copy the whole list, or save it as a text file."
      }
    ],
    faqs: [
      {
        q: "Are these really unique?",
        a: "For any practical purpose, yes. With version 4 you'd need to make about a billion a second for 85 years before a repeat became likely."
      },
      {
        q: "Is a UUID the same as a GUID?",
        a: "Yes. GUID is Microsoft's name for it. In Microsoft tools it's often written in capitals inside braces, and you can turn both on here."
      },
      {
        q: "Can I use a UUID as a password or secret link?",
        a: "It's better not to. They're made to be unique, not secret, and version 7 shows the time. Use a <a href=\"https://devsamtools.com/password-generator/\">random password</a> instead."
      },
      {
        q: "Where do the random numbers come from?",
        a: "From your browser's secure random source, the same one used for encryption. Nothing is sent or saved."
      },
      {
        q: "Do version 7 IDs made together stay in order?",
        a: "Yes. A counter keeps every ID from one batch in order, even within the same millisecond."
      }
    ]
  },
];
