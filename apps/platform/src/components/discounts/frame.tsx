import Link from "next/link";
import type { ReactNode } from "react";
import { discountsDealsPath, discountsPath, discountsScopedHref } from "@/lib/discounts/discovery";
import { DiscountsNavigation, type DiscountsSurface } from "./navigation";
import { DiscountsTeamSwitch } from "./team-switch";
import "./presentation.css";

export function DiscountsFrame({ active, organizationId, teamId, teams = [], children }: {
  active: DiscountsSurface;
  organizationId?: string;
  teamId?: string;
  teams?: { id: string; name: string }[];
  children: ReactNode;
}) {
  const href = (path: string) => discountsScopedHref(path, organizationId, teamId);

  return (
    <div className="discounts-frame">
      <header className="discounts-header">
        <details className="discounts-menu">
          <summary aria-label="Open Discounts menu"><span aria-hidden="true">☰</span></summary>
          <div>
            <Link href="/app">Boss workspace</Link>
            <Link href={href(discountsDealsPath)}>Browse deals</Link>
            <form action="/auth/logout" method="post">
              <button type="submit">Sign out</button>
            </form>
          </div>
        </details>
        <Link className="discounts-brand" href={href(discountsPath)} aria-label="Boss Bucks Discounts home">
          <span className="discounts-brand-mark" aria-hidden="true">B</span>
          <span>Boss Bucks<small>Discounts</small></span>
        </Link>
        <Link className="discounts-search" aria-label="Search deals" href={href(discountsDealsPath + "#merchant-directory")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
        </Link>
        {active === "home" && <p>Local deals. Bigger savings.</p>}
      </header>
      <div className="discounts-content">
        {active !== "account" && <DiscountsTeamSwitch organizationId={organizationId} teamId={teamId} teams={teams} />}
        {children}
      </div>
      <DiscountsNavigation active={active} organizationId={organizationId} teamId={teamId} />
    </div>
  );
}
