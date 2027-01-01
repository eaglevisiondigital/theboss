"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSearchParams } from "next/navigation";
import type { AdminNavigation } from "@/lib/admin/contracts";

export function AppNavigation({ navigation = [], calendarAvailable = false, registrationAvailable = false, communicationsAvailable = false, notificationsAvailable = false, attendanceAvailable = false, volunteersAvailable = false, gamesAvailable = false, rankingsAvailable = false, athleteProfilesAvailable = false, tournamentsAvailable = false, fundraisingAvailable = false }: { navigation?: AdminNavigation[]; calendarAvailable?: boolean; registrationAvailable?: boolean; communicationsAvailable?: boolean; notificationsAvailable?: boolean; attendanceAvailable?: boolean; volunteersAvailable?: boolean; gamesAvailable?: boolean; rankingsAvailable?: boolean; athleteProfilesAvailable?: boolean; tournamentsAvailable?: boolean; fundraisingAvailable?: boolean }) {
  const pathname = usePathname();
  const organization = useSearchParams().get("org");
  const context = organization && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(organization) ? `?org=${organization}` : "";
  const labels: Record<AdminNavigation, string> = { organizations: "Organizations", people: "People", families: "Family Hub", teams: "Teams", access: "Access", audit: "Audit" };
  const destinations = [
    { href: "/app", label: "Home" },
    ...(process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform"
      ? [{ href: "/app/engage", label: "Boss Engage" }, { href: "/app/fan-experience", label: "Fan Experience" }]
      : []),
    { href: "/app/families", label: labels.families },
    { href: "/app/achievements", label: "Awards & achievements" },
    { href: "/app/boss-bucks", label: "Boss Bucks Wallet" },
    { href: "/app/boss-bucks/discounts", label: "Boss Bucks Discounts" },
    { href: "/app/boss-bucks/deals", label: "Member deals" },
    { href: "/app/merchants", label: "Merchant workspace" },
    { href: "/app/merchant-sales", label: "Merchant sales" },
    { href: "/app/payments", label: "Payments" },
    ...(fundraisingAvailable ? [{ href: "/app/fundraising", label: "Fundraising" }] : []),
    ...navigation.filter(view => view !== "families").map((view) => ({ href: `/app/${view}`, label: labels[view] })),
    ...(calendarAvailable ? [{ href: "/app/calendar", label: "Calendar" }] : []),
    ...(rankingsAvailable ? [{ href: "/app/competitions", label: "Standings & records" }] : []),
    ...(tournamentsAvailable ? [{ href: "/app/tournaments", label: "Tournaments" }] : []),
    ...(athleteProfilesAvailable ? [{ href: "/app/athletes", label: "Athlete profiles" }] : []),
    ...(gamesAvailable ? [{ href: "/app/games", label: "Game Center" }] : []),
    ...(registrationAvailable ? [{ href: "/app/registrations", label: "Registrations" }] : []),
    ...(attendanceAvailable ? [{ href: "/app/attendance", label: "Attendance" }] : []),
    ...(volunteersAvailable ? [{ href: "/app/volunteers", label: "Volunteers" }] : []),
    ...(communicationsAvailable ? [{ href: "/app/messages", label: "Messages" }, { href: "/app/announcements", label: "Announcements" }] : []),
    ...(notificationsAvailable ? [{ href: "/app/notifications", label: "Notifications" }] : []),
    { href: "/app/account", label: "Account" },
  ];

  return (
    <nav className="app-navigation" aria-label="Main navigation">
      {destinations.map(({ href, label }) => (
        <Link
          key={href}
          href={`${href}${href === "/app/account" || href === "/app/engage" ? "" : context}`}
          className="navigation-link"
          aria-current={pathname === href ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
