import type { Metadata } from "next";
import { OrganizationReportPage } from "@/components/payments/organization-report-page";
import type { ReportSearch } from "@/lib/payments/organization";

export const metadata: Metadata = { title: "Organization ledger" };
export const dynamic = "force-dynamic";

export default async function LedgerPage({ searchParams }: { searchParams: Promise<ReportSearch> }) {
  return <OrganizationReportPage view="ledger" input={await searchParams} />;
}
