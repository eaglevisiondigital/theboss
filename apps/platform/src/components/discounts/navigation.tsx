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
      {surfaces.map(([key, label, href]) => {
        const target = organizationId ? href + (href.includes("?") ? "&" : "?") +
          new URLSearchParams({ org: organizationId }) : href;
        const current = active === key ? "page" : undefined;
        // Permissions-Policy is attached to the rendered document, so entering
        // or leaving the geolocation page requires a document navigation.
        if (key === "near-me" || active === "near-me") {
          return <a key={key} aria-current={current} href={target}>{label}</a>;
        }
        return <Link key={key} aria-current={current} href={target}>{label}</Link>;
      })}
    </nav>
  );
}
