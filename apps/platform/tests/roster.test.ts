import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RosterWorkspace } from "../src/components/roster/workspace";
import { BOSS_SUPABASE_URL } from "../src/lib/env/validation";
import { parseRosterSelection, projectRosterData } from "../src/lib/roster/contracts";
import { parseRosterCommand, parseRosterCsv } from "../src/lib/roster/input";
import { performRosterMutation, type RosterMutationClient } from "../src/lib/roster/mutation";

const actor = "00000000-0000-4000-8000-000000000001";
const team = "00000000-0000-4000-8000-000000000002";
const requestId = "00000000-0000-4000-8000-000000000003";
const proposal = "00000000-0000-4000-8000-000000000004";
const org = "00000000-0000-4000-8000-000000000005";
const origin = "https://roster.boss.invalid";
const url = origin + "/app/teams/roster/mutate";
const command = { operation: "review", proposal_id: proposal, decision: "approved" };

function request(value: unknown = command, extra: Record<string, string> = {}) {
  return new Request(url, { method: "POST", headers: { host: "roster.boss.invalid", origin, "content-type": "application/json", ...extra },
    body: JSON.stringify({ request_id: requestId, command: value }) });
}

function mock() {
  const calls: unknown[] = [];
  const client: RosterMutationClient = {
    auth: {
      getClaims: async () => ({ data: { claims: {
        sub: actor, iss: BOSS_SUPABASE_URL + "/auth/v1", role: "authenticated", exp: Math.floor(Date.now() / 1000) + 120,
      } }, error: null }),
      getUser: async () => ({ data: { user: { id: actor, is_anonymous: false } }, error: null }),
    },
    rpc: async (name, args) => {
      calls.push({ name, args });
      return { data: { request_id: requestId, resource_id: proposal, state: "approved", private_email: "PRIVATE_EMAIL" }, error: null };
    },
  };
  return { client, calls };
}

test("roster CSV parses spreadsheet quotes, UTF-8 BOM, CRLF, guardian contact and unknown age", () => {
  assert.deepEqual(parseRosterCsv('\ufeffname,reference,birth_date,guardian_email,jersey_number\r\n"Player, ""Junior""",ROW-1,,guardian@example.invalid,09\r\n'), {
    rows: [{ display_name: 'Player, "Junior"', reference: "row-1", birth_date: null, guardian_email: "guardian@example.invalid", jersey_number: "09", position_label: null }],
  });
});

test("roster rejects invalid dates, headers, forged contact columns and excessive batch size", () => {
  for (const value of [
    "reference,name,birth_date,participant_email\nr1,Name,2012-01-01,example@invalid.test",
    "reference,name,birth_date\nr1,Name,2019-02-29",
    'reference,name,birth_date\nr1,"Unterminated,2012-02-29',
    "reference,reference,birth_date\nr1,Name,2012-02-29",
    "reference,name,birth_date\nr1,Name,2012-02-29,unlisted",
    "reference,name,birth_date\n" + "r1,Name,2012-02-29\n".repeat(101),
  ]) assert.ok("error" in parseRosterCsv(value), value);
});

test("roster command shapes exclude account, consent, contact and removal controls", () => {
  assert.deepEqual(parseRosterCommand(command), command);
  for (const value of [
    { ...command, actor_person_id: actor }, { ...command, decision: "remove" }, { operation: "remove", id: proposal },
    { operation: "correct", team_id: team, source_membership_id: proposal, jersey_number: "9", position_label: "Forward", can_register: true },
    { operation: "import", team_id: team, rows: [{ reference: "a", display_name: "Name", email: "child@example.invalid" }] },
  ]) assert.equal(parseRosterCommand(value), null);
});

test("roster route denies cross-origin and unverified actors before the mutation RPC", async () => {
  const { client, calls } = mock();
  assert.equal((await performRosterMutation(request(command, { origin: "https://other.invalid" }), client, origin)).status, 403);
  client.auth.getUser = async () => ({ data: { user: { id: proposal } }, error: null });
  assert.equal((await performRosterMutation(request(), client, origin)).status, 401);
  assert.equal(calls.length, 0);
});

test("roster route forwards exact review and request IDs and suppresses private RPC details", async () => {
  const { client, calls } = mock();
  const result = await performRosterMutation(request(), client, origin);
  assert.deepEqual(calls, [{ name: "boss_roster_mutate", args: { p_input: command, p_request_id: requestId } }]);
  assert.deepEqual(result, { status: 200, body: { ok: true, resourceId: proposal, state: "approved" } });
  client.rpc = async () => ({ data: { request_id: actor, resource_id: proposal, state: "approved" }, error: null });
  assert.equal((await performRosterMutation(request(), client, origin)).status, 503);
});

test("roster rejects malformed input and preserves conflict errors without leaking database facts", async () => {
  const { client, calls } = mock();
  assert.equal((await performRosterMutation(request({ ...command, policy: "forged" }), client, origin)).status, 422);
  assert.equal((await performRosterMutation(request(command, { "content-type": "text/plain" }), client, origin)).status, 422);
  assert.equal(calls.length, 0);
  client.rpc = async () => ({ data: null, error: { code: "PT409", detail: "PRIVATE_DATABASE" } });
  const result = await performRosterMutation(request(), client, origin);
  assert.equal(result.status, 409);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE_DATABASE/);
});

test("roster bounds selection and projects names-only review without private fields or unsupported operations", () => {
  assert.deepEqual(parseRosterSelection({ org, team, page: "201" }), { organization: org, team, page: 0 });
  assert.deepEqual(parseRosterSelection({ org: [org], team }), { organization: null, team: null, page: 0 });
  const data = projectRosterData({
    organizations: [], teams: [], targets: [],
    members: [{ id: team, label: "Safe Name", date_of_birth: "PRIVATE_DOB" }],
    proposals: [{ id: proposal, label: "Pending Name", operation: "add", state: "pending", guardian_email: "PRIVATE_EMAIL" },
      { id: actor, label: "PRIVATE_INVALID", operation: "delete", state: "pending" }],
  });
  assert.ok(data);
  assert.equal(data.proposals.length, 1);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE_/);
});

test("roster review renders the pending duplicate and disables approval for unknown age", async () => {
  // Exercise the read contract separately from Next's client navigation.
  const data = projectRosterData({
    organizations: [], teams: [], targets: [], members: [],
    proposals: [{ id: proposal, label: "Pending Name", operation: "add", state: "pending",
      duplicate_detected: true, age_known: false, imported_contact_id: actor }],
  });
  assert.ok(data);
  const navigation = await import("next/dist/shared/lib/app-router-context.shared-runtime");
  const router = { bfcacheId: "roster-test", push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch: async () => {} };
  const html = renderToStaticMarkup(createElement(navigation.AppRouterContext.Provider, { value: router },
    createElement(RosterWorkspace, { data, organization: org, team, page: 0 })));
  assert.match(html, /Possible duplicate/);
  assert.match(html, /disabled="">Approve Pending Name/);
  assert.match(html, /Reject Pending Name/);
  assert.ok(html.includes(`/app/invitations?organization=${org}&amp;contact=${actor}`));
});
