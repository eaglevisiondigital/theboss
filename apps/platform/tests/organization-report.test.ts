import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OrganizationReportView } from "../src/components/payments/organization-report";
import { parseOrganizationFinance, parseWalletReports, reportFilters } from "../src/lib/payments/organization";
import { readOrganizationReport } from "../src/lib/payments/report";

const org = "10000000-0000-4000-8000-00000000000a", other = "10000000-0000-4000-8000-00000000000b";
const id = "10000000-0000-4000-8000-000000000001", created_at = "2026-12-25T01:00:00+00:00";
const scope = { mode: "organization", organization_id: org };
const entry = {
  payment_id: id, method: "ach", purpose: "fees", mode: "direct_provider", state: "provider_settled",
  currency: "USD", gross_minor: "5500", principal_minor: "5000", refunded_minor: "1000", organization_payable_minor: "4000",
};
const finance = {
  ...scope, settlement: [entry], available: [{ currency: "USD", amount_minor: "9007199254740993" }],
  requests: [{ id, created_at, currency: "USD", state: "review", amount_minor: "1800" }],
  deficits: [{ id, currency: "USD", remaining_minor: "350" }], reconciliation: [{ id, state: "open", created_at }],
};
const wallet = {
  wallet_id: id, household: "Test family", currency: "USD", issued_minor: "13000", available_minor: "10000",
  accepted_minor: "3000", reversed_minor: "0", expired_minor: "0", restored_minor: "0", recovery_minor: "0",
};
const bucks = { mode: "organization", reports: [wallet] };

test("reads use one explicit organization, independent permissions and the correct cursors", async () => {
  const calls: unknown[] = [];
  const result = await readOrganizationReport("ledger", { org: org.toUpperCase(), before: id, report_after: other }, async (name, query) => {
    calls.push([name, query]);
    return { data: name === "boss_payments_read" ? finance : bucks, error: null };
  });
  assert.deepEqual(calls, [
    ["boss_payments_read", { ...scope, before: id }],
    ["boss_bucks_read", { ...scope, report_after_id: other }],
  ]);
  assert.ok(result);
  const html = renderToStaticMarkup(createElement(OrganizationReportView, { view: "ledger", org, report: result }));
  assert.match(html, /Settlement entries/);
  assert.match(html, /ACH · fees/);
  assert.match(html, /\$55\.00/);
  assert.match(html, /Boss Bucks ledger/);
  assert.match(html, /Test family/);
  assert.ok(html.includes(`/app/finance?org=${org}`));
  assert.doesNotMatch(html, /<button|<form|mutate/);
});

test("finance shows authorized balances without wallet access or payment controls", async () => {
  const result = await readOrganizationReport("finance", { org }, async (name, query) => {
    assert.equal(name, "boss_payments_read");
    assert.deepEqual(query, scope);
    return { data: finance, error: null };
  });
  assert.ok(result);
  assert.equal(result.wallets, null);
  const html = renderToStaticMarkup(createElement(OrganizationReportView, { view: "finance", org, report: result }));
  assert.match(html, /\$90,071,992,547,409\.93/);
  assert.match(html, /\$18\.00/);
  assert.match(html, /\$3\.50/);
  assert.match(html, /Reconciliation/);
  assert.ok(html.includes(`/app/ledger?org=${org}`));
  assert.doesNotMatch(html, /<button|<form|mutate|wallet/);
});

test("missing, ambiguous or invalid filters never issue a report RPC", async () => {
  let calls = 0;
  for (const input of [{}, { org: [org, other] }, { org: "" }, { org, before: ["bad"] }, { org, report_after: "" }, { org, mode: "family" }]) {
    const result = await readOrganizationReport("ledger", input, async () => { calls++; return { data: finance, error: null }; });
    assert.equal(result, null);
  }
  assert.equal(calls, 0);
  assert.equal(reportFilters("finance", { org, before: id }), null);
});

test("finance and wallet projections reject mixed organizations, wrong modes and malformed amounts", () => {
  assert.equal(parseOrganizationFinance(finance, other), null);
  assert.equal(parseOrganizationFinance({ ...finance, mode: "family" }, org), null);
  assert.equal(parseOrganizationFinance({ ...finance, available: null }, org), null);
  for (const field of [{ organization_id: other }, { gross_minor: "0.1" }, { currency: "bad" }]) {
    assert.equal(parseOrganizationFinance({ ...finance, settlement: [{ ...entry, ...field }] }, org), null);
  }
  assert.equal(parseWalletReports({ ...bucks, mode: "family" }, org), null);
  assert.equal(parseWalletReports({ ...bucks, reports: [{ ...wallet, organization_id: other }] }, org), null);
  assert.equal(parseWalletReports({ ...bucks, reports: [{ ...wallet, issued_minor: "Infinity" }] }, org), null);
  assert.deepEqual(parseOrganizationFinance({ ...finance, accounts: [{ secret: true }], can_request: true,
    settlement: [{ ...entry, extra: "private" }] }, org), finance);
});

test("a wallet denial keeps settlement entries visible and discloses no wallet data", async () => {
  const report = await readOrganizationReport("ledger", { org }, async name => name === "boss_payments_read"
    ? { data: finance, error: null } : { data: bucks, error: { code: "PT403" } });
  assert.ok(report);
  const html = renderToStaticMarkup(createElement(OrganizationReportView, { view: "ledger", org, report }));
  assert.match(html, /Settlement entries/);
  assert.doesNotMatch(html, /Test family|wallet|Boss Bucks/);
});

test("denied or failed reads never render a successful empty report", async () => {
  for (const code of ["PT403", "42501", "upstream-error"]) {
    const report = await readOrganizationReport("ledger", { org }, async () => ({ data: finance, error: { code } }));
    assert.ok(report);
    const html = renderToStaticMarkup(createElement(OrganizationReportView, { view: "ledger", org, report }));
    assert.match(html, code === "upstream-error" ? /unavailable/ : /restricted/);
    assert.doesNotMatch(html, /No settlement entries|Test family|upstream-error|<a |\$55/);
  }
});

test("an authorized empty report differs from a denied read", async () => {
  const report = await readOrganizationReport("ledger", { org }, async name => ({
    data: name === "boss_payments_read"
      ? { ...scope, settlement: [], available: [], requests: [], deficits: [], reconciliation: [] }
      : { mode: "organization", reports: [] },
    error: null,
  }));
  assert.ok(report);
  const html = renderToStaticMarkup(createElement(OrganizationReportView, { view: "ledger", org, report }));
  assert.match(html, /No settlement entries/);
  assert.match(html, /No wallet entries/);
  assert.doesNotMatch(html, /restricted|unavailable|\$0/);
});

test("wallet reporting access alone does not expose finance links or settlement data", async () => {
  const report = await readOrganizationReport("ledger", { org }, async name => name === "boss_bucks_read"
    ? { data: bucks, error: null } : { data: finance, error: { code: "PT403" } });
  assert.ok(report);
  const html = renderToStaticMarkup(createElement(OrganizationReportView, { view: "ledger", org, report }));
  assert.match(html, /Test family/);
  assert.doesNotMatch(html, /Settlement entries|finance|payments|\$55/);
});
