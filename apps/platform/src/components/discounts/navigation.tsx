import Link from "next/link";
import { discountsDealsPath, discountsNearMePath, discountsPath } from "@/lib/discounts/discovery";

const surfaces = [
  ["home", "Home", discountsPath],
  ["deals", "Deals", discountsDealsPath],
  ["near-me", "Near Me", discountsNearMePath],
  ["favorites", "Favorites", discountsPath + "?surface=favorites"],
  ["account", "Account", discountsPath + "?surface=account"],
] as const;

export function DiscountsNavigation({ active, organizationId }: {
  active: (typeof surfaces)[number][0];
  organizationId?: string;
}) {
  return (
    <nav className="bucks-tabs" aria-label="Boss Bucks Discounts">
      {surfaces.map(([key, label, href]) => (
        <Link key={key} aria-current={active === key ? "page" : undefined}
          href={organizationId ? href + (href.includes("?") ? "&" : "?") + new URLSearchParams({org: organizationId}) : href}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
