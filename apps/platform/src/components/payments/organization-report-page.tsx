import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { reportFilters, type ReportSearch, type ReportView } from "@/lib/payments/organization";
import { readOrganizationReport } from "@/lib/payments/report";
import { createClient } from "@/lib/supabase/server";
import { OrganizationReportView } from "./organization-report";

export async function OrganizationReportPage({ view, input }: { view: ReportView; input: ReportSearch }) {
  const filters = reportFilters(view, input);
  await requireSession(`/app/${view}${filters?.org ? `?org=${filters.org}` : ""}`);
  if (!filters) return <p role="status">Review the organization and report filters.</p>;

  const admin = await loadAdminView("home", filters.org);
  if (admin.unavailable) return <p role="status">Organizations are temporarily unavailable.</p>;
  if (admin.accessDenied || !admin.provisioned || !admin.organizations.length
    || (filters.org && (admin.organizationId !== filters.org || !admin.organizations.some(o => o.id === filters.org)))) {
    return <p role="status">This organization report is restricted.</p>;
  }

  let report = null;
  if (filters.org) {
    const client = await createClient();
    report = await readOrganizationReport(view, input, (name, query) => client.rpc(name, { query }));
  }
  return <>
    <h1>{view === "ledger" ? "Organization ledger" : "Organization finance"}</h1>
    <form method="get" className="bucks-form">
      <label>Organization
        <select name="org" required defaultValue={filters.org ?? ""}>
          <option value="" disabled>Select an organization</option>
          {admin.organizations.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
      <button className="button button-outline">View report</button>
    </form>
    {report && filters.org && <OrganizationReportView view={view} org={filters.org} report={report} />}
  </>;
}
