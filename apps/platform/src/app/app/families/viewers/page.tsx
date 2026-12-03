import type { Metadata } from "next";
import Link from "next/link";
import { HouseholdViewerPanel } from "@/components/engage-family/access";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { decodeHouseholdViewers, decodeViewerSchedule, familyViewersPath, type FamilyAccessRpc } from "@/lib/engage-family/contracts";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Family viewer access" };

export default async function FamilyViewersPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(familyViewersPath);
  const { schedule, notice } = await searchParams;
  const client = await createClient() as unknown as FamilyAccessRpc;
  const [viewer, viewSchedule] = await Promise.all([
    client.rpc("boss_engage_family_viewers", { p_action: "read" }),
    uuid(schedule) ? client.rpc("boss_engage_family_viewers", { p_action: "schedule", p_invitation: schedule }) : null,
  ]);
  const data = viewer.error ? null : decodeHouseholdViewers(viewer.data);
  const events = schedule === undefined ? undefined : viewSchedule && !viewSchedule.error ? decodeViewerSchedule(viewSchedule.data) : null;
  return <>
    <Link href="/app/families">Family Hub</Link>
    {data ? <HouseholdViewerPanel access={data} events={events} notice={typeof notice === "string" ? notice : undefined} /> :
      <><h1>Family viewer access</h1><p role="status">Family viewer access is unavailable.</p></>}
  </>;
}
