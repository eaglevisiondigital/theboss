import { ChildWallet } from "@/components/boss-bucks/child-wallet";
import { integratedReview } from "@/lib/portal-review";
import type { Metadata } from "next";
import Link from "next/link";
import { FamilyMoneyStatusView } from "@/components/family-hub/money-status";
import { requireSession } from "@/lib/auth/session";
import { parseFamilyHouseholdId } from "@/lib/family-hub/input";
import { familyMoneyStatusPath } from "@/lib/family-hub/money-status";
import { loadFamilyMoneyStatus } from "@/lib/family-hub/money-status-data";

export const metadata: Metadata = { title: "Boss Bucks family money status" };
export const dynamic = "force-dynamic";

export default async function FamilyMoneyStatusPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(familyMoneyStatusPath);
  const { household, child, account } = await searchParams;
  if (integratedReview()) return <ChildWallet child={child} account={account} />;
  const householdId = parseFamilyHouseholdId(household);
  if (householdId === null) return <>
    <h1>Boss Bucks family account</h1>
    <p role="status">Select a household using the household chooser.</p>
    <Link href={familyMoneyStatusPath}>Return to money status</Link>
  </>;

  return <FamilyMoneyStatusView result={await loadFamilyMoneyStatus(householdId)} />;
}
