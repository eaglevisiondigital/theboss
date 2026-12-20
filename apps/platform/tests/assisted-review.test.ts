import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { assistedEnrollment, rehearseAssistedEnrollment, type ReviewActor } from "../src/lib/enrollment/assisted-review";

const organizationId = randomUUID();
const personId = randomUUID();
const actor: ReviewActor = {
  organizationId, personId: randomUUID(), verified: true, grants: ["phone.assist", "correction.request"],
};
const reviewer: ReviewActor = {
  organizationId, personId: randomUUID(), verified: true, grants: ["phone.review", "correction.review"],
};
const phone = { id: randomUUID(), organizationId, personId, kind: "phone", contactRevisionId: randomUUID() } as const;
const correction = {
  id: randomUUID(), organizationId, personId, kind: "correction", proposalId: randomUUID(), identityRevisionId: randomUUID(),
} as const;
const review = { action: "review", evidenceId: randomUUID() } as const;
const approve = { action: "approve", revisionId: correction.identityRevisionId, decisionId: randomUUID() } as const;

test("W1-L78 both live processes are disabled, even for authorized staff and injected release flags", () => {
  const queue = assistedEnrollment();
  for (const item of [phone, correction]) {
    const forged = { ...item, enabled: true, approved: true };
    assert.equal(queue.request(forged, actor, 1), "disabled");
    assert.equal(queue.advance(item.id, reviewer, 2, review), "blocked");
  }
  assert.deepEqual(queue.audit(), []);
});

test("W1-L78 assisted verification binds one challenge to one contact and requires an independent review", () => {
  const inbox = new Map<string, string>();
  const queue = rehearseAssistedEnrollment({
    phone: { lifetimeMs: 100, localInbox: (id, code) => inbox.set(id, code) },
  });
  assert.equal(queue.request(correction, actor, 1), "disabled");
  assert.equal(queue.request(phone, actor, 1), "requested");
  assert.equal(queue.advance(phone.id, reviewer, 2, review), "blocked");
  assert.equal(queue.advance(phone.id, actor, 3, { action: "challenge" }), "challenged");
  const code = inbox.get(phone.contactRevisionId);
  assert.ok(code && /^\d{6}$/.test(code));
  assert.equal(queue.advance(phone.id, { ...actor, personId: randomUUID() }, 4, { action: "verify", code }), "blocked");
  assert.equal(queue.advance(phone.id, actor, 5, { action: "verify", code }), "verified");
  assert.equal(queue.advance(phone.id, actor, 6, { action: "verify", code }), "blocked");
  assert.equal(queue.advance(phone.id, { ...reviewer, personId: actor.personId }, 7, review), "blocked");
  assert.equal(queue.advance(phone.id, reviewer, 8, review), "reviewed");
  assert.equal(queue.advance(phone.id, reviewer, 9, { ...approve, revisionId: phone.contactRevisionId }), "approved");
  assert.deepEqual(queue.audit().map(event => event.action),
    ["requested", "blocked", "challenged", "blocked", "verified", "blocked", "blocked", "reviewed", "approved"]);
  assert.ok(queue.audit().every(event => !Object.values(event).includes(code) && Object.isFrozen(event)));
});

test("W1-L78 expired, failed and undeliverable codes cannot be retried or approved", () => {
  for (const failure of ["expired", "wrong", "unavailable"]) {
    let code = "";
    const queue = rehearseAssistedEnrollment({ phone: { lifetimeMs: 10, localInbox: (_, value) => {
      if (failure === "unavailable") throw new Error("Unavailable");
      code = value;
    } } });
    queue.request(phone, actor, 1);
    const issued = queue.advance(phone.id, actor, 2, { action: "challenge" });
    if (failure === "unavailable") assert.equal(issued, "challenge_failed");
    else {
      const wrong = code === "000000" ? "111111" : "000000";
      const result = queue.advance(phone.id, actor, failure === "expired" ? 12 : 3,
        { action: "verify", code: failure === "expired" ? code : wrong });
      assert.equal(result, failure === "expired" ? "expired" : "challenge_failed");
    }
    assert.equal(queue.advance(phone.id, actor, 13, { action: "verify", code }), "blocked");
    assert.equal(queue.advance(phone.id, reviewer, 14, review), "blocked");
  }
});

test("W1-L78 identity review binds each decision to the original proposal, revision and reviewer", () => {
  for (const action of ["approve", "deny"] as const) {
    const queue = rehearseAssistedEnrollment({ corrections: true });
    const subject = { ...actor, personId, grants: [] };
    assert.equal(queue.request(phone, actor, 1), "disabled");
    assert.equal(queue.request(correction, subject, 1), "requested");
    assert.equal(queue.request(correction, actor, 2), "blocked");
    assert.equal(queue.advance(correction.id, reviewer, 3, approve), "blocked");
    assert.equal(queue.advance(correction.id, { ...reviewer, personId }, 4, review), "blocked");
    assert.equal(queue.advance(correction.id, reviewer, 5, review), "reviewed");
    assert.equal(queue.advance(correction.id, reviewer, 6, { ...approve, revisionId: randomUUID() }), "blocked");
    assert.equal(queue.advance(correction.id, { ...reviewer, personId: randomUUID() }, 7, approve), "blocked");
    assert.equal(queue.advance(correction.id, reviewer, 8, { ...approve, action }), action === "approve" ? "approved" : "denied");
    assert.equal(queue.advance(correction.id, reviewer, 9, approve), "blocked");
    const audit = queue.audit();
    assert.ok(Object.isFrozen(audit));
    assert.ok(audit.every(event => event.subjectId === personId && event.proposalId === correction.proposalId &&
      event.requestId === correction.id && event.organizationId === organizationId));
    assert.deepEqual(audit.filter(event => event.evidenceId).map(event => [event.actorId, event.at, event.evidenceId]),
      [[reviewer.personId, 5, review.evidenceId], [reviewer.personId, 8, approve.decisionId]]);
  }
});

test("W1-L78 wrong scope, missing authority, unverified identity and staff self-verification fail closed", () => {
  const queue = rehearseAssistedEnrollment({ corrections: true, phone: { lifetimeMs: 10, localInbox() {} } });
  for (const change of [{ organizationId: randomUUID() }, { grants: [] }, { verified: false }, { personId }]) {
    assert.equal(queue.request(phone, { ...actor, ...change }, 1), "blocked");
  }
  const forged = { ...correction, auth_user_id: randomUUID() };
  assert.equal(queue.request(forged, actor, 2), "blocked");
  assert.equal(queue.request(correction, actor, 2), "requested");
  assert.equal(queue.advance(correction.id, reviewer, 1, review), "blocked");
  assert.equal(queue.advance(correction.id, reviewer, 3, review), "reviewed");
  for (const change of [{ organizationId: randomUUID() }, { grants: [] }, { verified: false }]) {
    assert.equal(queue.advance(correction.id, { ...reviewer, ...change }, 4, approve), "blocked");
  }
});
