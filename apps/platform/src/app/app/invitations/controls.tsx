"use client";

import { useActionState } from "react";
import { InvitationCode } from "@/components/invitations/code";
import { submitInvitation } from "./actions";

export function InvitationControls({ optedOut, staffOrganizations, importedContact }: {
  optedOut: boolean;
  staffOrganizations: { id: string; name: string }[];
  importedContact?: { organization: string; contact: string };
}) {
  const [preferences, savePreferences, saving] = useActionState(submitInvitation, {});
  const [acceptance, accept, accepting] = useActionState(submitInvitation, {});
  const [staff, manage, managing] = useActionState(submitInvitation, {});
  const stopped = preferences.optedOut ?? optedOut;
  return (
    <>
      <section aria-labelledby="communication-preferences">
        <h2 id="communication-preferences">Optional communications</h2>
        <p>Pause eligible optional messages across BOSS. Required notices and individual channel settings still apply.</p>
        <form action={savePreferences}>
          <button className="button button-outline" name="action" value={stopped ? "resume" : "opt_out"} disabled={saving}>
            {stopped ? "Resume optional messages" : "Pause optional messages"}
          </button>
        </form>
        <p role="status">{preferences.message ?? (stopped ? "Optional messages are paused." : "Your channel settings apply.")}</p>
      </section>
      <section aria-labelledby="accept-invitation">
        <h2 id="accept-invitation">Accept an organization invitation</h2>
        <p>Use the verified account email address the invitation was issued for. Codes expire 15 minutes after issuance.</p>
        <form action={accept} className="fundraising-form">
          <label>Invitation code<input name="invitation" maxLength={36} required /></label>
          <button className="button button-primary" name="action" value="accept" disabled={accepting}>Accept invitation</button>
        </form>
        <p role="status">{acceptance.message}</p>
      </section>
      {staffOrganizations.length > 0 && (
        <section aria-labelledby="manage-invitations">
          <h2 id="manage-invitations">Manage organization invitations</h2>
          <p>Issuing a code does not send a message. An imported contact has unknown communication consent.</p>
          <form action={manage} className="fundraising-form">
            <label>Organization<select name="organization" defaultValue={importedContact?.organization} required>
              {staffOrganizations.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            <label>Recipient email<input name="email" type="email" maxLength={254} /></label>
            <label>Imported contact reference<input name="contact" maxLength={36} defaultValue={importedContact?.contact} /></label>
            <button className="button button-primary" name="action" value="issue" disabled={managing}>Issue code</button>
          </form>
          <form action={manage} className="fundraising-form">
            <label>Existing invitation code<input name="invitation" maxLength={36} required /></label>
            <button className="button button-outline" name="action" value="reissue" disabled={managing}>Reissue code</button>
            <button className="button button-outline" name="action" value="revoke" disabled={managing}>Revoke code</button>
          </form>
          <p role="status">{staff.invitation
            ? <InvitationCode code={staff.invitation.id} expiresAt={staff.invitation.expiresAt} label="Invitation code" />
            : staff.message}</p>
        </section>
      )}
    </>
  );
}
