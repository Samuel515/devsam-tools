// Calendar files (iCalendar, RFC 5545) that Google Calendar, Outlook and Apple Calendar can open.

/** A moment, for DTSTART and DTEND. */
export const icsUtc = (at: number) => new Date(at).toISOString().replace(/[-:]|\.\d+/g, "");

export type CalendarEvent = {
  title: string;
  /** From icsUtc, or "20270131T090000" for the same clock time in every zone. */
  start: string;
  end: string;
  notes?: string;
};

const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[;,]/g, "\\$&");

/** Lines can be 75 bytes at most. Longer ones go on after a line break and a space. */
function fold(line: string): string {
  const size = new TextEncoder();
  let out = "", used = 0;
  for (const c of line) {
    const n = size.encode(c).length;
    if (used + n > 75) {
      out += "\r\n ";
      used = 1;
    }
    out += c;
    used += n;
  }
  return out;
}

export function ics(e: CalendarEvent, now: number, id: string): string {
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//devsamtools.com//EN",
      "BEGIN:VEVENT",
      `UID:${id}@devsamtools.com`,
      `DTSTAMP:${icsUtc(now)}`,
      `DTSTART:${e.start}`,
      `DTEND:${e.end}`,
      `SUMMARY:${escape(e.title)}`,
      ...(e.notes ? [`DESCRIPTION:${escape(e.notes)}`] : []),
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
