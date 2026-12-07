import Link from "next/link";
import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { AdminConsole } from "@/components/admin/console";

export const metadata: Metadata = { title: "Organizations" };

export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession("/app/organizations");
  const query = await searchParams;
  const search = typeof query.q === "string" ? query.q : undefined;
  const data = await loadAdminView("organizations", typeof query.org === "string" ? query.org : undefined, search);
  const org = data.organizationId;
  const canManage = data.records.organizations?.some(record => record.id === org && record.operations?.includes("organization.update"));
  return <>
    {org && canManage && <nav className="game-form-footer" aria-label="Engage organization settings">
      <Link className="button button-outline button-small" href={`/app/organizations/${org}/video`}>YouTube archive</Link>
      <Link className="button button-outline button-small" href={`/app/website-widgets?org=${org}`}>Website widgets</Link>
      <Link className="button button-outline button-small" href={`/app/volunteers/background-checks?org=${org}`}>Background checks</Link>
    </nav>}
    <AdminConsole view="organizations" data={data} query={search} />
  </>;
}
