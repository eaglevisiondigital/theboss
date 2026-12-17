import type { HouseholdViewers, ViewerEvent } from "./contracts";

// The signed schedule RPC remains authoritative. Also discard a stale schedule
// if the concurrent access response no longer shows that accepted viewer grant.
export function previewViewerAccess(
  access: HouseholdViewers,
  events: ViewerEvent[] | null | undefined,
  schedule: string | string[] | undefined,
  now = Date.now(),
) {
  const invitations = access.invitations.map(invite => {
    if (invite.status !== "pending" || (invite.expiresAt && Date.parse(invite.expiresAt) > now)) return invite;
    return { ...invite, status: "expired" as const, expiresAt: undefined };
  });
  const accepted = typeof schedule === "string" && invitations.some(invite =>
    invite.id.toLowerCase() === schedule.toLowerCase() && !invite.issuedByMe && invite.status === "accepted");
  return { access: { ...access, invitations }, events: schedule === undefined ? undefined : accepted ? events : null };
}
