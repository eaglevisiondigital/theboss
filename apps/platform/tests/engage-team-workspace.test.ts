import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { EngageHub } from "../src/components/engage-parity/team-chooser";
import { TeamWorkspace } from "../src/components/engage-parity/team-workspace";
import { parseAttendanceQuery } from "../src/lib/attendance/input";
import { parseSelection } from "../src/lib/calendar/temporal";
import { parseCommunicationQuery } from "../src/lib/communications/input";
import type { TeamEvent, TeamRoom } from "../src/lib/engage-parity/contracts";
import { listRoomFiles } from "../src/lib/engage-parity/files";
import { getOutdoorForecasts } from "../src/lib/engage-parity/weather";
import { teamVideoLabel } from "../src/lib/engage-video/team-link";

const router: AppRouterInstance = {
  back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {}, bfcacheId: "engage-room",
};
const org = "00000000-0000-4000-8000-000000000001";
const team = { id: "00000000-0000-4000-8000-000000000002", name: "Owls", organization_id: org };
const event: TeamEvent = {
  event_id: "00000000-0000-4000-8000-000000000003", occurrence_key: "2026-12-20T13:00:00",
  title: "Practice", start_at: "2026-12-20T18:00:00Z", end_at: "2026-12-20T19:00:00Z",
  timezone: "America/Chicago", all_day: false, status: "scheduled", capacity: 1, waitlisted: 1,
  can_manage_attendance: true, can_manage_event: false, latitude: null, longitude: null,
};
function room(overrides: Partial<TeamRoom> = {}, now = Date.parse("2026-12-18T15:00:00Z"), showMissingWeather = false) {
  const data: TeamRoom = {
    team, events: [], can_manage: false, polls: [], push_records: [], has_subscription: false, ...overrides,
  };
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, createElement(TeamWorkspace, {
    room: data, showMissingWeather, files: null, pushPublicKey: null, watchLive: null, forecasts: {}, now,
  })));
}
function links(html: string, path: string) {
  return Array.from(html.matchAll(/href="([^"]+)"/g), match => new URL(match[1].replaceAll("&amp;", "&"), "https://example.invalid"))
    .filter(link => link.pathname === path).map(link => Object.fromEntries(link.searchParams));
}

