import type { Metadata } from "next";
import Image from "next/image";
import { copy } from "@/components/member/format";
import { Brand } from "@/components/brand";
import { ProfitCalculator } from "@/components/fundraising/profit-calculator";
import { CARD_PRICE, CARD_TIERS } from "@/lib/fundraising/card-projection";
import "./organizers.css";

export const metadata: Metadata = {
  title: "Boss Bucks Fundraisers for Organizers",
  description: "Estimate what a Boss Bucks card fundraiser could cover for your team, school or homeschool group.",
};

const examples = [
  {
    title: "Coaches",
    icon: <path d="M9 3a3 3 0 0 0 6 0l6 3-2 5-3-1v11H8V10l-3 1-2-5z" />,
    cost: "If uniforms and tournament fees cost $1,000, 20 players could aim for 5 cards each.",
  },
  {
    title: "Athletic directors",
    icon: <>
      <rect x="4" y="3" width="16" height="16" rx="3" />
      <path d="M4 7h16M4 13h16M8 16h1m6 0h1M7 19v2m10-2v2" />
    </>,
    cost: "If travel and equipment cost $2,000, a team of 25 could aim for 8 cards each.",
  },
  {
    title: "Homeschool leaders",
    icon: <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />,
    cost: "If curriculum and field trips cost $600, 10 families could aim for 6 cards each.",
  },
];

export default function OrganizersPage() {
  const surface = process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;

  return (
    <div className="public-page organizers">
      <header>
        <div className="organizer-nav">
          <Brand previewSurface={surface} />
          <nav aria-label="Primary navigation">
            <a href="#organizers" aria-current="page">For Organizers</a>
            <a href="#costs">What It Covers</a>
            <a href="#calculator" className="organizer-action">Profit Calculator <span aria-hidden="true">›</span></a>
          </nav>
        </div>
      </header>
      <main id="main-content">
        <section className="organizer-hero" id="organizers" aria-labelledby="organizer-title">
          <Image src="/images/approved/hero-team-single-b.webp" alt="" width={2048} height={768} unoptimized preload />
          <div className="organizer-intro">
            <h1 id="organizer-title">Plan a <br /><span>Boss Bucks</span><br /> fundraiser.</h1>
            <p>
              Supporters would buy a <sup>$</sup>{CARD_PRICE} discount card. Depending on how many you sell, your group
              could put <sup>$</sup>{CARD_TIERS[0].perCard} to <sup>$</sup>{CARD_TIERS[CARD_TIERS.length - 1].perCard} per card toward travel, uniforms or field trips.
            </p>
            <a href="#calculator" className="organizer-action">Estimate Your Profit <span aria-hidden="true">↓</span></a>
            <p className="organizer-status">BOSS is not live and is not processing funds.</p>
          </div>
        </section>
        <ProfitCalculator />
        <section className="organizer-costs" id="costs" aria-labelledby="costs-title">
          <h2 id="costs-title">What could it <span>cover?</span></h2>
          <p>These examples use the starting rate of <sup>$</sup>{CARD_TIERS[0].perCard} per card.</p>
          <div className="cost-examples">
            {examples.map(({ title, icon, cost }) => (
              <article key={title}>
                <svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>
                <h3>{title}</h3>
                <p>{copy(cost)}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <div className="organizer-nav">
          <Brand previewSurface={surface} />
          <a href="#costs">What It Covers</a>
          <a href="#main-content">Back to Top <span aria-hidden="true">↑</span></a>
        </div>
      </footer>
    </div>
  );
}
