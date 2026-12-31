import test from "node:test";
import assert from "node:assert/strict";
import { consentCommand, parseConsent } from "../src/lib/merchant-discounts/consent";

const intake = crypto.randomUUID();
const id = crypto.randomUUID();
const event = { id, intake, revision: 1, decision: "accept", recorded_at: "2026-12-30T12:00:00Z" };

test("retiring an intake form preserves withdrawal history without presenting new terms", () => {
  const events = [event];
  for (const form of [null, { revision: 2, body: null }])
    assert.deepEqual(parseConsent({ form, events }), { form: null, events });
  const form = { revision: 3, body: "TEST wording" };
  assert.deepEqual(parseConsent({ form, events }), { form, events });
});

test("ambiguous and malformed review records fail closed", () => {
  for (const events of [[event, event], [{ ...event, decision: "approved" }], [{ ...event, id: "" }],
    [{ ...event, recorded_at: "unknown" }]]) assert.equal(parseConsent({ form: null, events }), null);
  for (const body of ["", "   ", 1, "x".repeat(12001)])
    assert.equal(parseConsent({ form: { body, revision: 1 }, events: [] }), null);
});

function fields() {
  const data = new FormData();
  for (const [key, value] of Object.entries({ intake, decision: "accept", previous: "", revision: "3", confirm: "yes" }))
    data.set(key, value);
  return data;
}

test("only an explicit single confirmation of a concrete version can be recorded", () => {
  assert.deepEqual(consentCommand(fields()), { action: "accept", intake, previous: null, revision: 3 });
  for (const [key, value] of Object.entries({ confirm: "", decision: "publish", previous: "unknown",
    actor: id, revision: "3.5", intake: "" })) {
    const data = fields();
    data.set(key, value);
    assert.equal(consentCommand(data), null);
  }
  const duplicate = fields();
  duplicate.append("confirm", "yes");
  assert.equal(consentCommand(duplicate), null);
});

test("withdrawal must reference the exact previous event", () => {
  const data = fields();
  data.set("decision", "withdraw");
  assert.equal(consentCommand(data), null);
  data.set("previous", id);
  assert.deepEqual(consentCommand(data), { action: "withdraw", intake, previous: id, revision: 3 });
});
