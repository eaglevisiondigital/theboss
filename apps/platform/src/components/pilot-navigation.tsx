import Link from "next/link";
import type { AdminViewData } from "../lib/admin/contracts";
import { sponsorOrganizations, sponsorPreviewPath } from "../lib/sponsors/preview";

export function PilotNavigation({ surface, data }: { surface?: string; data: AdminViewData }) {
  if (surface !== "platform" || data.accessDenied || data.unavailable || !data.provisioned || !data.person) return null;
  const scope = data.organizationId;
  const org = scope && data.organizations.find(row => row.id === scope && row.status === "active");
  if (scope && !org) return null;
  const canManage = sponsorOrganizations(surface, data).some(row => !scope || row.id === scope);
  const context = org ? `?org=${encodeURIComponent(org.id)}` : "";
  return <section className="coordination-card pilot-links" aria-labelledby="pilot-title">
    <p className="eyebrow">Synthetic preview</p>
    <h2 id="pilot-title">Calvary founding pilot</h2>
    <p>Explore your team spaces and published games. No live payments or public broadcasts.</p>
    <nav aria-label="Pilot workspace">
      <Link href="/app/engage">Boss Engage</Link>
      <Link href={`/app/fan-experience${context}`}>Fan Experience</Link>
      {canManage && <Link href={`${sponsorPreviewPath}${context}`}>Sponsors and advertising</Link>}
      {org && data.operations.includes("organization_membership.add") &&
        <Link href={`/app/teams/roster${context}`}>Roster review</Link>}
    </nav>
  </section>;
}
