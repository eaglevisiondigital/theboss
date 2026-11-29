import { localDateTime, validTimezone } from "../calendar/temporal";

export type CalendarFeedEvent = {
  id: string;
  title: string;
  start_at: string;
  end_at: string;
  timezone: string;
  all_day: boolean;
  status: string;
  stamp: string;
  sequence: number;
};
export type CalendarFeed = { name: string; events: CalendarFeedEvent[] };

const encode = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
const utc = (value: string) => new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const date = (value: string, timezone: string) => localDateTime(value, timezone).slice(0, 10).replace(/-/g, "");

function fold(line: string) {
  const encoder = new TextEncoder();
  let bytes = 0;
  let result = "";
  for (const character of line) {
    const width = encoder.encode(character).length;
    if (bytes + width > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += character;
    bytes += width;
  }
  return result;
}

export function renderTeamCalendar(feed: CalendarFeed) {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BOSS//Engage Team Calendar//EN",
    "CALSCALE:GREGORIAN", "X-WR-CALNAME:" + encode(feed.name),
  ];
  for (const event of feed.events) {
    if (!/^[A-Za-z0-9:T-]{1,80}$/.test(event.id) || !validTimezone(event.timezone) ||
      ![event.start_at, event.end_at, event.stamp].every(value => Number.isFinite(Date.parse(value)))) continue;
    lines.push("BEGIN:VEVENT",
      "UID:" + event.id + "@calendar.theboss.biz",
      "DTSTAMP:" + utc(event.stamp),
      "SEQUENCE:" + Math.max(0, Math.min(2_147_483_647, Number.isSafeInteger(event.sequence) ? event.sequence : 0)),
      event.all_day ? "DTSTART;VALUE=DATE:" + date(event.start_at, event.timezone) : "DTSTART:" + utc(event.start_at),
      event.all_day ? "DTEND;VALUE=DATE:" + date(event.end_at, event.timezone) : "DTEND:" + utc(event.end_at),
      "SUMMARY:" + encode(event.title));
    if (event.status === "canceled") lines.push("STATUS:CANCELLED");
    else if (event.status === "postponed") lines.push("STATUS:TENTATIVE");
    else lines.push("STATUS:CONFIRMED");
    lines.push("END:VEVENT");
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
