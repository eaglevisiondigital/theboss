import assert from "node:assert/strict";
import test from "node:test";
import { parseAttendanceQuery } from "../src/lib/attendance/input";
import { parseSelection } from "../src/lib/calendar/temporal";
import { parseCommunicationQuery } from "../src/lib/communications/input";
import type { TeamEvent } from "../src/lib/engage-parity/contracts";
import { eventLinks, teamLinks } from "../src/lib/engage-parity/team-links";
import { parseVolunteerQuery } from "../src/lib/volunteers/input";

const team = {
  id: "00000000-0000-4000-8000-000000000001",
  organization_id: "00000000-0000-4000-8000-000000000002",
  name: "Calvary basketball (synthetic)",
};
const event: TeamEvent = {
  event_id: "00000000-0000-4000-8000-000000000003",
  occurrence_key: "2026-12-27T18:00:00", title: "Open practice",
  start_at: "2026-12-30T01:00:00Z", end_at: "2026-12-30T02:00:00Z",
  timezone: "America/Chicago", all_day: false, status: "scheduled",
  capacity: null, waitlisted: null, can_manage_attendance: false,
  can_manage_event: false, latitude: null, longitude: null,
};

function params(path: string, expected: string) {
  const url = new URL(path, "https://engage.example.invalid");
  assert.equal(url.pathname, expected);
  return Object.fromEntries(url.searchParams);
}

test("every Engage team opens its own messages and calendar with or without a sport label", () => {
  for (const operational_sport of [null, "swimming"] as const) {
    const links = teamLinks({ team: { ...team, operational_sport } });
    assert.deepEqual(parseCommunicationQuery(params(links.messages, "/app/messages"), "messages"), {
      view: "messages", team_id: team.id, organization_id: team.organization_id,
    });
    const { query, invalid } = parseSelection(params(links.calendar, "/app/calendar"));
    assert.equal(invalid, false);
    assert.equal(query.view, "team");
    assert.equal(query.team_id, team.id);
    assert.equal(query.organization_id, team.organization_id);
  }
});

test("a moved practice opens the current venue date and the original RSVP record", () => {
  const links = eventLinks({ team }, event);
  const calendar = params(links.calendar, "/app/calendar");
  const selection = parseSelection(calendar);
  assert.equal(selection.invalid, false);
  assert.equal(selection.date, "2026-12-29");
  assert.equal(selection.timezone, event.timezone);
  assert.equal(calendar.event, event.event_id);
  const rsvp = parseAttendanceQuery(params(links.attendance, "/app/attendance"));
  assert.equal(rsvp?.occurrence_key, event.occurrence_key);
  assert.equal(rsvp?.event_id, event.event_id);
  assert.equal(rsvp?.organization_id, team.organization_id);
  assert.equal(rsvp?.team_id, team.id);
});

test("volunteer links require a positive room grant and keep the event window", () => {
  assert.equal(teamLinks({ team }).volunteers, null);
  assert.equal(eventLinks({ team, show_volunteers: false }, event).volunteers, null);
  const room = { team, show_volunteers: true };
  const overview = teamLinks(room).volunteers;
  const shift = eventLinks(room, event).volunteers;
  assert.ok(overview && shift);
  const listing = parseVolunteerQuery(params(overview, "/app/volunteers"));
  assert.equal(listing?.team_id, team.id);
  assert.equal(listing?.event_id, undefined);
  assert.deepEqual(parseVolunteerQuery(params(shift, "/app/volunteers")), {
    view: "upcoming", organization_id: team.organization_id, team_id: team.id, event_id: event.event_id,
    from: "2026-12-29T01:00:00.000Z", to: "2026-12-31T02:00:00.000Z",
  });
});
