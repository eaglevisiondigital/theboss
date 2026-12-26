import { parseOrganizationFinance, parseWalletReports, reportFilters, type ReportView, type ReportSearch } from "./organization";

type ReadReport = (
  rpc: "boss_payments_read" | "boss_bucks_read",
  query: Record<string, string>,
) => PromiseLike<{ data: unknown; error: { code?: string } | null }>;

async function read<T>(request: () => ReturnType<ReadReport>, parse: (value: unknown) => T | null) {
  try {
    const { data, error } = await request();
    if (error) return { state: error.code === "PT403" || error.code === "42501" ? "restricted" as const : "unavailable" as const };
    const report = parse(data);
    if (report !== null) return { state: "ready" as const, data: report };
  } catch {
    // Keep server errors out of the page and distinguish them from an empty report.
  }
  return { state: "unavailable" as const };
}

export async function readOrganizationReport(view: ReportView, input: ReportSearch, rpc: ReadReport) {
  const filters = reportFilters(view, input);
  if (!filters?.org) return null;
  const { before, report_after } = filters, org = filters.org;
  const query = { mode: "organization", organization_id: org };
  // The database checks the two permissions independently. Never fall back to a family query.
  const [finance, wallets] = await Promise.all([
    read(() => rpc("boss_payments_read", { ...query, ...(before && { before }) }), value => parseOrganizationFinance(value, org)),
    view === "ledger" ? read(() => rpc("boss_bucks_read", { ...query, ...(report_after && { report_after_id: report_after }) }),
      value => parseWalletReports(value, org)) : null,
  ]);
  return { finance, wallets };
}

export type OrganizationReport = NonNullable<Awaited<ReturnType<typeof readOrganizationReport>>>;
