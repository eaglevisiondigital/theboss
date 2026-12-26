import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { readIntakeCommand } from "../src/lib/intake/command";

const organizationId = randomUUID(), requestId = randomUUID(), id = randomUUID();
const base = { organizationId, requestId };
const control = { ...base, id, version: "1" };
function post(fields: Record<string, string>, suffix = "") {
  return new Request("https://app.example.invalid", { method: "POST",
    body: new URLSearchParams(fields).toString() + suffix,
    headers: { "content-type": "application/x-www-form-urlencoded" } });
}

test("intake only forwards a validated create with opaque organization and retry IDs", async () => {
  const fields = { ...base, orgType: "school_team", name: "Runners", why: "Track meet",
    endsOn: new Date(Date.now() + 86400000).toISOString().slice(0, 10), purpose: "designated",
    goal: "2400", roster: "Taylor\nPat", support: "10,50", board: "on", count: "12", step: "5" };
  assert.deepEqual(await readIntakeCommand(post(fields), "create"), {
    action: "create", organization_id: organizationId, request_id: requestId,
    intake: { orgType: "school_team", name: "Runners", why: "Track meet", endsOn: fields.endsOn,
      purpose: "designated", photo: null, youtube: [], goal: 2400, roster: ["Taylor", "Pat"],
      support: [10, 50], board: { enabled: true, count: 12, step: 5 } },
  });
  for (const extra of ["&name=Other", "&status=active", "&organizationId=" + id, "&personalCash=true"]) {
    assert.equal(await readIntakeCommand(post(fields, extra), "create"), null);
  }
  assert.equal(await readIntakeCommand(post({ ...fields, requestId: "123" }), "create"), null);
});

test("coordinator controls are finite, versioned, and size limited", async () => {
  for (const action of ["pause", "resume", "end", "duplicate"]) {
    assert.deepEqual(await readIntakeCommand(post(control), action),
      { action, organization_id: organizationId, request_id: requestId, id, version: 1 });
    assert.equal(await readIntakeCommand(post(control, "&id=" + randomUUID()), action), null);
    assert.equal(await readIntakeCommand(post(control, "&endsOn=2027-01-20"), action), null);
  }
  for (const action of ["pay", "create", "extend", "PAUSE"]) assert.equal(await readIntakeCommand(post(control), action), null);
  for (const version of ["0", "1.1", "-1", "1".repeat(1500)]) {
    assert.equal(await readIntakeCommand(post({ ...control, version }), "pause"), null);
  }
  assert.equal(await readIntakeCommand(post(control, "&endsOn=2027-02-29"), "extend"), null);
  assert.equal((await readIntakeCommand(post(control, "&endsOn=2027-02-28"), "extend"))?.endsOn, "2027-02-28");
});
