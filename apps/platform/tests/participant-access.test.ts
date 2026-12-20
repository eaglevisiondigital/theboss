import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import {
  participantControls, rehearseParticipantControls, type EnrollmentContext, type YouthPolicy,
} from "../src/lib/enrollment/participant-access";
import { parseRosterCsv } from "../src/lib/roster/input";

const today = new Date("2026-12-20T00:00:00Z");
const from = "2026-01-01T00:00:00Z";
const organizationId = randomUUID();
const teamId = randomUUID();
const personId = randomUUID();
const parent = randomUUID();
const guardian = {
  id: randomUUID(), verified_at: from, starts_at: from, ends_at: null, updated_at: from,
  guardian_person_id: parent, dependent_person_id: personId, authority_status: "active",
  can_register: true, can_receive_communications: true,
};
const context: EnrollmentContext = {
  organizationId, teamId, personId, participantId: randomUUID(), source: "enrollment", birthDate: "2012-12-20",
  currentMembership: true, guardian, quarantined: false, canControlEmail: true, verifiedParentCanSign: true,
};
const email = { minimumAge: 14, approvalId: randomUUID() };
const player = {
  minimumAge: 14, approvalId: randomUUID(), visibility: "copy-parent" as const,
  communicationsReviewId: randomUUID(), escalationStaffId: randomUUID(), retentionDays: 30,
};
const policy: YouthPolicy = { organizationId, privacyReviewId: randomUUID(), email, player };
const group = {
  kind: "group" as const,
  organizationId, teamId, currentGroupMembers: [parent, personId],
  features: {
    minimum_participant_age: 14, communications: true, participant_messaging: true,
    guardian_visibility: true, minor_groups: true,
  },
};
const allow = (purpose: "email" | "player") => ({ purpose, choice: "allow" as const, id: randomUUID() });

test("W1-L79 age and verified guardian alone cannot activate youth email", () => {
  const gates = [
    participantControls(), rehearseParticipantControls({ ...policy, email: undefined }),
    rehearseParticipantControls({ ...policy, privacyReviewId: "" }),
    rehearseParticipantControls({ ...policy, email: { ...email, approvalId: "" } }),
    ...[0, 1.5, NaN, 15].map(minimumAge => rehearseParticipantControls({ ...policy, email: { ...email, minimumAge } })),
  ];
  for (const gate of gates) {
    assert.equal(gate.decide(context, parent, today, allow("email")), false);
    assert.equal(gate.emailEligible(context, today), false);
    assert.deepEqual(gate.audit(), []);
  }
});

test("W1-L79 unknown, future and under-threshold ages and imported records cannot acquire access", () => {
  const gate = rehearseParticipantControls(policy);
  for (const birthDate of [null, "", "2020-02-30", "2026-12-21", "2012-12-21"]) {
    assert.equal(gate.decide({ ...context, birthDate }, parent, today, allow("email")), false);
  }
  assert.ok("error" in parseRosterCsv("reference,name,birth_date\na,Test,9999-01-01"));
  const imported = { ...context, source: "import" as const };
  assert.equal(gate.decide(imported, parent, today, allow("email")), false);
  assert.equal(gate.decide(context, parent, today, allow("email")), true);
  assert.equal(gate.emailEligible(imported, today), false);
  assert.equal(gate.emailEligible(context, today), true);
  assert.equal(gate.emailEligible({ ...context, birthDate: null }, today), false);
});

test("W1-L79 guardian controls recheck scope, quarantine, relationship and explicit capability at use", () => {
  const gate = rehearseParticipantControls(policy);
  assert.equal(gate.decide(context, personId, today, allow("email")), false);
  assert.ok(gate.decide(context, parent, today, allow("email")));
  for (const change of [
    { organizationId: randomUUID() }, { teamId: randomUUID() }, { participantId: randomUUID() },
    { personId: randomUUID() }, { currentMembership: false }, { quarantined: true },
    { guardian: null }, { canControlEmail: false },
    ...[{ id: randomUUID() }, { authority_status: "suspended" }, { verified_at: null },
      { ends_at: today.toISOString() }, { starts_at: "2027-01-01" }, { can_register: false },
      { guardian_person_id: randomUUID() }, { dependent_person_id: randomUUID() }, { updated_at: today.toISOString() },
    ].map(fields => ({ guardian: { ...guardian, ...fields } })),
  ]) assert.equal(gate.emailEligible({ ...context, ...change }, today), false);
});

