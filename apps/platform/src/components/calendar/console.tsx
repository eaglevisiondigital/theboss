"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { CalendarData, CalendarDisplay, CalendarSelection, Occurrence } from "@/lib/calendar/contracts";
import { addDays, displayDays, formatDate, formatTime, groupOccurrences, localDateTime, moveDate, occurrenceOnDate } from "@/lib/calendar/temporal";
import { EventEditor } from "./event-editor";
import { CalendarActionForm, CalendarField, formNullable, formText } from "./action-form";
import { CalendarManagement } from "./management";
import { coordinationHref } from "@/components/coordination/presentation";
import type { CalendarGameLink } from "@/lib/games/contracts";
import { gameHref } from "@/components/games/presentation";

function Filter({ label, name, selected, rows }: { label: string; name: string; selected?: string; rows: { id: string; name: string }[] }) {
  return <label className="form-field"><span>{label}</span><select name={name} defaultValue={selected ?? ""}><option value="">All {label.toLowerCase()}</option>{rows.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>;
}
const eventKey = (event: Occurrence) => `${event.event_id}:${event.occurrence_key}`;
export function CalendarConsole({ data, selection, initialEventId, initialOccurrenceKey, volunteerOrganizationId, gameLinks = [] }: { data: CalendarData; selection: CalendarSelection; initialEventId?: string; initialOccurrenceKey?: string; volunteerOrganizationId?: string | null; gameLinks?: CalendarGameLink[] }) {
  const searchParams = useSearchParams();
  const follows = new Set(data.followed_event_ids ?? []);
  const followingOnly = searchParams.get("following") === "1";
  const occurrences = followingOnly ? data.occurrences.filter(event => follows.has(event.event_id)) : data.occurrences;
  const [selectedKey,setSelectedKey] = useState<string | null>(() => {
    const linked = !selection.invalid && occurrences.find(occurrence => occurrence.event_id === initialEventId && (initialOccurrenceKey === undefined || occurrence.occurrence_key === initialOccurrenceKey) && occurrenceOnDate(occurrence, selection.date, selection.timezone));
    return linked ? eventKey(linked) : null;
  });
  const selected = occurrences.find(occurrence => eventKey(occurrence) === selectedKey);
  const linkedGame = selected ? gameLinks.find(game => game.event_id === selected.event_id && (game.occurrence_mode === "single" || game.occurrence_key === selected.occurrence_key)) : undefined;
  const selectedVenue = selected ? data.venues.find(venue => venue.id === selected.venue_id) : undefined;
  const venueAddress = selectedVenue ? [selectedVenue.address_line1,selectedVenue.address_line2,selectedVenue.city,selectedVenue.region,selectedVenue.postal_code,selectedVenue.country_code].filter(Boolean).join(", ") : "";
  const detailHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (selectedKey) { detailHeading.current?.scrollIntoView({ block: "start" }); detailHeading.current?.focus({ preventScroll: true }); } },[selectedKey]);
  const timezone = selection.timezone; const rangeFirst = localDateTime(selection.query.from,timezone).slice(0,10); const rangeLast = localDateTime(Date.parse(selection.query.to)-1,timezone).slice(0,10);
  const days = searchParams.get("from") || searchParams.get("to") ? Array.from({ length: Math.min(93,Math.floor((Date.parse(`${rangeLast}T12:00:00Z`)-Date.parse(`${rangeFirst}T12:00:00Z`))/86_400_000)+1) },(_,index) => addDays(rangeFirst,index)) : displayDays(selection.date,selection.display);
  const grouped = groupOccurrences(occurrences,days,timezone);
  const selectedOrg = selection.query.organization_id;
  const href = (changes: Record<string,string>) => { const next = new URLSearchParams(searchParams.toString()); for (const [key,value] of Object.entries(changes)) { if (value) next.set(key,value); else next.delete(key); } return `/app/calendar?${next.toString()}`; };
  function eventButton(occurrence: Occurrence) {
    return <button type="button" key={eventKey(occurrence)} className={`calendar-event calendar-event-${occurrence.status}`} aria-pressed={selectedKey === eventKey(occurrence)} onClick={() => setSelectedKey(eventKey(occurrence))}>
      <span className="calendar-event-time">{occurrence.all_day ? "All day" : formatTime(occurrence.start_at,timezone)}</span><strong>{occurrence.title}</strong>
      <span className="calendar-event-targets">{occurrence.targets.map(target => target.label).join(" · ")}</span>
      <span className="calendar-event-status">{occurrence.status}{occurrence.is_exception ? " · Changed occurrence" : ""}</span>
    </button>;
  }
  function agenda(className: string) {
    return <div className={className}>{days.map(date => { const events = grouped.get(date) ?? []; return <section className="calendar-agenda-day" key={date}><h3>{formatDate(date)}</h3>{events.length ? <div className="calendar-agenda-events">{events.map(eventButton)}</div> : <p className="calendar-helper">No events scheduled.</p>}</section>; })}</div>;
  }
  return <div className="calendar-console">
    <header className="calendar-heading"><div><p className="eyebrow">Your Boss schedule</p><h1>Calendar</h1><p>Team schedules, organization events and your family in one place.</p></div><span className="calendar-zone">Display times · {timezone}</span></header>
    {data.unavailable || selection.invalid ? <div role="alert" className="calendar-notice">{selection.invalid ? "Review the calendar filters and date range. Dates must span no more than 93 days." : "The calendar is temporarily unavailable. Your access and schedule have not changed."}</div> : null}
    {data.options_limited && <p className="calendar-notice">Organization choices are limited. Choose a specific organization to refine the calendar.</p>}
    <details className="calendar-filter-panel"><summary>Filter your calendar</summary><form method="get" action="/app/calendar" className="calendar-form"><input type="hidden" name="view" value={selection.display} /><input type="hidden" name="date" value={selection.date} /><div className="calendar-fields">
      <label className="form-field"><span>Schedule</span><select name="scope" defaultValue={selection.query.view}><option value="personal">Personal and family</option><option value="organization">Organization</option><option value="team">Team</option></select></label>
      <Filter label="Organizations" name="org" selected={selectedOrg} rows={data.organizations} />
      <Filter label="Units" name="unit" selected={selection.query.unit_id} rows={data.units.filter(row => !selectedOrg || row.organization_id === selectedOrg)} />
      <Filter label="Teams" name="team" selected={selection.query.team_id} rows={data.teams.filter(row => !selectedOrg || row.organization_id === selectedOrg)} />
      <Filter label="Seasons" name="season" selected={selection.query.season_id} rows={data.seasons.filter(row => !selectedOrg || row.organization_id === selectedOrg)} />
      <Filter label="Children" name="child" selected={selection.query.child_id} rows={data.children} />
      <Filter label="Event types" name="type" selected={selection.query.event_type_key} rows={data.event_types.map(row => ({ id: row.key,name: row.name }))} />
      <Filter label="Venues" name="venue" selected={selection.query.location_id} rows={data.venues.filter(row => !selectedOrg || row.organization_id === selectedOrg)} />
      <label className="form-field"><span>From (optional)</span><input name="from" type="date" defaultValue={searchParams.get("from") ?? ""} /></label><label className="form-field"><span>Through (optional)</span><input name="to" type="date" defaultValue={searchParams.get("to") ?? ""} /></label>
      <label className="form-field"><span>Display timezone</span><input name="tz" defaultValue={timezone} required placeholder="America/Chicago" /></label>
    </div><div className="calendar-form-footer"><button type="submit" className="button button-primary">Apply filters</button><Link className="button button-outline" href="/app/calendar">Reset</Link></div></form></details>
    <nav className="calendar-toolbar" aria-label="Calendar views"><div className="calendar-view-tabs">{(["month", "week", "day", "agenda"] as CalendarDisplay[]).map(view => <Link className="calendar-tab" key={view} href={href({ view,from: "",to: "" })} aria-current={view === selection.display ? "page" : undefined}>{view[0].toUpperCase()+view.slice(1)}</Link>)}</div><div className="calendar-date-nav calendar-desktop"><Link className="button button-outline" href={href({ date: moveDate(selection.date,selection.display,-1),from: "",to: "" })} aria-label={`Previous ${selection.display === "agenda" ? "two weeks" : selection.display}`}>Previous</Link><strong>{formatDate(selection.date)}</strong><Link className="button button-outline" href={href({ date: moveDate(selection.date,selection.display,1),from: "",to: "" })} aria-label={`Next ${selection.display === "agenda" ? "two weeks" : selection.display}`}>Next</Link></div><div className="calendar-date-nav calendar-mobile"><Link className="button button-outline" href={href({ date: addDays(selection.date,-1),view: "day",from: "",to: "" })} aria-label="Previous day">Previous day</Link><Link className="button button-outline" href={href({ date: addDays(selection.date,1),view: "day",from: "",to: "" })} aria-label="Next day">Next day</Link></div></nav>
    <div className="calendar-jump"><Link className="button button-outline" href={href({ following: followingOnly ? "" : "1", event: "", occurrence: "" })} aria-current={followingOnly ? "page" : undefined}>{followingOnly ? "Show all events" : "Following"}</Link><Link className="button button-outline" href={href({ date: "",from: "",to: "" })}>Today</Link><form action="/app/calendar" method="get">{["view", "scope", "org", "unit", "team", "season", "child", "type", "venue", "tz"].map(key => searchParams.get(key) ? <input key={key} type="hidden" name={key} value={searchParams.get(key)!} /> : null)}<label className="form-field"><span>Jump to date</span><input type="date" name="date" defaultValue={selection.date} required /></label><button className="button button-outline" type="submit">Go</button></form></div>
    <p className="calendar-helper calendar-range">{formatDate(rangeFirst)} through {formatDate(rangeLast)} · {timezone}</p>
    <div className="calendar-content">
      {!data.unavailable && !selection.invalid && <><div className={`calendar-desktop calendar-display-${selection.display}`}>{selection.display === "agenda" ? agenda("calendar-agenda") : <div className={`calendar-grid calendar-grid-${selection.display}`} aria-label={`${selection.display} schedule`}>{days.map(date => <section className={`calendar-grid-day${date.slice(0,7) !== selection.date.slice(0,7) && selection.display === "month" ? " calendar-other-month" : ""}`} key={date}><h3><Link href={href({ view: "day",date,from: "",to: "" })}>{selection.display === "month" ? Number(date.slice(8,10)) : formatDate(date)}</Link></h3>{(grouped.get(date) ?? []).map(eventButton)}</section>)}</div>}</div>{agenda("calendar-mobile calendar-agenda")}
      {occurrences.length === 0 && <div className="calendar-notice">{followingOnly ? "No followed events match this range and your filters." : "No events match this range and your filters. Select an organization to view scheduling controls when you have access."}</div>}</>}
    </div>
    {selected && <section className="calendar-detail" aria-label="Event details"><div className="calendar-detail-heading"><h2 tabIndex={-1} ref={detailHeading}>{selected.title}</h2><button className="button button-outline" type="button" onClick={() => setSelectedKey(null)}>Close details</button></div><p className="calendar-event-targets">{selected.targets.map(target => target.label).join(" · ")}</p><dl className="calendar-detail-facts"><div><dt>When</dt><dd>{formatDate(localDateTime(selected.start_at,selected.timezone).slice(0,10))} · {selected.all_day ? "All day" : formatTime(selected.start_at,selected.timezone)} to {formatDate(localDateTime(Date.parse(selected.end_at)-(selected.all_day ? 1 : 0),selected.timezone).slice(0,10))} {selected.all_day ? "" : formatTime(selected.end_at,selected.timezone)} ({selected.timezone})</dd></div>{selected.arrival_at && <div><dt>Arrival</dt><dd>{formatTime(selected.arrival_at,selected.timezone)}</dd></div>}<div><dt>Status</dt><dd>{selected.status}{selected.is_exception ? " · Changed occurrence" : ""}</dd></div><div><dt>Access</dt><dd>{selected.visibility} · {selected.publication_state}</dd></div><div><dt>Venue</dt><dd>{selectedVenue?.name ?? "No venue listed"}{selected.resource_id ? ` · ${data.resources.find(resource => resource.id === selected.resource_id)?.name ?? "Resource"}` : ""}</dd></div>{venueAddress && <div><dt>Venue address</dt><dd>{venueAddress}</dd></div>}<div><dt>RSVP</dt><dd>{selected.rsvp_mode.replaceAll("_"," ")}</dd></div>{selected.game && <div><dt>Game</dt><dd>{selected.game.external_opponent_name ?? data.teams.find(team => team.id === selected.game?.opponent_team_id)?.name ?? "Opponent to be confirmed"} · {selected.game.home_away} · {selected.game.game_status}</dd></div>}</dl>{selectedVenue?.instructions && <p className="calendar-event-copy"><strong>Venue instructions: </strong>{selectedVenue.instructions}</p>}{selected.description && <p className="calendar-event-copy">{selected.description}</p>}{selected.instructions && <p className="calendar-event-copy"><strong>Instructions: </strong>{selected.instructions}</p>}{selected.recurrence && <p className="calendar-helper">Repeats {selected.recurrence.frequency} every {selected.recurrence.interval}. {selected.recurrence.count ? `${selected.recurrence.count} occurrences.` : `Ends ${selected.recurrence.until}.`}</p>}
      {linkedGame && <div className="game-calendar-summary"><strong>{linkedGame.primary.label} {linkedGame.status === "final" ? linkedGame.primary.final_score ?? linkedGame.primary.score : linkedGame.primary.score} · {linkedGame.opponent.label} {linkedGame.status === "final" ? linkedGame.opponent.final_score ?? linkedGame.opponent.score : linkedGame.opponent.score}</strong><span>{linkedGame.status}</span><Link className="button button-outline button-small" href={gameHref({ organization_id: linkedGame.organization_id, game_id: linkedGame.id, view: selection.query.view === "personal" ? "family" : "all" })}>Open Game Center</Link></div>}
      {(data.features.attendance || selected.organization_id === volunteerOrganizationId) && <div className="coordination-calendar-actions">{data.features.attendance && <Link className="button button-outline button-small" href={coordinationHref("attendance", { view: "family", organization_id: selected.organization_id, event_id: selected.event_id, occurrence_key: selected.occurrence_key, from: selection.query.from, to: selection.query.to })}>Attendance and RSVP</Link>}{selected.organization_id === volunteerOrganizationId && <Link className="button button-outline button-small" href={coordinationHref("volunteers", { view: "upcoming", organization_id: selected.organization_id, event_id: selected.event_id, from: selection.query.from, to: selection.query.to })}>Volunteer needs</Link>}</div>}
      {data.followed_event_ids && !["draft", "archived"].includes(selected.status) && <CalendarActionForm
        key={`follow:${eventKey(selected)}`}
        label={follows.has(selected.event_id) ? "Unfollow" : selected.recurrence ? "Follow series" : "Follow event"}
        build={() => ({ operation: "event.follow", input: { event_id: selected.event_id, following: !follows.has(selected.event_id) } })}
      >{null}</CalendarActionForm>}
      {selected.capabilities.manage && selected.recurrence && selected.series_start_at &&
        selected.occurrence_key > localDateTime(selected.series_start_at, selected.timezone) &&
        (selected.publication_state !== "published" || selected.capabilities.publish) &&
        <details className="calendar-editor">
          <summary>Split this and following occurrences</summary>
          <p>The earlier occurrences keep their original schedule. Edit the new series to change its future times or other settings.</p>
          <CalendarActionForm key={`split:${eventKey(selected)}:${selected.version}`} label="Split series" build={form => ({
            operation: "event.split_following", input: { event_id: selected.event_id, expected_version: selected.version,
              occurrence_key: selected.occurrence_key, title: formText(form,"title"), instructions: formNullable(form,"instructions") },
          })}>
            <CalendarField label="Title for the new series" name="title" value={selected.series_title ?? selected.title} required />
            <label className="form-field"><span>New series instructions</span><textarea name="instructions" maxLength={4000} defaultValue={selected.series_instructions ?? ""} /></label>
          </CalendarActionForm>
        </details>}
      {selected.capabilities.manage && <><details className="calendar-editor"><summary>{selected.recurrence ? "Edit series, cancel or archive" : "Edit event, cancel or archive"}</summary><EventEditor key={`series:${eventKey(selected)}:${selected.version}`} data={data} date={selection.date} occurrence={selected} /></details>{selected.recurrence && <details className="calendar-editor"><summary>Edit, cancel or reschedule this occurrence</summary><EventEditor key={`single:${eventKey(selected)}:${selected.version}`} data={data} date={selection.date} occurrence={selected} single /></details>}</>}
    </section>}
    {data.capabilities.create && selectedOrg && <details className="calendar-editor"><summary>Create an event</summary><EventEditor key={`create:${selectedOrg}`} data={data} date={selection.date} organizationId={selectedOrg} /></details>}
    {selectedOrg && <CalendarManagement data={data} organizationId={selectedOrg} />}
  </div>;
}
