import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { isRecord, uuid } from "@/lib/communications/input";
import { projectInvitationResult, type InvitationClient } from "@/lib/invitations/contract";
import { createClient } from "@/lib/supabase/server";
import { InvitationControls } from "./controls";

export const metadata: Metadata = { title: "Invitations and communication preferences" };

export default async function InvitationsPage({ searchParams }: {
  searchParams: Promise<{ organization?: string | string[]; contact?: string | string[] }>;
}) {
  await requireSession("/app/invitations");
  const client = await createClient() as unknown as InvitationClient;
  const { data, error } = await client.rpc("boss_wave2_invitations", { p_action: "preferences" });
  const preferences = error ? null : projectInvitationResult("preferences", data);
  const organizations = isRecord(data) && Array.isArray(data.organizations) ? data.organizations.flatMap(record =>
    isRecord(record) && uuid(record.id) && typeof record.name === "string" ? [{ id: record.id, name: record.name }] : []) : [];
  const { organization, contact } = await searchParams;
  const importedContact = uuid(organization) && uuid(contact) && organizations.some(value => value.id === organization)
    ? { organization, contact } : undefined;
  return (
    <div className="admin-panel">
      <h1>Invitations and communication preferences</h1>
      {preferences?.optedOut === undefined
        ? <p>Invitation controls are unavailable.</p>
        : <InvitationControls optedOut={preferences.optedOut} staffOrganizations={organizations} importedContact={importedContact} />}
    </div>
  );
}
