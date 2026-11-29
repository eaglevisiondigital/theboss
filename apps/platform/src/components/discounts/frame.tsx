import Link from "next/link";
import type { ReactNode } from "react";
import { discountsDealsPath, discountsPath } from "@/lib/discounts/discovery";
import { DiscountsNavigation, type DiscountsSurface } from "./navigation";
import "./presentation.css";

export function DiscountsFrame({ active, organizationId, children }: {
  active: DiscountsSurface;
  organizationId?: string;
  children: ReactNode;
}) {
  const query = organizationId ? "?" + new URLSearchParams({ org: organizationId }) : "";

  return (
    <div className="discounts-frame">
      <header className="discounts-header">
        <details className="discounts-menu">
          <summary aria-label="Open Discounts menu"><span aria-hidden="true">☰</span></summary>
          <div>
            <Link href="/app">Boss workspace</Link>
            <Link href={discountsDealsPath + query}>Browse deals</Link>
            <form action="/auth/logout" method="post">
              <button type="submit">Sign out</button>
            </form>
          </div>
        </details>
        <Link className="discounts-brand" href={discountsPath + query} aria-label="Boss Bucks Discounts home">
          <span className="discounts-brand-mark" aria-hidden="true">B</span>
          <span>Boss Bucks<small>Discounts</small></span>
        </Link>
        <Link className="discounts-search" aria-label="Search deals" href={discountsDealsPath + query + "#merchant-directory"}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
        </Link>
        {active === "home" && <p>Local deals. Bigger savings.</p>}
      </header>
      <div className="discounts-content">{children}</div>
      <DiscountsNavigation active={active} organizationId={organizationId} />
    </div>
  );
}
