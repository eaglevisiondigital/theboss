import test from "node:test";
import assert from "node:assert/strict";
import { parseCalendarCommand, projectCalendarMutation, readCalendarInput } from "../src/lib/calendar/input";

const id = "80000000-0000-4000-8000-000000000001";
const split = {
  operation: "event.split_following",
  input: { event_id: id, expected_version: 7, occurrence_key: "2026-12-02T13:02:00", title: "Updated series" },
};

test("Calendar split only accepts a finite original slot and version", () => {
  assert.deepEqual(parseCalendarCommand(split), split);
  for (const change of [{ title: " " }, { occurrence_key: "2026-02-30T13:02:00" }, { expected_version: 0 }, { person_id: id }]) {
    assert.equal(parseCalendarCommand({ ...split, input: { ...split.input, ...change } }), null);
  }
});

test("Calendar follow accepts a Boolean for one event and rejects forged authority", () => {
  const operation = "event.follow";
  for (const following of [true, false]) assert.ok(parseCalendarCommand({ operation, input: { event_id: id, following } }));
  assert.equal(parseCalendarCommand({ operation, input: { event_id: id, following: "true" } }), null);
  assert.equal(parseCalendarCommand({ operation, input: { event_id: id, person_id: id, following: true } }), null);
  assert.deepEqual(projectCalendarMutation({ request_id: id, resource_type: "calendar_follow", resource_id: id, version: 1, email: "private" }),
    { request_id: id, resource_type: "calendar_follow", resource_id: id, version: 1 });
});

test("Calendar split goes through the versioned mutation path and cannot invoke a preview", async () => {
  const request = (body: object) => new Request("https://fixture.invalid", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  assert.deepEqual(await readCalendarInput(request({ command: split, request_id: id })), { command: split, request_id: id });
  assert.equal(await readCalendarInput(request({ command: split }), true), null);
});
