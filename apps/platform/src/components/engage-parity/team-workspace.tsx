"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { localDateTime } from "@/lib/calendar/temporal";
import { teamLinks, eventLinks } from "@/lib/engage-parity/team-links";
import type { TeamEvent, TeamFile, TeamRoom } from "@/lib/engage-parity/contracts";
import { operationalSportLabel } from "@/lib/teams/operational-sports";
import { CalendarSubscription, PushSettings, TeamFileUpload, TeamForm } from "./team-actions";

type Props = {
  room: TeamRoom;
  files: TeamFile[] | null;
  forecasts: Record<string, string | null>;
  pushPublicKey: string | null;
  gearHref?: string | null;
  watchLive: ReactNode;
  showMissingWeather?: boolean;
  now: number;
};

const read = (fields: FormData, key: string) => String(fields.get(key) ?? "").trim();
const number = (fields: FormData, key: string) => read(fields, key) ? Number(read(fields, key)) : null;
const timestamp = (value: string) => new Date(value).toISOString().slice(0, 16).replace("T", " ") + " UTC";
export const eventForecastKey = (event: TeamEvent) => event.event_id + "/" + event.start_at;

function EventCard({ room, event, forecast, now, recurring, showMissingWeather }: {
  room: TeamRoom; event: TeamEvent; forecast: string | null; now: number; recurring: boolean; showMissingWeather?: boolean;
}) {
  const links = eventLinks(room, event);
  const date = localDateTime(event.start_at, event.timezone).slice(0, 10);
  // A moved single event may carry its original attendance key. Calendar then
  // uses the current date and event ID, while repeated events need the key too.
  const calendar = "/app/calendar?" + new URLSearchParams({
    scope: "team", org: room.team.organization_id, team: room.team.id, event: event.event_id,
    ...(recurring ? { occurrence: event.occurrence_key } : {}), date, tz: event.timezone,
  }).toString();
  const rsvp = "/app/attendance?" + new URLSearchParams({
    view: event.can_manage_attendance ? "staff" : "family",
    org: room.team.organization_id, team: room.team.id, event: event.event_id, occurrence: event.occurrence_key,
    from: new Date(Date.parse(event.start_at) - 86_400_000).toISOString(),
    to: new Date(Date.parse(event.end_at) + 86_400_000).toISOString(),
  }).toString();
  const scheduled = ["scheduled", "confirmed"].includes(event.status);
  const acceptingResponses = scheduled && Date.parse(event.end_at) > now;
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: event.timezone, dateStyle: "medium", ...(!event.all_day ? { timeStyle: "short" } : {}),
  }).format(new Date(event.start_at));
  return <article className="coordination-card">
    <header><div><h3>{event.title}</h3><p><time dateTime={event.start_at}>{time}</time> · {event.timezone}</p></div>
      <span className="status-pill">{event.status}</span></header>
    {event.latitude !== null && event.longitude !== null
      ? <p className="engage-weather">{forecast || "Outdoor event · forecast unavailable"}</p>
      : showMissingWeather && <p className="coordination-hint">No forecast available. Venue coordinates are missing.</p>}
    {scheduled && event.capacity !== null && <p>{event.capacity} RSVP {event.capacity === 1 ? "spot" : "spots"}{event.waitlisted !== null ? " · " + event.waitlisted + " waitlisted" : ""}</p>}
    <div className="engage-actions"><Link href={calendar}>Event details</Link>
      {(scheduled || event.status === "completed") && <Link href={rsvp}>{acceptingResponses ? "RSVP and attendance" : "Attendance"}</Link>}
      {links.volunteers && <Link href={links.volunteers}>Volunteer shifts</Link>}
    </div>
    {event.can_manage_attendance && acceptingResponses && <details className="coordination-editor">
      <summary>RSVP capacity</summary>
      <TeamForm teamId={room.team.id} label="Save capacity" build={fields => ({
        operation: "rsvp.capacity", event_id: event.event_id, occurrence_key: event.occurrence_key, capacity: number(fields, "capacity"),
      })}>
        <label className="form-field"><span>Maximum confirmed RSVPs</span>
          <input name="capacity" type="number" min="1" max="1000" defaultValue={event.capacity ?? ""} placeholder="Unlimited" /></label>
      </TeamForm>
    </details>}
    {event.can_manage_event && acceptingResponses && <details className="coordination-editor">
      <summary>Outdoor weather</summary>
      <TeamForm teamId={room.team.id} label="Save venue coordinates" build={fields => ({
        operation: "event.weather", event_id: event.event_id, latitude: number(fields, "latitude"), longitude: number(fields, "longitude"),
      })}>
        <div className="coordination-fields">
          <label className="form-field"><span>Latitude</span><input name="latitude" type="number" min="-90" max="90" step="0.0001" defaultValue={event.latitude ?? ""} /></label>
          <label className="form-field"><span>Longitude</span><input name="longitude" type="number" min="-180" max="180" step="0.0001" defaultValue={event.longitude ?? ""} /></label>
        </div>
        <p className="coordination-hint">Use US venue coordinates for National Weather Service forecasts. Clear both fields for indoor events.</p>
      </TeamForm>
    </details>}
  </article>;
}

