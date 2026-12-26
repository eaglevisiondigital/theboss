"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { uuid } from "@/lib/payments/input";

// The profile, document and wallet glyphs from the approved portal.
const icons = {
  Account: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 1 0 0 9M4 21a8 7 0 0 1 16 0Z",
  Ledger: "M6 2h9l4 5v15H5V2h1m9 0v6h4M9 12h6M9 16h5",
  Finance: "M4 7V5l13-2v4M3 7h18v13H3zM21 11h-6v5h6",
};

export function ReviewNavigation({ superAdministrator }: { superAdministrator: boolean }) {
  const pathname = usePathname();
  const organizations = useSearchParams()?.getAll("org") ?? [];
  const scope = organizations.length === 1 && uuid(organizations[0]) ? `?org=${organizations[0]}` : "";
  const items = superAdministrator === true ? ["Account", "Ledger", "Finance"] as const : ["Account"] as const;
  return <nav className="rail" aria-label="Portal">
    {items.map(label => {
      const path = `/app/${label.toLowerCase()}`;
      return <Link key={label} href={label === "Account" ? path : path + scope}
        aria-current={path === pathname ? "page" : undefined}>
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[label]} /></svg>
        {label}
      </Link>;
    })}
  </nav>;
}
