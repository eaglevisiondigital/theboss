import assert from "node:assert/strict";
import test from "node:test";
import { financeResponse } from "../src/lib/payments/finance-api";

const org = "ab000000-0000-4000-8000-000000000001";
const other = "ab000000-0000-4000-8000-000000000002";
const response = { mode: "organization", organization_id: org, available: [{ currency: "USD", amount_minor: "2400" }],
  settlement: [], requests: [], reconciliation: [], deficits: [] };

test("finance refuses unsigned, duplicate and ambiguous tenant requests before reading", async () => {
  let calls = 0;
  const read = async () => { calls++; return { data: response, error: null }; };
  assert.equal((await financeResponse(new URLSearchParams({ org }), false, read)).status, 401);
  for (const q of ["", "org=bad", "org=" + org + "&org=" + other, "org=" + org + "&mode=family", "org=" + org + "&role=admin"]) {
    assert.equal((await financeResponse(new URLSearchParams(q), true, read)).status, 400);
  }
  assert.equal(calls, 0);
});

test("a finance response contains only the requested organization's report", async () => {
  let query;
  const result = await financeResponse(new URLSearchParams({ org: org.toUpperCase() }), true, async value => {
    query = value;
    return { data: { ...response, accounts: [{ private: true }], routes: [{}], can_refund: true }, error: null };
  });
  assert.deepEqual(query, { mode: "organization", organization_id: org });
  assert.deepEqual(result, { status: 200, body: response });
});

test("no disclosure on a revoked session, denied access, mixed tenants or upstream failure", async () => {
  const params = new URLSearchParams({ org });
  for (const [code, status] of [["PT401", 401], ["PT403", 403], ["42501", 403], ["unknown", 503]] as const) {
    const result = await financeResponse(params, true, async () => ({ data: response, error: { code } }));
    assert.equal(result.status, status);
    assert.deepEqual(Object.keys(result.body), ["error"]);
  }
  for (const data of [{ ...response, organization_id: other },
    { ...response, available: [{ ...response.available[0], organization_id: other }] }]) {
    const result = await financeResponse(params, true, async () => ({ data, error: null }));
    assert.equal(result.status, 503);
    assert.deepEqual(Object.keys(result.body), ["error"]);
  }
  assert.equal((await financeResponse(params, true, async () => { throw Error("unavailable"); })).status, 503);
});
