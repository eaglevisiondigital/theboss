import type { Metadata } from "next";
import Link from "next/link";
import { HouseholdViewerPanel } from "@/components/engage-family/access";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/communications/input";
import { decodeHouseholdViewers, decodeViewerSchedule, familyViewersPath, type FamilyAccessRpc } from "@/lib/engage-family/contracts";
import { previewViewerAccess } from "@/lib/engage-family/viewer-preview";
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
  const display = data && process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform"
    ? previewViewerAccess(data, events, schedule)
    : { access: data, events };
  return <>
    <Link href="/app/families">Family Hub</Link>
    {display.access ? <HouseholdViewerPanel access={display.access} events={display.events} notice={typeof notice === "string" ? notice : undefined} /> :
      <><h1>Family viewer access</h1><p role="status">Family viewer access is unavailable.</p></>}
  </>;
}