test("W1-L79 refusal and withdrawal are separate choices and replay cannot restore email", () => {
  const gate = rehearseParticipantControls(policy);
  const consent = allow("email");
  assert.equal(gate.emailEligible(context, today), false);
  assert.ok(gate.decide(context, parent, today, { ...allow("email"), choice: "deny" }));
  assert.equal(gate.emailEligible(context, today), false);
  assert.ok(gate.decide(context, parent, today, consent));
  assert.equal(gate.emailEligible(context, today), true);
  assert.ok(gate.decide(context, parent, today, { ...allow("email"), choice: "withdraw" }));
  assert.equal(gate.decide(context, parent, today, consent), false);
  assert.equal(gate.emailEligible(context, today), false);
  assert.deepEqual(gate.audit().map(entry => entry.choice), ["deny", "allow", "withdraw"]);
  assert.ok(gate.audit().every(entry => Object.isFrozen(entry) && !("birthDate" in entry)));
});

test("W1-L111 under 14 stays barred even when both configured age thresholds are lower", () => {
  const gate = rehearseParticipantControls({ ...policy, player: { ...player, minimumAge: 10 } });
  const younger = { ...context, birthDate: "2012-12-21" };
  const lower = { ...group, features: { ...group.features, minimum_participant_age: 10 } };
  assert.equal(gate.decide(younger, parent, today, allow("player")), false);
  assert.ok(gate.decide(context, parent, today, allow("player")));
  assert.equal(gate.playerAccess(younger, lower, today), null);
  assert.ok(gate.playerAccess(context, lower, today));
  const stricter = rehearseParticipantControls({ ...policy, player: { ...player, minimumAge: 15 } });
  assert.equal(stricter.decide(context, parent, today, allow("player")), false);
  assert.equal(gate.playerAccess(context, { ...group, features: { ...group.features, minimum_participant_age: 15 } }, today), null);
});

test("W1-L111 no live release, implicit permission, proxy signature or stale consent", () => {
  const live = participantControls();
  assert.equal(live.decide(context, parent, today, allow("player")), false);
  assert.equal(live.playerAccess(context, group, today), null);
  const gate = rehearseParticipantControls(policy);
  assert.ok(gate.decide(context, parent, today, allow("email")));
  assert.equal(gate.playerAccess(context, group, today), null);
  assert.equal(gate.decide(context, personId, today, allow("player")), false);
  assert.equal(gate.decide({ ...context, verifiedParentCanSign: false }, parent, today, allow("player")), false);
  assert.ok(gate.decide(context, parent, today, allow("player")));
  assert.deepEqual(gate.playerAccess(context, group, today), {
    groupOnly: true, directMessages: false, copiedParentId: parent,
    escalationStaffId: player.escalationStaffId, retentionEndsAt: "2027-01-19T00:00:00.000Z",
  });
  assert.ok(gate.decide(context, parent, today, { ...allow("player"), choice: "withdraw" }));
  assert.equal(gate.playerAccess(context, group, today), null);
  assert.equal(gate.emailEligible(context, today), true);
});

test("W1-L111 missing visibility, communications review, escalation or retention blocks the group", () => {
  for (const change of [
    { visibility: undefined }, { escalationStaffId: "" }, { communicationsReviewId: "" },
    { retentionDays: 0 }, { retentionDays: Number.MAX_SAFE_INTEGER },
  ]) {
    const gate = rehearseParticipantControls({ ...policy, player: { ...player, ...change } as typeof player });
    assert.equal(gate.decide(context, parent, today, allow("player")), false);
    assert.equal(gate.playerAccess(context, group, today), null);
  }
});

test("W1-L111 parent must stay copied and authorized in the exact current group", () => {
  const gate = rehearseParticipantControls(policy);
  assert.ok(gate.decide(context, parent, today, allow("player")));
  for (const change of [
    { kind: "direct" as const }, { teamId: randomUUID() }, { organizationId: randomUUID() },
    { currentGroupMembers: [parent] }, { currentGroupMembers: [personId] },
    ...["communications", "participant_messaging", "guardian_visibility", "minor_groups"].map(key =>
      ({ features: { ...group.features, [key]: false } })),
  ]) assert.equal(gate.playerAccess(context, { ...group, ...change }, today), null);
  for (const change of [{ quarantined: true }, { source: "import" as const }, { verifiedParentCanSign: false },
    { guardian: { ...guardian, can_receive_communications: false } },
  ]) assert.equal(gate.playerAccess({ ...context, ...change }, group, today), null);
});
