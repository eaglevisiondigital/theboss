import assert from "node:assert/strict";
import test from "node:test";
import { invitationCommand, projectInvitationResult } from "../src/lib/invitations/contract";

const organization = "00000000-0000-4000-8000-000000000301";
const invitation = "00000000-0000-4000-8000-000000000302";
const contact = "00000000-0000-4000-8000-000000000303";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
}

test("organization invitation issuance requires an exact organization and one recipient source", () => {
  assert.deepEqual(invitationCommand(form({ action: "issue", organization, email: " Family@Example.INVALID ", contact: "" })),
    { p_action: "issue", p_organization: organization, p_email: "family@example.invalid" });
  assert.deepEqual(invitationCommand(form({ action: "issue", organization, email: "", contact })),
    { p_action: "issue", p_organization: organization, p_contact: contact });
  assert.equal(invitationCommand(form({ action: "issue", organization, email: "family@example.invalid", contact })), null);
  assert.equal(invitationCommand(form({ action: "issue", organization: "other", email: "family@example.invalid", contact: "" })), null);
});

test("invitation controls accept only finite actions and identifier-bound resources", () => {
  for (const action of ["accept", "revoke", "reissue"] as const) {
    assert.deepEqual(invitationCommand(form({ action, invitation })), { p_action: action, p_invitation: invitation });
    assert.equal(invitationCommand(form({ action, invitation: "unknown" })), null);
  }
  assert.equal(invitationCommand(form({ action: "grant_guardian", invitation })), null);
  assert.equal(invitationCommand(form({ action: "send", invitation })), null);
});

test("invitation receipts omit contacts, actor identifiers and unrelated authority", () => {
  const expiresAt = "2026-12-05T15:15:00Z";
  assert.deepEqual(projectInvitationResult("issue", {
    invitation_id: invitation, expires_at: expiresAt,
    recipient_email: "family@example.invalid", consent_state: "unknown", actor: contact,
  }), { invitation: { id: invitation, expiresAt } });
  assert.equal(projectInvitationResult("reissue", { invitation_id: invitation, expires_at: "invalid" }), null);
  assert.deepEqual(projectInvitationResult("accept", { accepted: true, household: contact }), { message: "Invitation accepted." });
  assert.equal(projectInvitationResult("accept", { accepted: false, invitation_id: invitation }), null);
});

test("global preference commands take their person from the server session", () => {
  for (const action of ["opt_out", "resume"] as const) {
    assert.deepEqual(invitationCommand(form({ action, person: contact })), { p_action: action });
  }
  assert.deepEqual(projectInvitationResult("preferences", { opted_out: false, email: "elsewhere@example.invalid" }), { optedOut: false });
  assert.equal(projectInvitationResult("opt_out", { opted_out: "true" }), null);
});