test("the Engage hub offers a single authorized space and never fabricates one", () => {
  const empty = renderToStaticMarkup(createElement(EngageHub, { teams: [] }));
  assert.match(empty, /No team spaces/);
  assert.doesNotMatch(empty, /\/engage"/);
  const single = renderToStaticMarkup(createElement(EngageHub, { teams: [team] }));
  assert.equal(links(single, "/app/teams/" + team.id + "/engage").length, 1);
});

test("classified and unclassified rooms open Messages with the authorized team and organization", () => {
  for (const operational_sport of [undefined, null, "swimming", "track_and_field", "cheerleading"] as const) {
    const html = room({ team: { ...team, operational_sport } });
    const inbox = links(html, "/app/messages");
    assert.equal(inbox.length, 1);
    assert.deepEqual(parseCommunicationQuery(inbox[0], "messages"), {
      view: "messages", organization_id: org, team_id: team.id,
    });
    assert.doesNotMatch(html, /\/app\/communications/);
  }
});

test("Engage attendance targets the projected permission and the selected occurrence", () => {
  for (const staff of [false, true]) {
    const html = room({ events: [{ ...event, can_manage_attendance: staff }] });
    const link = parseAttendanceQuery(links(html, "/app/attendance")[0]);
    assert.equal(link?.view, staff ? "staff" : "family");
    assert.equal(link?.event_id, event.event_id);
    assert.equal(link?.organization_id, org);
    assert.equal(link?.team_id, team.id);
    assert.equal(link?.occurrence_key, event.occurrence_key);
    assert.equal(html.includes("Save capacity"), staff);
  }
});

test("closed events have no capacity editor and cancellations have no RSVP action", () => {
  const ended = room({ events: [event] }, Date.parse(event.end_at));
  assert.doesNotMatch(ended, /Save capacity|RSVP and attendance/);
  assert.equal(links(ended, "/app/attendance").length, 1);
  const canceled = room({ events: [{ ...event, status: "canceled" }] });
  assert.doesNotMatch(canceled, /Save capacity|\/app\/attendance/);
});

test("two occurrences on the same local date keep their own keys and rescheduled date", () => {
  const moved = { ...event, start_at: "2026-12-21T01:00:00Z", end_at: "2026-12-21T02:00:00Z", occurrence_key: "2026-12-19T12:00:00" };
  const calendar = links(room({ events: [event, moved] }), "/app/calendar").filter(link => link.event);
  assert.deepEqual(calendar.map(link => link.occurrence), [event.occurrence_key, moved.occurrence_key]);
  for (const query of calendar) {
    const selection = parseSelection(query);
    assert.equal(selection.invalid, false);
    assert.equal(selection.date, "2026-12-20");
    assert.equal(selection.query.team_id, team.id);
  }
});

test("a moved single event uses its calendar date while attendance keeps its original key", () => {
  const html = room({ events: [event] });
  const link = links(html, "/app/calendar").find(link => link.event);
  assert.equal(link?.event, event.event_id);
  assert.equal(link?.date, "2026-12-20");
  assert.equal(link?.occurrence, undefined);
  assert.equal(links(html, "/app/attendance")[0].occurrence, event.occurrence_key);
});

test("an unavailable file listing leaves the schedule and polls usable", async () => {
  assert.equal(await listRoomFiles(async () => { throw new Error("offline"); }), null);
  assert.equal(await listRoomFiles(async () => ({ data: null, error: { code: "503" } })), null);
  const html = room({ events: [event] });
  assert.match(html, /temporarily unavailable/);
  assert.match(html, /Practice/);
  assert.match(html, /Team polls/);
  const files = await listRoomFiles(async () => ({ error: null, data: [
    { id: team.id, name: team.id + "_practice.png", metadata: { mimetype: "image/png" } },
    { id: team.id, name: "../practice.png", metadata: { mimetype: "image/png" } },
    { id: org, name: org + "_other.zip", metadata: { mimetype: "application/zip" } },
  ] }));
  assert.deepEqual(files?.map(file => file.label), ["practice.png"]);
});

test("invalid venue coordinates never issue a forecast request", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  for (const [lat, lon] of [[NaN, 0], [91, 0], [0, NaN], [0, -181]]) {
    assert.equal((await getOutdoorForecasts(lat, lon, [event.start_at])).get(event.start_at), null);
  }
  assert.equal(network.mock.callCount(), 0);
});

test("only authorized viewers see an archive after live coverage ends", () => {
  const archive = { games: [{ videoId: "OwnedVideo1" }] };
  const viewer = { canManage: false, source: null };
  assert.equal(teamVideoLabel(null, archive), null);
  assert.equal(teamVideoLabel(viewer, null), null);
  assert.equal(teamVideoLabel(viewer, { games: [{ videoId: null }] }), null);
  assert.equal(teamVideoLabel(viewer, archive), "Game archives");
  assert.equal(teamVideoLabel({ ...viewer, source: {} }, archive), "Watch Live");
});

test("staging distinguishes absent venue coordinates from a failed forecast", () => {
  const missing = room({ events: [event] }, undefined, true);
  assert.match(missing, /No forecast available. Venue coordinates are missing/);
  assert.doesNotMatch(missing, /Outdoor event · forecast unavailable/);
  const unavailable = room({ events: [{ ...event, latitude: 20, longitude: -75 }] }, undefined, true);
  assert.match(unavailable, /Outdoor event · forecast unavailable/);
  assert.doesNotMatch(unavailable, /Venue coordinates are missing/);
  assert.doesNotMatch(room({ events: [event] }), /Venue coordinates are missing/);
});
