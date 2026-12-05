import { isRecord, uuid } from "../communications/input";

export type InvitationCommand = {
  p_action: "accept" | "issue" | "revoke" | "reissue" | "opt_out" | "resume" | "preferences";
  p_organization?: string;
  p_email?: string;
  p_contact?: string;
  p_invitation?: string;
};

export type InvitationClient = {
  rpc(name: "boss_wave2_invitations", args: InvitationCommand): PromiseLike<{ data: unknown; error: unknown }>;
};

export type InvitationState = {
  message?: string;
  invitation?: { id: string; expiresAt: string };
  optedOut?: boolean;
};

export function invitationCommand(form: FormData): InvitationCommand | null {
  const action = form.get("action");
  if (action === "opt_out" || action === "resume") return { p_action: action };
  if (action === "accept" || action === "reissue" || action === "revoke") {
    const invitation = form.get("invitation");
    return uuid(invitation) ? { p_action: action, p_invitation: invitation } : null;
  }

  if (action !== "issue") return null;
  const organization = form.get("organization");
  const email = form.get("email");
  const contact = form.get("contact");
  if (!uuid(organization) || typeof email !== "string" || typeof contact !== "string") return null;
  const address = email.trim().toLowerCase();
  const source = contact.trim();
  if (source) return !address && uuid(source) ? { p_action: action, p_organization: organization, p_contact: source } : null;
  if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return null;
  return { p_action: action, p_organization: organization, p_email: address };
}

export function projectInvitationResult(action: InvitationCommand["p_action"], value: unknown): InvitationState | null {
  if (!isRecord(value)) return null;
  switch (action) {
    case "preferences":
    case "opt_out":
    case "resume":
      return typeof value.opted_out === "boolean" ? { optedOut: value.opted_out } : null;
    case "issue":
    case "reissue":
      return uuid(value.invitation_id) && typeof value.expires_at === "string" && Number.isFinite(Date.parse(value.expires_at))
        ? { invitation: { id: value.invitation_id, expiresAt: value.expires_at } } : null;
    case "accept":
      return value.accepted === true ? { message: "Invitation accepted." } : null;
    case "revoke":
      return value.revoked === true ? { message: "Invitation revoked." } : null;
  }
}
