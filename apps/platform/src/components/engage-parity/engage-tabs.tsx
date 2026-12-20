import Link from "next/link";

type Destination = "team" | "calendar" | "messages" | "gear" | "polls" | "files";
type Tab = Readonly<{ destination: Destination; label: string }>;

export type EngageTabReference = Readonly<{
  reference: string;
  tabs: readonly Tab[];
}>;

type Props = {
  config?: EngageTabReference;
  links: Partial<Record<Destination, string | null>>;
  current: Destination;
};

// The reference controls order and copy. Only the workspace supplies accessible destinations.
export function EngageTabs({ config, links, current }: Props) {
  if (!config?.reference.trim() || config.tabs.length !== 4) return null;
  const tabs = [];
  const labels = new Set<string>();
  const routes = new Set<string>();
  for (const { destination, label } of config.tabs) {
    const href = links[destination];
    const text = label.trim();
    const key = text.toLowerCase();
    if (!text || !href || !(/^\/app\//.test(href) || /^#team-(polls|files)$/.test(href))
      || labels.has(key) || routes.has(href)) return null;
    labels.add(key);
    routes.add(href);
    tabs.push(<Link key={destination} href={href} aria-current={destination === current ? "page" : undefined}>{text}</Link>);
  }
  return <nav className="engage-actions" aria-label="Engage">{tabs}</nav>;
}
