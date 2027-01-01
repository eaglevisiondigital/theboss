import Link from "next/link";
import { basePath } from "@/lib/merchant-discounts/contracts";
import { Office } from "@/components/merchant-discounts/office";
import { DealCard, MerchantCheck } from "@/components/merchant-discounts/cards";
import { uuid } from "@/lib/communications/input";
import { loadOffice } from "@/lib/merchant-discounts/data";
import { notices } from "@/lib/merchant-discounts/responses";
import { confirm, save } from "./actions";
import styles from "./discounts.module.css";

export default async function BackOffice({ searchParams }: PageProps<"/app/merchants/discounts">) {
  const { merchant_id, status, preview, start } = await searchParams;
  if (merchant_id !== undefined && !uuid(merchant_id)) return <p role="alert">Choose a business from the back office.</p>;
  const data = await loadOffice(merchant_id);
  if (!data) return <p role="alert">We could not open the TEST back office for this account.</p>;
  const merchant = data.merchant;
  const counters = data.locations.filter(location => location.can_redeem);
  const selected = data.deals.find(d => d.id === preview);
  const deals = selected ? [selected, ...data.deals.filter(d => d !== selected)] : data.deals;
  const cards = deals.flatMap(deal => data.locations.filter(location => deal.location_ids.includes(location.id))
    .map(location => ({ deal, location })));
  const offset = typeof start === "string" && /^\d+$/.test(start) && Number(start) < cards.length ? Number(start) : 0;
  const page = (n: number) => basePath + "?" + new URLSearchParams({
    merchant_id: merchant?.id ?? "", start: String(n), ...(selected && { preview: selected.id }),
  }) + "#cards";
  return <>
    <h1>Merchant discounts</h1>
    {typeof status === "string" && Object.hasOwn(notices, status) &&
      <p role="status" className={styles.status}>{notices[status as keyof typeof notices]}</p>}
    <Office data={data} action={save} />
    {counters.length > 0 && <section className={styles.group}>
      <h2>Confirm a redemption</h2>
      <div className={styles.grid}>
        {counters.map(location => <div className={styles.check} key={location.id}>
          <h3>{location.name} · {location.city}</h3>
          <MerchantCheck action={confirm} locationId={location.id} />
        </div>)}
      </div>
    </section>}
    {merchant && cards.length > 0 && <section id="cards" className={styles.group}>
      <h2>Generated cards by location</h2>
      <div className={styles.grid}>
        {cards.slice(offset, offset + 6).map(({ deal, location }) =>
          <DealCard key={deal.id + location.id} deal={deal} merchant={merchant} location={location} />)}
      </div>
      {cards.length > 6 && <nav className={styles.controls} aria-label="Card previews">
        {offset > 0 && <Link href={page(Math.max(0, offset - 6))}>Previous cards</Link>}
        <span>{offset + 1} to {Math.min(offset + 6, cards.length)} of {cards.length}</span>
        {offset + 6 < cards.length && <Link href={page(offset + 6)}>More cards</Link>}
      </nav>}
    </section>}
  </>;
}
