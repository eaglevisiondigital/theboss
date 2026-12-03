import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { loadDiscounts } from "@/lib/discounts/data";
import { discountsQuery } from "@/lib/discounts/input";
import { uuid } from "@/lib/communications/input";
import { discountsPath, discountsSurface } from "@/lib/discounts/discovery";
import { loadDiscountDirectory } from "@/lib/discounts/discovery-data";
import { DiscountsConsole } from "@/components/discounts/console";
import { DiscountMerchants } from "@/components/discounts/discovery";
import { DiscountsFrame } from "@/components/discounts/frame";
import { DiscountsHome } from "@/components/discounts/home";
import { loadMerchants } from "@/lib/merchants/data";
import { deletionRequestPath } from "@/lib/account/deletion-request";

export const metadata: Metadata = { title: "Boss Bucks Discounts" };
export const dynamic = "force-dynamic";

export default async function DiscountsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const input = await searchParams;
  const org = uuid(input.org) ? input.org : undefined;
  const membershipLink = input.view !== undefined || input.path !== undefined ||
    input.membership !== undefined || input.before !== undefined ||
    input.fundraiser !== undefined || input.order !== undefined;
  const surface = membershipLink ? "account" : discountsSurface(input.surface);
  await requireSession(surface === "home" ? discountsPath : discountsPath + "?surface=" + surface);

  if (surface === "home") {
    const marketId = uuid(input.market_id) ? input.market_id : undefined;
    const catalog = await loadMerchants({ mode: "consumer", ...(marketId ? { market_id: marketId } : {}), limit: 4 });
    return (
      <DiscountsFrame active="home" organizationId={org}>
        <DiscountsHome offers={catalog.offers ?? []} markets={catalog.markets ?? []} marketId={marketId} organizationId={org}
          unavailable={catalog.unavailable || catalog.restricted} />
      </DiscountsFrame>
    );
  }

  if (surface === "favorites") {
    return (
      <DiscountsFrame active="favorites" organizationId={org}>
        <section aria-labelledby="favorites-heading">
          <h1 id="favorites-heading">Favorites</h1>
          <DiscountMerchants hits={await loadDiscountDirectory({ browse_scope: "favorites" })}
            empty="Your favorite merchants will appear here." />
        </section>
      </DiscountsFrame>
    );
  }

  const admin = await loadAdminView("home", input.org);
  const accountOrg = org ?? admin.organizationId ?? undefined;
  const query = discountsQuery({ ...input, ...(accountOrg ? { org: accountOrg } : {}) });
  if (!query) return <p role="status">Review the membership filters.</p>;
  const data = await loadDiscounts(query);
  const suffix = accountOrg ? `?org=${accountOrg}` : "";
  return (
    <DiscountsFrame active="account" organizationId={accountOrg}>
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
      <DiscountsConsole data={data} organizationId={accountOrg} path={typeof input.path === "string" ? input.path : undefined} />
    </DiscountsFrame>
  );
}
