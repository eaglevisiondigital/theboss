import Link from "next/link";
import { discountsDealsPath, discountsNearMePath, discountsPath } from "@/lib/discounts/discovery";

const surfaces = [
  ["home", "Home", discountsPath],
  ["deals", "Deals", discountsDealsPath],
  ["near-me", "Near Me", discountsNearMePath],
  ["favorites", "Favorites", discountsPath + "?surface=favorites"],
  ["account", "Account", discountsPath + "?surface=account"],
] as const;

export type DiscountsSurface = (typeof surfaces)[number][0];

const icons: Record<DiscountsSurface, string> = {
  home: "m3 10 9-7 9 7M5 9v11h5v-6h4v6h5V9",
  deals: "M3 12l9-9h8v8l-9 9zM16 7h.01",
  "near-me": "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  favorites: "M12 21 3 12a5.5 5.5 0 0 1 9-6 5.5 5.5 0 0 1 9 6z",
  account: "M16 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM4 21v-2a8 8 0 0 1 16 0v2z",
};

export function DiscountsNavigation({ active, organizationId }: {
  active: DiscountsSurface;
  organizationId?: string;
}) {
  return (
    <nav className="discounts-bottom-nav" aria-label="Boss Bucks Discounts">
      {surfaces.map(([key, label, href]) => {
        const target = organizationId ? href + (href.includes("?") ? "&" : "?") +
          new URLSearchParams({ org: organizationId }) : href;
        const current = active === key ? "page" : undefined;
        const content = <><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[key]} /></svg>{label}</>;
        // Permissions-Policy is attached to the rendered document, so entering
        // or leaving the geolocation page requires a document navigation.
        if (key === "near-me" || active === "near-me") {
          return <a key={key} aria-current={current} href={target}>{content}</a>;
        }
        return <Link key={key} aria-current={current} href={target}>{content}</Link>;
      })}
    </nav>
  );
}
