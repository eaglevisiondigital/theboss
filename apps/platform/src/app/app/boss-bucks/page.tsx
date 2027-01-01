import { ChildWallet } from "@/components/boss-bucks/child-wallet";
import { integratedReview } from "@/lib/portal-review";
import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { loadBucks } from "@/lib/boss-bucks/data";
import { bucksQuery } from "@/lib/boss-bucks/input";
import { BucksConsole } from "@/components/boss-bucks/console";
import { familyMoneyStatusPath } from "@/lib/family-hub/money-status";
export const metadata: Metadata = { title: "Boss Bucks Wallet" };
export const dynamic = "force-dynamic";
export default async function BucksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireSession("/app/boss-bucks");
  const input = await searchParams;
  if (integratedReview()) return <><h1>Boss Bucks Wallet</h1><ChildWallet child={input.child} account={input.account} /></>;
  const admin = await loadAdminView("home", input.org);
  const organization = input.view === "organization";
  const org = typeof input.org === "string" ? input.org : admin.organizationId ?? undefined;
  const query = bucksQuery({ ...input, org: input.org ?? org }, organization);
  if (!query) return <p role="status">Review the wallet filters.</p>;
  const data = organization && !query.organization_id ? null : await loadBucks(query);
  return <>
    <h1>Boss Bucks Wallet</h1>
    <nav className="bucks-tabs" aria-label="Wallet views">
      <Link href="/app/boss-bucks">Family wallet</Link>
      <Link href={familyMoneyStatusPath}>Money status</Link>
      <Link href="/app/boss-bucks/discounts">Discounts memberships</Link>
      <Link href={`/app/boss-bucks?view=organization${org ? `&org=${org}` : ""}`}>Organization report</Link>
      {org && data?.mode === "organization" && !data.restricted && !data.unavailable && <Link href={`/app/ledger?org=${org}`}>Ledger</Link>}
    </nav>
    {organization && <form method="get" className="bucks-form">
      <input type="hidden" name="view" value="organization" />
      <label>Organization<select name="org" defaultValue={org}>{admin.organizations.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
      <button className="button button-outline">View organization</button>
    </form>}
    {data ? <BucksConsole data={data} filters={Object.fromEntries(Object.entries(input).filter((entry): entry is [string, string] => typeof entry[1] === "string"))}
      walletId={typeof query.wallet_id === "string" ? query.wallet_id : undefined} organizationId={organization ? org : undefined} /> : <p role="status">Select an organization.</p>}
  </>;
}
