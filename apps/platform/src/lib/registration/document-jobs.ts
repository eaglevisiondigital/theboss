import { uuid } from "../communications/input";
import { dispatchOperational, type OperationalMessage } from "../notifications/operational";
import { calendarDay, planRetention, type RetentionPolicy, type RetentionRecord } from "../privacy/retention";

type ReminderSource = Readonly<{
  id: string;
  participantId: string;
  organizationId: string;
  classification: "standard" | "identity" | "medical";
  registrationActive: boolean;
  status: "missing" | "rejected" | "approved" | "expired" | "submitted" | "waived" | "under_review" | "upload_pending";
  dueOn: string | null;
}>;

type Authority = Readonly<{
  organizationId: string;
  participantId: string;
  recipientId: string;
  current: boolean;
  canViewDocuments: boolean;
  canReceiveCommunications: boolean;
}>;

type ReminderPolicy = Readonly<{
  approval: string;
  clinicalApproval: string | null;
  categories: readonly ReminderSource["classification"][];
  daysBeforeDue: readonly number[];
}>;

// The scheduler supplies the local calendar date, the requirement or renewal
// deadline and the current guardian grant. Never include a title or clinical
// details in the provider message. The notification layer rechecks consent.
export function documentReminder(
  source: ReminderSource, authority: Authority, today: string, channel: "email" | "sms",
  policy: ReminderPolicy | null = null,
): OperationalMessage | null {
  const { id, organizationId, participantId, dueOn, status, classification } = source;
  const { recipientId } = authority;
  if (!policy?.approval.trim() || !policy.categories.includes(classification) ||
      (classification === "medical" && !policy.clinicalApproval?.trim()) ||
      ![id, organizationId, participantId, recipientId].every(uuid) ||
      authority.organizationId !== organizationId || authority.participantId !== participantId ||
      authority.current !== true || authority.canViewDocuments !== true || authority.canReceiveCommunications !== true ||
      source.registrationActive !== true || !["missing", "rejected", "approved", "expired"].includes(status)) return null;
  const now = calendarDay(today);
  const deadline = calendarDay(dueOn);
  if (!dueOn || now === null || deadline === null || now > deadline) return null;
  const days = (deadline - now) / 86_400_000;
  if (!policy.daysBeforeDue.includes(days)) return null;
  return {
    requestId: [id, dueOn, today].join(":"), template: "registration-document",
    channel, organizationId, recipientId, dueOn,
  };
}

export async function runDocumentReminder(...input: Parameters<typeof documentReminder>) {
  const message = documentReminder(...input);
  return message ? dispatchOperational(message) : null;
}

export function planDocumentCleanup(records: readonly RetentionRecord[], on: string, policy: RetentionPolicy | null = null) {
  return planRetention(records.filter(record => record.recordClass === "registration_document"), on, policy);
}
