import Link from "next/link";
import { discountsDealsPath } from "@/lib/discounts/discovery";
import type { MerchantData } from "@/lib/merchants/contracts";
import { sponsorPreviewPath, type sponsorScope } from "@/lib/sponsors/preview";

type Props = NonNullable<Awaited<ReturnType<typeof sponsorScope>>> & { catalog: MerchantData };

export function SponsorPreview({ organizations, selected, catalog }: Props) {
  return <>
    <header className="admin-page-heading">
      <p className="eyebrow muted">Organization preview · {selected.label}</p>
      <h1>Sponsors and advertising</h1>
      <p className="context-caption">Only authorized managers can see these examples. Publishing, tracking and billing are off.</p>
    </header>
    {organizations.length > 1 && <nav className="bucks-tabs" aria-label="Choose an organization">
      {organizations.map(org => <Link key={org.id} className="button button-small button-outline"
        href={sponsorPreviewPath + "?org=" + org.id} aria-current={org.id === selected.id ? "page" : undefined}>
        {org.label}
      </Link>)}
    </nav>}
    <section className="admin-section" aria-labelledby="placements">
      <div className="section-heading">
        <h2 id="placements">Sample placements</h2>
        <p>Collapse either placement to compare the page with the same organic results below.</p>
      </div>
      <details className="create-card" open>
        <summary><span className="plus-mark" aria-hidden="true">+</span>Schedule banner</summary>
        <aside className="workspace-intro" aria-label="Sponsored schedule banner">
          <div>
            <p className="eyebrow"><span className="eyebrow-mark" aria-hidden="true" />Sponsored · Sample</p>
            <h2>Harbor Sports Supply</h2>
            <p>Supporting the {selected.label} season.</p>
          </div>
        </aside>
      </details>
      <details className="create-card" open>
        <summary><span className="plus-mark" aria-hidden="true">+</span>Game day advertisement</summary>
        <aside className="workspace-card" aria-label="Game day advertisement">
          <span className="eyebrow"><span className="eyebrow-mark" aria-hidden="true" />Advertisement · Sample</span>
          <h2>Fieldside Café</h2>
          <p>Meet the team for a postgame lunch.</p>
        </aside>
      </details>
    </section>
    <section className="admin-section" aria-labelledby="organic">
      <div className="section-heading">
        <h2 id="organic">Organic discovery</h2>
        <p>Boss Bucks Discounts returns eligible offers in their original order. Sponsorship has no effect on ranking.</p>
      </div>
      {catalog.unavailable || catalog.restricted
        ? <p role="status">Member offers are unavailable for this account.</p>
        : catalog.offers?.length
          ? <ol className="workflow-steps">{catalog.offers.map(offer =>
            <li key={JSON.stringify([offer.revision_id ?? offer.id, offer.location_id])}>{offer.terms.title}</li>
          )}</ol>
          : <p role="status">No eligible offers to show.</p>}
      <footer className="recovery-actions">
        <Link className="button button-outline button-small" href={discountsDealsPath}>Browse member deals</Link>
      </footer>
    </section>
  </>;
}
