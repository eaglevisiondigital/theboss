import { paymentRecord, uuid } from "./input";

export type ReportView = "ledger" | "finance";
export type ReportSearch = Record<string, string | string[] | undefined>;

export function reportFilters(view: ReportView, input: ReportSearch) {
  const { org, before, report_after } = input;
  if (Object.keys(input).some(key => key !== "org" && (view !== "ledger" || !["before", "report_after"].includes(key)))) return null;
  if ((org !== undefined && !uuid(org)) || (before !== undefined && !uuid(before))
    || (report_after !== undefined && !uuid(report_after)) || (!org && (before || report_after))) return null;
  return { org: org?.toLowerCase(), before, report_after };
}

const currency = (v: unknown): v is string => typeof v === "string" && /^[A-Z]{3}$/.test(v);
// The database serializes minor units as strings, including totals above MAX_SAFE_INTEGER.
const amount = (v: unknown): v is string => typeof v === "string" && /^(0|[1-9][0-9]{0,18})$/.test(v);
const timestamp = (v: unknown): v is string => typeof v === "string" && Number.isFinite(Date.parse(v));
const label = (v: unknown): v is string => typeof v === "string" && /^[a-z_]{1,64}$/.test(v);

function rows<T>(value: unknown, limit: number, org: string, project: (row: Record<string, unknown>) => T | null) {
  if (!Array.isArray(value) || value.length > limit) return null;
  const result: T[] = [];
  for (const item of value) {
    if (!paymentRecord(item) || ("organization_id" in item && item.organization_id !== org)) return null;
    const row = project(item);
    if (row === null) return null;
    result.push(row);
  }
  return result;
}

// Only return the read-only fields needed by the reports. Account setup, merchant
// routing and mutation permissions belong to the existing payments console.
export function parseOrganizationFinance(value: unknown, organizationId: string) {
  if (!uuid(organizationId) || !paymentRecord(value) || value.mode !== "organization"
    || value.organization_id !== organizationId.toLowerCase()) return null;
  const org = value.organization_id;
  const settlement = rows(value.settlement, 100, org, row => {
    const { payment_id, method, purpose, mode, state, currency: code, gross_minor, principal_minor, refunded_minor, organization_payable_minor } = row;
    if (!uuid(payment_id) || !label(method) || !label(purpose) || !label(mode) || !label(state) || !currency(code)
      || !amount(gross_minor) || !amount(principal_minor) || !amount(refunded_minor) || !amount(organization_payable_minor)) return null;
    return { payment_id, method, purpose, mode, state, currency: code, gross_minor, principal_minor, refunded_minor, organization_payable_minor };
  });
  const available = rows(value.available, 100, org, row => currency(row.currency) && amount(row.amount_minor)
    ? { currency: row.currency, amount_minor: row.amount_minor } : null);
  const requests = rows(value.requests, 50, org, row => uuid(row.id) && currency(row.currency) && amount(row.amount_minor)
    && label(row.state) && timestamp(row.created_at)
    ? { id: row.id, currency: row.currency, amount_minor: row.amount_minor, state: row.state, created_at: row.created_at } : null);
  const deficits = rows(value.deficits, 50, org, row => uuid(row.id) && currency(row.currency) && amount(row.remaining_minor)
    ? { id: row.id, currency: row.currency, remaining_minor: row.remaining_minor } : null);
  const reconciliation = rows(value.reconciliation, 100, org, row => uuid(row.id) && label(row.state) && timestamp(row.created_at)
    ? { id: row.id, state: row.state, created_at: row.created_at } : null);
  if (!settlement || !available || !requests || !deficits || !reconciliation) return null;
  return { mode: "organization" as const, organization_id: org, settlement, available, requests, deficits, reconciliation };
}

export type OrganizationFinance = NonNullable<ReturnType<typeof parseOrganizationFinance>>;

// boss_bucks_read returns organization-scoped reports without an organization_id
// at the top level. Only the organization RPC branch checks wallet reporting access.
export function parseWalletReports(value: unknown, organizationId: string) {
  if (!uuid(organizationId) || !paymentRecord(value) || value.mode !== "organization"
    || ("organization_id" in value && value.organization_id !== organizationId.toLowerCase())) return null;
  return rows(value.reports, 100, organizationId.toLowerCase(), row => {
    const { wallet_id, household, currency: code, issued_minor, available_minor, accepted_minor, reversed_minor, expired_minor, restored_minor, recovery_minor } = row;
    if (!uuid(wallet_id) || typeof household !== "string" || !currency(code) || !amount(issued_minor) || !amount(available_minor)
      || !amount(accepted_minor) || !amount(reversed_minor) || !amount(expired_minor) || !amount(restored_minor) || !amount(recovery_minor)) return null;
    return { wallet_id, household, currency: code, issued_minor, available_minor, accepted_minor, reversed_minor, expired_minor, restored_minor, recovery_minor };
  });
}

export type WalletReports = NonNullable<ReturnType<typeof parseWalletReports>>;
