import type { Article } from "./types";

export const article: Article = {
  slug: "strong-password-you-can-remember",
  title: "How to make a strong password you can actually remember",
  metaTitle: "How to Make a Strong Password You Can Actually Remember",
  description:
    "Why long random passphrases beat short complicated passwords, how to make one properly, where to use it, and what current guidance says about password rules.",
  published: "2026-12-04",
  updated: "2026-12-04",
  intro:
    "Most password advice leads to the same result: something like `Summer2026!`, which is hard to remember and easy to guess. There's a better way. A passphrase of several random words can be far stronger than a short jumble of symbols, and much easier to remember. This guide explains why, shows how to make one properly, and covers the few places you actually need to remember a password at all.",
  sections: [
    {
      heading: "Why \"complex\" passwords fail",
      paragraphs: [
        "When a website demands a capital letter, a number and a symbol, most people do the same thing: take a word, capitalise the first letter, add a year or a 1, and finish with an exclamation mark. Attackers know this. Password-guessing software tries exactly these patterns first, using lists of real passwords from past data breaches.",
        "What makes a password hard to guess isn't how messy it looks. It's how many possibilities an attacker would have to try, and that depends on two things: how long it is, and whether it was chosen **randomly**. A password you invented has patterns, because people aren't good at being random. A password chosen by dice or a computer doesn't.",
        "Current US government guidance reflects this. NIST's digital identity guidelines (SP 800-63B) say services should not impose composition rules such as requiring a mix of character types, should not force people to change passwords on a schedule unless there's evidence of compromise, and should allow long passwords of at least 64 characters. For passwords used on their own, without a second factor, the current version requires a minimum of 15 characters ([NIST SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b.html)).",
      ],
    },
    {
      heading: "Passphrases: length you can remember",
      paragraphs: [
        "A passphrase is a sequence of randomly chosen words, such as `orbit-lantern-cactus-velvet-plank-ripple`. It's long, so it's strong, and it's made of real words, so you can picture it and remember it.",
        "The strength comes from the size of the word list and the number of words. The Electronic Frontier Foundation publishes a list of 7,776 common, easy-to-spell words designed for this purpose ([EFF](https://www.eff.org/dice)). Each word picked at random from that list adds almost 13 bits of strength, meaning it multiplies the number of possibilities by 7,776. The EFF recommends at least six words from its long list. Six words give about 221,000 billion billion possible passphrases: 7,776 multiplied by itself six times.",
        "The crucial part is that the words must be chosen randomly, not by you. A phrase from a song, a quote or your own sentence is much easier to guess, however long it is.",
      ],
    },
    {
      heading: "How to make one",
      paragraphs: ["There are two good ways."],
      list: [
        { title: "With dice", body: "The EFF's Diceware method: roll five dice, read the numbers as a five-digit number, and look up the matching word in the EFF list. Repeat for each word. It's slow, but nothing digital is involved, which some people like for their most important passphrase." },
        { title: "With a generator", body: "The [Password Generator](/password-generator/) has a passphrase mode that picks words from the same EFF list using your browser's cryptographically secure random number generator. You can choose 3 to 10 words (use at least 6), a separator such as a dash or space, whether to capitalise words, and whether to add a digit. It runs on your device, and the passphrase is never sent anywhere." },
      ],
      after: [
        "If you don't like the first result, generating another is fine, but don't keep going until you find a phrase that \"means something\". The more you pick for meaning, the less random it becomes.",
      ],
    },
    {
      heading: "Making it stick",
      list: [
        { title: "Picture it", body: "Imagine a scene that links the words in order: a cactus holding a lantern in orbit, wrapped in velvet. Odd pictures are easier to remember." },
        { title: "Type it often at first", body: "Use it several times a day for the first week. Muscle memory does most of the work." },
        { title: "Write it down, temporarily and safely", body: "A paper note in your wallet or at home is far safer than a weak password, because an attacker online can't read it. Destroy it once you know the passphrase by heart." },
      ],
    },
    {
      heading: "You only need to remember a few",
      paragraphs: [
        "No one can remember a different strong password for every account, and you shouldn't try. Reusing a password is the bigger danger: when one website is breached, attackers try the same email and password on email, banking and shopping sites.",
        "The practical answer is a **password manager**. It creates and stores a unique random password for every site and fills it in for you. Most phones and browsers include one, and dedicated apps work across all your devices. Then you need to remember only a handful of passphrases:",
      ],
      list: [
        { body: "the master passphrase for your password manager;" },
        { body: "your computer or phone login;" },
        { body: "your main email account, since password resets for everything else go there." },
      ],
      after: [
        "For everything else, let the manager generate a long random password. Since you never type it, it can be something like 20 random characters. The Password Generator's password mode makes these too, with a choice of length and character types.",
      ],
    },
    {
      heading: "Dealing with strict password rules",
      paragraphs: [
        "Some sites still demand a symbol, a number and a capital letter. A passphrase handles this easily: capitalise the words, add a single digit, and use a symbol such as a dash as the separator. The Password Generator does all of this with its capitalise, number and separator options.",
        "If a site sets a low maximum length, such as 16 characters, use a random password from your password manager for that site instead.",
      ],
    },
    {
      heading: "Two extra layers",
      list: [
        { title: "Turn on two-step verification", body: "for email, banking and social accounts. A code from an app or a security key means a stolen password isn't enough on its own." },
        { title: "Change a password when there's a reason", body: "such as a breach notice or suspicious activity, not on a fixed schedule. Forced regular changes tend to produce weaker, predictable passwords, which is why NIST no longer recommends them." },
      ],
      after: [
        "To check a password you already use, the Password Generator includes a strength checker that estimates how long it would take to guess and flags common patterns. It works entirely in your browser. A strong, unique passphrase for your few important accounts, and a password manager for the rest, will protect you better than any set of complicated rules.",
      ],
    },
  ],
  tools: ["password-generator"],
  sources: [
    { label: "NIST SP 800-63B: Digital Identity Guidelines, Authentication and Authenticator Management", url: "https://pages.nist.gov/800-63-4/sp800-63b.html" },
    { label: "EFF: Dice-Generated Passphrases", url: "https://www.eff.org/dice" },
    { label: "EFF: New Wordlists for Random Passphrases", url: "https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases" },
  ],
};
