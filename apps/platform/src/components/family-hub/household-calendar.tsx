import Link from "next/link";
import { addDays, displayDays, formatDate, formatTime, localDateTime } from "@/lib/calendar/temporal";
import type { FamilyHubData, FamilyOccurrence } from "@/lib/family-hub/input";

function eventHref(event: FamilyOccurrence) {
  const params = new URLSearchParams({
    date: localDateTime(event.start_at, event.timezone).slice(0, 10),
    tz: event.timezone,
    event: event.event_id,
    occurrence: event.occurrence_key,
  });
  return `/app/calendar?${params}`;
}

export function HouseholdCalendar({ data, date, org, child, previewSurface }: {
  data: FamilyHubData; date: string; org?: string; child?: string; previewSurface?: string;
}) {
  const preview = previewSurface === "platform";
  const household = data.households.find(item => item.id === data.household_id);
  const days = displayDays(date, "week");
  const firstDay = days[0];
  const lastDay = days[days.length - 1];
  const weekHref = (day: string) => {
    const params = new URLSearchParams({ date: day, ...(household ? { household: household.id } : {}), ...(org ? { org } : {}) });
    // Keep the selected dependent across weeks, but never across a household change.
    if (preview && child) params.set("child", child);
    return `/app/families?${params}`;
  };

  if (data.restricted || data.unavailable) return (
    <section className="admin-section" aria-labelledby="household-calendar-heading">
      <h2 id="household-calendar-heading">Household calendar</h2>
      <p role="status">{data.restricted ? "This household is unavailable." : "The household calendar is temporarily unavailable."}</p>
      {data.restricted && <Link href="/app/families">Return to your households</Link>}
    </section>
  );
  if (!household) return (
    <section className="admin-section" aria-labelledby="household-calendar-heading">
      <h2 id="household-calendar-heading">Household calendar</h2>
      <p>No active household is linked to your account.</p>
    </section>
  );

  // Multiple audience paths can refer to one event occurrence. Keep recurrences distinct.
  const occurrences = preview
    ? Array.from(new Map(data.occurrences.map(row => [`${row.event_id}:${row.occurrence_key}`, row])).values())
    : data.occurrences;

  return (
    <section className="admin-section" aria-labelledby="household-calendar-heading">
      <h2 id="household-calendar-heading">{household.name} calendar</h2>
      {data.households.length > 1 && (
        <form action="/app/families" method="get" className="bucks-form" aria-label="Select a household">
          <input type="hidden" name="date" value={date} />
          {org && <input type="hidden" name="org" value={org} />}
          <label>Household
            <select name="household" defaultValue={household.id}>
              {data.households.map((item, index) => <option key={item.id} value={item.id}>
                {item.name}{data.households.filter(other => other.name === item.name).length > 1 ? ` (${index + 1})` : ""}
              </option>)}
            </select>
          </label>
          <button type="submit" className="button button-outline">View household</button>
        </form>
      )}
      <nav aria-label="Household calendar weeks" className="bucks-tabs">
        <Link href={weekHref(addDays(date, -7))}>Previous week</Link>
        <Link href={weekHref(addDays(date, 7))}>Next week</Link>
      </nav>
      <h3>{formatDate(firstDay)} to {formatDate(lastDay)}</h3>
      {occurrences.length === 0 ? <p>No scheduled events this week.</p> : (
        <>
          <p>Times shown in UTC.</p>
          <ul className="bucks-activity">
            {occurrences.map(event => (
              <li key={`${event.event_id}:${event.occurrence_key}`}>
                <Link href={eventHref(event)}>{event.title}</Link>
                <div><time dateTime={event.start_at}>{formatDate(event.start_at.slice(0, 10))}{event.all_day ? " · All day" : ` · ${formatTime(event.start_at, "UTC")}`}</time>
                {["canceled", "postponed"].includes(event.status) && ` · ${event.status === "canceled" ? "Canceled" : "Postponed"}`}</div>
              </li>
            ))}
          </ul>
        </>
      )}
      {data.limited && <p role="status">Showing the first 500 occurrences this week.</p>}
    </section>
  );
}
