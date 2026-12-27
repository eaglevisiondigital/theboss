import assert from "node:assert/strict";
import test from "node:test";
import { renderTeamCalendar } from "../src/lib/engage-parity/calendar-feed";
import { allowedPushEndpoint, teamFileLabel, teamMessagesHref } from "../src/lib/engage-parity/contracts";
import { forecastPeriod } from "../src/lib/engage-parity/weather";
import { attendanceResponseOptions, attendanceStatuses } from "../src/lib/attendance/contracts";

test("EN07 Team space opens Messages for the current team with or without a sport", () => {
  const id = "22222222-2222-4222-8222-222222222222";
  const organization_id = "11111111-1111-4111-8111-111111111111";
  for (const operational_sport of [null, "swimming"] as const) {
    const href = teamMessagesHref({ id, organization_id, name: "Hawks", operational_sport });
    assert.equal(href, `/app/messages?org=${organization_id}&team=${id}`);
  }
});

test("calendar feed preserves event identity on a changed time and marks cancellations", () => {
  const data = {
    name: "Synthetic Owls",
    events: [{
      id: "fixture-game",
      title: "Practice, field A\r\nBEGIN:VALARM; " + "é".repeat(60),
      start_at: "2026-12-02T17:00:00Z",
      end_at: "2026-12-02T18:00:00Z",
      timezone: "America/Chicago",
      all_day: false,
      status: "canceled",
      stamp: "2026-11-29T15:00:00Z",
      sequence: 2,
    }],
  };
  const output = renderTeamCalendar(data);
  assert.match(output, /UID:fixture-game@calendar\.theboss\.biz/);
  assert.match(output, /DTSTART:20261202T170000Z/);
  assert.match(output, /STATUS:CANCELLED/);
  assert.match(output, /SUMMARY:Practice\\, field A\\nBEGIN:VALARM\\;/);
  assert.doesNotMatch(output, /\r\nBEGIN:VALARM/);
  assert.ok(output.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  const moved = renderTeamCalendar({ ...data, events: [{ ...data.events[0], start_at: "2026-12-02T17:30:00Z", status: "scheduled", sequence: 3 }] });
  assert.match(moved, /UID:fixture-game@calendar\.theboss\.biz/);
  assert.match(moved, /DTSTART:20261202T173000Z/);
  assert.match(moved, /SEQUENCE:3/);
});

test("all-day team events use their venue date and the exclusive end day", () => {
  const output = renderTeamCalendar({ name: "Synthetic Owls", events: [{
    id: "all-day", title: "Tournament", start_at: "2026-12-02T06:00:00Z", end_at: "2026-12-03T06:00:00Z",
    timezone: "America/Chicago", all_day: true, status: "scheduled", stamp: "2026-11-29T15:00:00Z", sequence: 1,
  }] });
  assert.match(output, /DTSTART;VALUE=DATE:20261202/);
  assert.match(output, /DTEND;VALUE=DATE:20261203/);
});

test("outdoor event weather matches the event time and omits out-of-range forecasts", () => {
  const fixture = { properties: { periods: [
    { startTime: "2026-12-02T17:00:00-06:00", endTime: "2026-12-02T18:00:00-06:00", shortForecast: "Clear", temperature: 58, temperatureUnit: "F" },
    { startTime: "2026-12-02T18:00:00-06:00", endTime: "2026-12-02T19:00:00-06:00", shortForecast: "Chance of rain", temperature: 54, temperatureUnit: "F" },
  ] } };
  assert.equal(forecastPeriod(fixture, "2026-12-03T00:00:00Z"), "Chance of rain · 54°F");
  assert.equal(forecastPeriod(fixture, "2026-12-04T00:00:00Z"), null);
});

test("browser push endpoints require an exact supported HTTPS provider hostname", () => {
  assert.equal(allowedPushEndpoint("https://fcm.googleapis.com/fcm/send/fixture"), true);
  assert.equal(allowedPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/fixture"), true);
  assert.equal(allowedPushEndpoint("https://web.push.apple.com/QExample"), true);
  for (const candidate of [
    "https://fcm.googleapis.com.attacker.invalid/fcm/send/a",
    "https://fcm.googleapis.com@127.0.0.1/secret",
    "https://fcm.googleapis.com:8000/fcm/send/a",
    "http://fcm.googleapis.com/fcm/send/a",
  ]) assert.equal(allowedPushEndpoint(candidate), false);
});

test("waitlisted is a server-assigned response and file paths stay in the team namespace", () => {
  assert.ok(attendanceStatuses.includes("waitlisted"));
  assert.equal(attendanceResponseOptions.some(option => String(option) === "waitlisted"), false);
  assert.equal(teamFileLabel("00000000-0000-0000-0000-000000000001_club.png"), "club.png");
  for (const name of ["../club.png", "room/club.png", "00000000-0000-0000-0000-000000000001_other/club.png"]) {
    assert.equal(teamFileLabel(name), null);
  }
});
