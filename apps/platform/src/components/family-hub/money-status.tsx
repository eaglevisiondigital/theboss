import Link from "next/link";
import { bucksMoney } from "@/lib/boss-bucks/money";
import { discountDate } from "@/lib/discounts/contracts";
import { familyMoneyStatusPath, type FamilyMoneyStatusResult } from "@/lib/family-hub/money-status";

export function FamilyMoneyStatusView({ result }: { result: FamilyMoneyStatusResult }) {
  if (result.state !== "ready") return <>
    <h1>Boss Bucks family account</h1>
    <p role="status">{result.state === "restricted" ? "This family money status is restricted." : "Family money status is temporarily unavailable."}</p>
    {result.state === "restricted" && <Link href={familyMoneyStatusPath}>Return to money status</Link>}
  </>;

  const { household_id, households, wallets, discounts, fundraising } = result.data;
  const household = households.find(item => item.id === household_id);

  return <>
    <h1>Boss Bucks family account</h1>
    {household && <p>Household · {household.name}</p>}
    {household && households.length > 1 && (
      <form action={familyMoneyStatusPath} method="get" className="bucks-form" aria-label="Select a household">
        <label>Household
          <select name="household" defaultValue={household.id}>
            {households.map((item, index) => <option key={item.id} value={item.id}>
              {item.name}{households.filter(other => other.name === item.name).length > 1 ? ` (${index + 1})` : ""}
            </option>)}
          </select>
        </label>
        <button type="submit" className="button button-outline">View household</button>
      </form>
    )}

    <section className="admin-section" aria-labelledby="money-status-wallet">
      <h2 id="money-status-wallet">Boss Bucks Wallet</h2>
      <p>Noncash credit for approved expenses with the originating organization.</p>
      {wallets.length > 0 ? <ul className="bucks-activity">{wallets.map(wallet => <li key={wallet.id}>
        <div>
          <strong>{wallet.currency} · {bucksMoney(wallet.available_minor, wallet.currency)} available</strong>
          {wallet.organizations.map(org => <p key={org.id}>{org.name} · {bucksMoney(org.available_minor, wallet.currency)}</p>)}
        </div>
        <Link href={`/app/boss-bucks?wallet=${wallet.id}`}>View {wallet.currency} Wallet</Link>
      </li>)}</ul> : <p>No authorized household Wallet is available.</p>}
    </section>

    <section className="admin-section" aria-labelledby="money-status-discounts">
      <h2 id="money-status-discounts">Discounts memberships</h2>
      {discounts.length > 0 ? <ul className="bucks-activity">{discounts.map(discount => <li key={discount.id}>
        <div>
          <strong>{discount.name}</strong>
          <p>{discount.subject_type === "person" ? "Personal" : "Household"} · {discount.state}
            {discount.tier && ` · ${discount.tier} coverage`}
            {discount.ends_at && ` · Ends ${discountDate(discount.ends_at)}`}
          </p>
        </div>
      </li>)}</ul> : <p>No Discounts memberships are available in this view.</p>}
      <Link href="/app/boss-bucks/discounts">View Discounts memberships</Link>
    </section>

    <section className="admin-section" aria-labelledby="money-status-fundraising">
      <h2 id="money-status-fundraising">Confirmed fundraising progress</h2>
      {fundraising.length > 0 ? <ul className="bucks-activity">{fundraising.map(fundraiser => <li key={fundraiser.id}>
        <div><strong>{fundraiser.campaign}</strong><p>{fundraiser.participant}</p></div>
        <strong>{fundraiser.currency} · {bucksMoney(fundraiser.confirmed_minor, fundraiser.currency)} confirmed</strong>
      </li>)}</ul> : <p>No authorized fundraising progress is linked to this household.</p>}
      <Link href="/app/fundraising?view=family">View family fundraising</Link>
    </section>
  </>;
}
