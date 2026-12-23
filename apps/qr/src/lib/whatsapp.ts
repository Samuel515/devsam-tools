// Click-to-chat links, as WhatsApp describes them: https://wa.me/<number>?text=<message>, with the full
// international number and no zeros in front, brackets, dashes or plus sign (faq.whatsapp.com, "How to use click to chat").
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, validatePhoneNumberLength, type CountryCode } from "libphonenumber-js/min";

export type Country = CountryCode;
export const MOST = 1000;

let names: Intl.DisplayNames | undefined;
const nameOf = (c: string) => (names ??= new Intl.DisplayNames("en", { type: "region" })).of(c) ?? c;
export const countries = () =>
  getCountries()
    .map((c) => ({ value: c, name: nameOf(c), code: getCountryCallingCode(c) as string }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));

export type Read =
  | { ok: true; digits: string; shown: string; country: string; /** The length is right, but no operator uses numbers like it. */ odd: boolean }
  | { ok: false; why: string };

/** Reads a number the way people type it: 0803 123 4567 with a country, +234 803…, or 00234 803…. */
export function readNumber(text: string, country: Country): Read | null {
  let t = text.trim();
  if (!t) return null;
  if (/\p{L}/u.test(t)) return { ok: false, why: "Use digits only, without letters." };
  if (/^\(?00/.test(t)) t = `+${t.replace(/^\(?00/, "")}`;
  let n = parsePhoneNumberFromString(t, country);
  // "2348031234567": the country code is there, but not the plus.
  const code = getCountryCallingCode(country) as string;
  const bare = t.replace(/\D/g, "");
  if (!t.startsWith("+") && !n?.isValid() && bare.startsWith(code)) {
    const again = parsePhoneNumberFromString(`+${bare}`);
    if (again?.isValid()) n = again;
  }
  if (!n?.isPossible()) {
    const length = validatePhoneNumberLength(t, country);
    const where = t.startsWith("+") ? "that country" : nameOf(country);
    return { ok: false, why: length === "TOO_SHORT" ? `That's too short for a number in ${where}.` : length === "TOO_LONG" ? `That's too long for a number in ${where}.` : length === "INVALID_COUNTRY" ? "No country has that code. Check the digits after the plus sign." : `That doesn't look like a number in ${where}.` };
  }
  return { ok: true, digits: n.number.slice(1), shown: n.formatInternational(), country: n.country ? nameOf(n.country) : `+${n.countryCallingCode}`, odd: !n.isValid() };
}

/** Without digits, WhatsApp asks who to send the message to. Empty when there's nothing to link to. */
export function chatLink(digits: string, message: string): string {
  const text = message.trim();
  // A bracket or full stop at the end of a link gets lost in some apps, so these are written as codes too.
  const code = encodeURIComponent(text).replace(/[!'()*.]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  if (!digits && !text) return "";
  return `https://wa.me/${digits}${text ? `?text=${code}` : ""}`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A button for a website. The colours are WhatsApp-like without using its logo. */
export const buttonHtml = (link: string, label: string) =>
  `<a href="${esc(link)}" target="_blank" rel="noopener" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#0b7a4b;color:#fff;font:600 16px sans-serif;text-decoration:none">${esc(label.trim() || "Chat on WhatsApp")}</a>`;
