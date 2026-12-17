import type { AdminViewData } from "../admin/contracts";
import { uuidPattern } from "../admin/input";

export const sponsorPreviewPath = "/app/sponsors";

export function sponsorOrganizations(surface: string | undefined, data: AdminViewData) {
  if (surface !== "platform" || !data.provisioned || !data.person || data.unavailable || data.accessDenied) return [];
  // admin_contexts projects organization.manage as a per-organization operation.
  return data.organizations
    .filter(org => org.status === "active" && org.operations?.includes("organization.update"))
    .map(({ id, label }) => ({ id, label }));
}

export async function sponsorScope(
  surface: string | undefined,
  org: unknown,
  read: (id?: string) => Promise<AdminViewData>,
) {
  if (surface !== "platform" || (org !== undefined && (typeof org !== "string" || !uuidPattern.test(org)))) return null;
  const requested = org?.toLowerCase();
  const data = await read(requested);
  if (data.organizationId !== (requested ?? null)) return null;
  const organizations = sponsorOrganizations(surface, data);
  // Never fall back to a different organization when the requested one is denied.
  const selected = requested ? organizations.find(row => row.id === requested) : organizations[0];
  return selected ? { organizations, selected } : null;
}