function Polls({ room }: { room: TeamRoom }) {
  const teamId = room.team.id;
  return <>
    {room.can_manage && <details className="coordination-editor">
      <summary>Create poll</summary>
      <TeamForm teamId={teamId} label="Post poll" build={fields => ({
        operation: "poll.create", poll_id: crypto.randomUUID(), question: read(fields, "question"),
        options: read(fields, "options").split(/\r?\n/).map(option => option.trim()).filter(Boolean),
      })}>
        <label className="form-field"><span>Poll question</span><input name="question" required maxLength={200} /></label>
        <label className="form-field"><span>2–6 options, one per line</span><textarea name="options" rows={4} required maxLength={605} /></label>
      </TeamForm>
    </details>}
    {room.polls.length === 0 && <p>No team polls yet.</p>}
    {room.polls.map(poll => <article className="coordination-card" key={poll.id}>
      <h3>{poll.question}</h3>
      {poll.closed ? <p>Poll closed</p> : <TeamForm teamId={teamId} label="Vote" build={fields => ({
        operation: "poll.vote", poll_id: poll.id, option_number: number(fields, "option"),
      })}>
        <fieldset className="engage-poll">
          <legend>Choose one option</legend>
          {poll.options.map((option, index) => <label key={option.text}><input type="radio" name="option" value={index + 1} required defaultChecked={poll.vote === index + 1} /> {option.text}</label>)}
        </fieldset>
      </TeamForm>}
      <ul>{poll.options.map(option => <li key={option.text}>{option.text} · {option.votes} {option.votes === 1 ? "vote" : "votes"}</li>)}</ul>
      {room.can_manage && !poll.closed && <TeamForm teamId={teamId} label="Close poll" build={() => ({ operation: "poll.close", poll_id: poll.id })} />}
    </article>)}
  </>;
}

function TeamFiles({ teamId, files }: { teamId: string; files: TeamFile[] | null }) {
  const url = (file: TeamFile) => "/app/teams/" + teamId + "/engage/files?file=" + encodeURIComponent(file.name);
  return <>
    <h3>Team photos</h3>
    {files?.some(file => file.isPhoto) ? <ul className="engage-photos">{files.filter(file => file.isPhoto).map(file =>
      <li key={file.name}><a href={url(file)}><Image src={url(file)} alt={file.label} width={240} height={180} unoptimized /><span>{file.label}</span></a></li>
    )}</ul> : <p>{files ? "No team photos yet." : "Team photos are temporarily unavailable."}</p>}
    <h3>Shared files</h3>
    {files?.some(file => !file.isPhoto) ? <ul>{files.filter(file => !file.isPhoto).map(file =>
      <li key={file.name}><a href={url(file)}>{file.label}</a></li>
    )}</ul> : <p>{files ? "No shared files yet." : "Shared files are temporarily unavailable."}</p>}
  </>;
}

export function TeamWorkspace({ room, files, forecasts, pushPublicKey, gearHref, watchLive, now, showMissingWeather }: Props) {
  const seen = new Set<string>();
  const repeating = new Set<string>();
  for (const event of room.events) {
    if (seen.has(event.event_id)) repeating.add(event.event_id);
    seen.add(event.event_id);
  }
  const links = teamLinks(room);
  const sport = operationalSportLabel(room.team.operational_sport);
  return <div className="engage-workspace">
    <header className="engage-banner">
      {process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform"
        ? <Link href="/app/engage">← Boss Engage</Link>
        : <Link href={"/app/teams?org=" + room.team.organization_id}>← Teams</Link>}
      <h1>{room.team.name}</h1>
      {sport && <p>{sport}</p>}
      <div className="engage-actions"><Link href={links.calendar}>Calendar</Link><Link href={links.messages}>Messages</Link>
        {links.volunteers && <Link href={links.volunteers}>Volunteers</Link>}
        {gearHref && <Link href={gearHref}>Team gear</Link>}
        <a href="#team-polls">Polls</a><a href="#team-files">Photos and files</a>{watchLive}</div>
    </header>
    <div className="engage-columns">
      <section className="engage-stack" aria-labelledby="team-schedule">
        <div className="engage-actions"><h2 id="team-schedule">Team schedule</h2>
          <Link className="button button-outline button-small" href={links.calendar}>{room.can_manage ? "Manage schedule" : "Open calendar"}</Link></div>
        {room.events.length === 0 && <p>No team events in the schedule window.</p>}
        {room.events.map(event => <EventCard key={event.event_id + "/" + event.occurrence_key} room={room} event={event} now={now}
          showMissingWeather={showMissingWeather} recurring={repeating.has(event.event_id)} forecast={forecasts[eventForecastKey(event)] ?? null} />)}
      </section>
      <aside className="engage-stack">
        <section className="coordination-card"><h2>Calendar subscription</h2><CalendarSubscription teamId={room.team.id} subscribed={room.has_subscription} /></section>
        <section className="coordination-card"><h2>Schedule push</h2><PushSettings teamId={room.team.id} publicKey={pushPublicKey} />
          {room.push_records.length > 0 && <ul>{room.push_records.map((record, index) => <li key={record.created_at + "/" + index}>
            {record.event_type === "event.canceled" ? "Cancellation" : "Schedule change"} · {record.status === "sent" ? "Accepted by push provider" : record.status} · <time dateTime={record.sent_at ?? record.created_at}>{timestamp(record.sent_at ?? record.created_at)}</time>
          </li>)}</ul>}
        </section>
        <section id="team-polls" className="engage-stack"><h2>Team polls</h2><Polls room={room} /></section>
        <section id="team-files" className="coordination-card">
          <h2>Photos and files</h2>{room.can_manage && <TeamFileUpload teamId={room.team.id} />}
          <TeamFiles teamId={room.team.id} files={files} />
        </section>
      </aside>
    </div>
  </div>;
}
