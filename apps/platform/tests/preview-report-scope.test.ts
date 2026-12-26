import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReviewNavigation } from "../src/components/portal-review/navigation";
import { financeResponse } from "../src/lib/payments/finance-api";
import { readOrganizationReport } from "../src/lib/payments/report";

const a = "10000000-0000-4000-8000-00000000000a";
const b = "10000000-0000-4000-8000-00000000000b";
const denied = { data: null, error: { code: "PT403" } };
const wallets = { data: { mode: "organization", reports: [] }, error: null };
type Read = Parameters<typeof readOrganizationReport>[2];
type Result = Awaited<ReturnType<Read>>;

function balance(org: string, amount: string) {
  return { mode: "organization", organization_id: org, available: [{ currency: "USD", amount_minor: amount }],
    settlement: [], requests: [], deficits: [], reconciliation: [] };
}

// Sessions, role flags and RPC outcomes are synthetic. Exercise the real navigation,
// query construction, report parsers and API projection without claiming database authorization.
async function reports(org: string, payments: Result, bucks: Result) {
  const calls: unknown[] = [];
  const read: Read = async (name, query) => {
    calls.push([name, query]);
    return name === "boss_payments_read" ? payments : bucks;
  };
  const ledger = await readOrganizationReport("ledger", { org }, read);
  const finance = await readOrganizationReport("finance", { org }, read);
  const api = await financeResponse(new URLSearchParams({ org }), true, query => read("boss_payments_read", query));
  const scope = { mode: "organization", organization_id: org };
  assert.deepEqual(calls, [
    ["boss_payments_read", scope], ["boss_bucks_read", scope],
    ["boss_payments_read", scope], ["boss_payments_read", scope],
  ]);
  assert.ok(ledger && finance);
  assert.deepEqual(finance.finance, ledger.finance);
  assert.equal(finance.wallets, null);
  return { ledger, api };
}

test("platform navigation exposes both reports and each selected organization keeps its own balance", async () => {
  const nav = renderToStaticMarkup(createElement(ReviewNavigation, { superAdministrator: true }));
  assert.match(nav, /href="\/app\/ledger"/);
  assert.match(nav, /href="\/app\/finance"/);
  for (const account of [balance(a, "2400"), balance(b, "7650")]) {
    const { ledger, api } = await reports(account.organization_id, { data: account, error: null }, wallets);
    assert.deepEqual(ledger.finance, { state: "ready", data: account });
    assert.deepEqual(ledger.wallets, { state: "ready", data: [] });
    assert.deepEqual(api, { status: 200, body: account });
  }
});

test("organization finance can read its own balance without platform navigation or wallet permission", async () => {
  const nav = renderToStaticMarkup(createElement(ReviewNavigation, { superAdministrator: false }));
  assert.doesNotMatch(nav, /\/app\/(ledger|finance)/);
  const own = balance(a, "2400");
  const { ledger, api } = await reports(a, { data: own, error: null }, denied);
  assert.deepEqual(ledger.finance, { state: "ready", data: own });
  assert.deepEqual(ledger.wallets, { state: "restricted" });
  assert.deepEqual(api, { status: 200, body: own });
});

for (const [reason, org] of [["another organization", b], ["no reporting role", a]] as const) {
  test(`a denied read discloses no finance or wallet data for ${reason}`, async () => {
    const { ledger, api } = await reports(org, denied, denied);
    assert.deepEqual(ledger, { finance: { state: "restricted" }, wallets: { state: "restricted" } });
    assert.deepEqual(api, { status: 403, body: { error: "This report is restricted." } });
  });
}

test("even successful RPC responses for the wrong tenant are discarded on both pages and the API", async () => {
  const { ledger, api } = await reports(a, { data: balance(b, "7650"), error: null },
    { data: { ...wallets.data, organization_id: b }, error: null });
  assert.deepEqual(ledger, { finance: { state: "unavailable" }, wallets: { state: "unavailable" } });
  assert.deepEqual(api, { status: 503, body: { error: "Finance is temporarily unavailable." } });
});
