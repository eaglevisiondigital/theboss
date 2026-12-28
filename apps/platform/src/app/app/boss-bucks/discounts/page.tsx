import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { loadDiscounts } from "@/lib/discounts/data";
import { discountsQuery } from "@/lib/discounts/input";
import { uuid } from "@/lib/communications/input";
import { discountsPath, discountsSurface, discountsTeam } from "@/lib/discounts/discovery";
import { loadDiscountDirectory, loadDiscountOffers } from "@/lib/discounts/discovery-data";
import { DiscountsConsole } from "@/components/discounts/console";
import { DiscountMerchants } from "@/components/discounts/discovery";
import { DiscountsFrame } from "@/components/discounts/frame";
import { DiscountExpiryReminders } from "@/components/discounts/expiry-reminders";
import { discountReminderPreference } from "@/lib/discounts/reminders";
import { expiryPushConfig } from "@/lib/discounts/expiry-push";
import { updateDiscountReminderPreference, updateExpiryPushSubscription } from "./reminder-actions";
import { DiscountsHome } from "@/components/discounts/home";
import { loadEngageTeams } from "@/lib/engage-parity/data";
import { deletionRequestPath } from "@/lib/account/deletion-request";

export const metadata: Metadata = { title: "Boss Bucks Discounts" };
export const dynamic = "force-dynamic";

export default async function DiscountsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams;
  const org = uuid(input.org) ? input.org : undefined;
  const teamId = discountsTeam(input.team);
  const membershipLink = input.view !== undefined || input.path !== undefined ||
    input.membership !== undefined || input.before !== undefined ||
    input.fundraiser !== undefined || input.order !== undefined;
  const surface = membershipLink ? "account" : discountsSurface(input.surface);
  await requireSession(surface === "home" ? discountsPath : discountsPath + "?surface=" + surface);
  if (teamId === null) return <p role="status">Choose a valid team context.</p>;

  if (surface === "home") {
    const marketId = uuid(input.market_id) ? input.market_id : undefined;
    const [catalog, teams] = await Promise.all([
      loadDiscountOffers({ mode: "consumer", ...(marketId ? { market_id: marketId } : {}), limit: 4 }, teamId),
      loadEngageTeams(),
    ]);
    return (
      <DiscountsFrame active="home" organizationId={org} teamId={teamId} teams={teams}>
        <DiscountsHome offers={catalog.offers ?? []} markets={catalog.markets ?? []} marketId={marketId} organizationId={org} teamId={teamId}
          unavailable={catalog.unavailable || catalog.restricted} />
      </DiscountsFrame>
    );
  }

  if (surface === "favorites") {
    const [hits, teams] = await Promise.all([loadDiscountDirectory({ browse_scope: "favorites" }, teamId), loadEngageTeams()]);
    return (
      <DiscountsFrame active="favorites" organizationId={org} teamId={teamId} teams={teams}>
        <section aria-labelledby="favorites-heading">
          <h1 id="favorites-heading">Favorites</h1>
          <DiscountMerchants hits={hits} organizationId={org} teamId={teamId}
            empty="Your favorite merchants will appear here." />
        </section>
      </DiscountsFrame>
    );
  }

  const admin = await loadAdminView("home", input.org);
  const accountOrg = org ?? admin.organizationId ?? undefined;
  const query = discountsQuery({ ...input, ...(accountOrg ? { org: accountOrg } : {}) });
  if (!query) return <p role="status">Review the membership filters.</p>;
  const [data, reminderPreference] = await Promise.all([
    loadDiscounts(query),
    query.mode === "consumer" ? discountReminderPreference() : Promise.resolve(null),
  ]);
  const suffix = accountOrg ? `?org=${accountOrg}` : "";
  return (
    <DiscountsFrame active="account" organizationId={accountOrg} teamId={teamId}>
      <h1>Account</h1>
      <nav className="bucks-tabs" aria-label="Your membership and Wallet">
        <Link href={`/app/boss-bucks${suffix}`}>Wallet: earned fundraising value</Link>
        <Link href={`${discountsPath}?surface=account${accountOrg ? `&org=${accountOrg}` : ""}`}
          aria-current={input.view !== "organization" ? "page" : undefined}>Membership access</Link>
        <Link href={`${discountsPath}?view=organization${accountOrg ? `&org=${accountOrg}` : ""}`}>Products &amp; inventory</Link>
        <Link href={deletionRequestPath}>Account deletion request</Link>
      </nav>
      {input.view === "organization" && <form method="get" className="discount-form">
        <input type="hidden" name="view" value="organization" />
        <label>Organization<select name="org" defaultValue={accountOrg}>
          {admin.organizations.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select></label>
        <button className="button button-outline">View products</button>
      </form>}
      {input.renewal === "info" && !data.restricted && !data.unavailable &&
        data.mode === "consumer" && data.memberships.some(member => member.id === input.membership && !member.effective.available && member.effective.state === "expired") &&
        <section className="discount-panel" id="membership-renewal" aria-labelledby="membership-renewal-heading">
          <h2 id="membership-renewal-heading">Membership renewal</h2>
          <p>This membership has expired. Renewal and reactivation are currently unavailable here.</p>
          <p>When you renew, the team or organization that sold your membership keeps the credit, even without an active fundraiser.</p>
          <Link href={`${discountsPath}?surface=account`}>View your memberships</Link>
        </section>}
      {data.mode === "consumer" && !data.restricted && !data.unavailable &&
        <DiscountExpiryReminders enabled={reminderPreference} onChange={updateDiscountReminderPreference}
          pushPublicKey={expiryPushConfig()?.vapid.publicKey} onDeviceChange={updateExpiryPushSubscription}
          notice={input.reminders === "saved" || input.reminders === "unavailable" ? input.reminders : undefined} />}
      <DiscountsConsole data={data} organizationId={accountOrg} path={typeof input.path === "string" ? input.path : undefined} />
    </DiscountsFrame>
  );
}
