import { notFound } from "next/navigation";
import { GeneratedFundraiser } from "@/components/intake/GeneratedFundraiser";
import { createClient } from "@/lib/supabase/server";
import { statUuid } from "@/lib/stat-intelligence/input";
import { record } from "@/lib/fundraising/contracts";
import type { PublicSet } from "@/lib/intake/model";

export const dynamic = "force-dynamic";
export const metadata = { title: "Support a fundraiser" };

export default async function GivePage({ params }: {
  params: Promise<{ id: string; participant?: string[] }>;
}) {
  const { id, participant } = await params;
  if (!statUuid(id) || (participant && (participant.length !== 1 || !statUuid(participant[0])))) notFound();
  const participantId = participant?.[0]?.toLowerCase();
  const client = await createClient();
  const { data, error } = await client.rpc("boss_intake_public", {
    set_id: id, participant_id: participantId,
  });
  if (error && error.code !== "PT404") throw new Error("Could not load this fundraiser.");
  if (!record(data) || data.status !== "active" || data.id !== id.toLowerCase() ||
      !record(data.intake) || !Array.isArray(data.participants)) notFound();
  const page = data as unknown as PublicSet;
  const person = participantId ? page.participants[0] : null;
  if (participantId && (page.participants.length !== 1 || person?.id !== participantId)) notFound();
  return <GeneratedFundraiser data={page} participant={person} />;
}
