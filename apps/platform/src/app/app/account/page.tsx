import { ChildWallet } from "@/components/boss-bucks/child-wallet";
import { integratedReview, isPortalReview } from "@/lib/portal-review";
import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadCurrentAccount } from "@/lib/account/current-account";
import { AdminConsole } from "@/components/admin/console";
import { deletionRequestPath } from "@/lib/account/deletion-request";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  await requireSession("/app/account");
  const { account, superAdministrator } = await loadCurrentAccount();

  if (isPortalReview()) return <section className="panel stack">
    <h1>My BOSS</h1>
    {integratedReview() && <nav className="tabs" aria-label="My BOSS">
      <Link href="/app/families">Family Hub</Link>
      <Link href="/app/teams">My Teams</Link>
      <Link href="/app/people">Kids</Link>
      <Link href="/app/boss-bucks">Boss Bucks Funds</Link>
      <Link href="/app/boss-bucks/discounts">Discounts</Link>
      <Link href="/app/fundraising">Fundraising</Link>
      <Link href="/app/organizations">Organizations</Link>
      <Link href="/app/merchants">Merchants</Link>
      <Link href="/app/merchants/discounts">Merchant discounts</Link>
      <Link href="/organizers">For Organizers</Link>
      <Link href="/es/merchants" lang="es">Para comercios</Link>
      <Link href="/es/trial" lang="es">Prueba de Boss Bucks</Link>
    </nav>}
    {integratedReview() && <ChildWallet />}
    {account.person && <h2>{account.person.label}</h2>}
    {superAdministrator === null && <p role="status">{account.unavailable || account.provisioned
      ? "We could not check your platform role." : "No active profile is linked to this account."}</p>}
    {superAdministrator === false && <p>This account does not have the super administrator role.</p>}
    {superAdministrator && <>
      <p className="eyebrow">Super administrator</p>
      <nav className="tabs" aria-label="Organization reports">
        <Link href="/app/ledger">Ledger</Link>
        <Link href="/app/finance">Finance</Link>
      </nav>
    </>}
  </section>;

  return <>
    <AdminConsole view="account" data={account} />
    {superAdministrator && <p className="record-note">Platform role <strong>Super administrator</strong></p>}
    {account.provisioned && superAdministrator === null && <p role="status" className="record-note">We could not check your platform role. Refresh the page to try again.</p>}
    <nav className="admin-section" aria-label="Shared account settings">
      {superAdministrator && <><Link href="/app/ledger">Organization ledger</Link><Link href="/app/finance">Organization finance</Link></>}
      <Link href={deletionRequestPath}>Account deletion request</Link>
      <Link href="/app/account/guardian-email">Guardian email and consent</Link>
      <Link href="/app/invitations">Invitation preferences and access</Link>
      <Link href="/app/media">Private photos and media</Link>
    </nav>
  </>;
}
