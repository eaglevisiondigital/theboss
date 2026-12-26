import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { readCurrentAccount } from "../src/lib/account/read-current-account";
import { emptyAdminView } from "../src/lib/admin/contracts";
import type { Database } from "../src/lib/supabase/database.types";

const personId = "00000000-0000-4000-8000-000000000001";
const account = { ...emptyAdminView, provisioned: true, person: { id: personId, label: "Member" } };
const assignment = { person_id: personId, roles: { key: "super_administrator" } };

async function read(accountResponse: Response, assignments: Response) {
  const requests: Request[] = [];
  const client = createClient<Database>("https://boss.invalid", "test", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (input, init) => {
      const request = new Request(input, init);
      requests.push(request);
      return requests.length === 1 ? accountResponse : assignments;
    } },
  });
  return { ...await readCurrentAccount(client), requests };
}

test("the live account determines whose current platform role is read under RLS", async () => {
  const result = await read(Response.json(account), Response.json([assignment]));
  assert.deepEqual(result.account, account);
  assert.equal(result.superAdministrator, true);
  assert.equal(result.requests.length, 2);
  const [rpc, roles] = result.requests;
  assert.equal(new URL(rpc.url).pathname, "/rest/v1/rpc/boss_admin_read");
  assert.deepEqual(await rpc.json(), { p_view: "account" });
  assert.equal(roles.method, "GET");
  const url = new URL(roles.url);
  assert.equal(url.pathname, "/rest/v1/role_assignments");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    select: "person_id,roles!inner(key)", person_id: `eq.${personId}`, scope_type: "eq.platform",
    scope_id: "is.null", organization_id: "is.null", status: "eq.active",
    starts_at: "lte.now", or: "(ends_at.is.null,ends_at.gt.now)",
    "roles.key": "eq.super_administrator", "roles.status": "eq.active", limit: "1",
  });
});

test("a missing or denied account never triggers a role lookup", async () => {
  for (const response of [
    Response.json(emptyAdminView), Response.json({ ...account, person: null }),
    Response.json({ code: "PT401" }, { status: 401 }), Response.json({ code: "PT403" }, { status: 403 }),
  ]) {
    const result = await read(response, Response.json([assignment]));
    assert.equal(result.superAdministrator, null);
    assert.equal(result.requests.length, 1);
  }
});

test("only the signed-in person's exact role is displayed, even for users who can assign roles", async () => {
  const operator = { ...account, operations: ["role_assignment.add", "account.link"] };
  const noGrant = await read(Response.json(operator), Response.json([]));
  assert.equal(noGrant.superAdministrator, false);
  for (const response of [
    Response.json([{ ...assignment, person_id: "00000000-0000-4000-8000-000000000002" }]),
    Response.json([{ ...assignment, roles: { key: "platform_administrator" } }]),
    Response.json([{}]), Response.json({ code: "42501" }, { status: 403 }),
  ]) {
    const result = await read(Response.json(operator), response);
    assert.equal(result.superAdministrator, null);
    assert.deepEqual(result.account, operator);
  }
});
