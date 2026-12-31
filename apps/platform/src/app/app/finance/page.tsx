import type { Metadata } from "next";
import { OrganizationReportPage } from "@/components/payments/organization-report-page";
import type { ReportSearch } from "@/lib/payments/organization";

export const metadata: Metadata = { title: "Organization finance" };
export const dynamic = "force-dynamic";

export default async function FinancePage({ searchParams }: { searchParams: Promise<ReportSearch> }) {
  return <OrganizationReportPage view="finance" input={await searchParams} />;
}
