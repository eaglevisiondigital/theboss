import { uuid } from "../communications/input";
import { operationalDispatcher, type OperationalConfig, type OperationalMessage } from "../notifications/operational";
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
  if (!policy || typeof policy.approval !== "string" || !policy.approval.trim() ||
      !Array.isArray(policy.categories) || !policy.categories.includes(classification) ||
      !Array.isArray(policy.daysBeforeDue) || !["standard", "identity", "medical"].includes(classification) ||
      (classification === "medical" && (typeof policy.clinicalApproval !== "string" || !policy.clinicalApproval.trim())) ||
      !["email", "sms"].includes(channel) ||
      ![id, organizationId, participantId, recipientId, authority.organizationId, authority.participantId].every(uuid) ||
      authority.organizationId.toLowerCase() !== organizationId.toLowerCase() ||
      authority.participantId.toLowerCase() !== participantId.toLowerCase() ||
      authority.current !== true || authority.canViewDocuments !== true || authority.canReceiveCommunications !== true ||
      source.registrationActive !== true || !["missing", "rejected", "approved", "expired"].includes(status)) return null;
  const now = calendarDay(today);
  const deadline = calendarDay(dueOn);
  if (!dueOn || now === null || deadline === null || now > deadline) return null;
  const days = (deadline - now) / 86_400_000;
  if (!policy.daysBeforeDue.includes(days)) return null;
  return {
    requestId: [id.toLowerCase(), dueOn, today].join(":"), template: "registration-document",
    channel, organizationId: organizationId.toLowerCase(), recipientId: recipientId.toLowerCase(), dueOn,
  };
}

// Keep one queue per job across documents, recipients and concurrent retries.
// The shared dispatcher rechecks consent before calling either adapter. Its
// default configuration never sends and there is no process-wide recipient log.
export function documentReminderQueue(config?: OperationalConfig) {
  const queue = operationalDispatcher(config);
  return {
    async run(...input: Parameters<typeof documentReminder>) {
      const message = documentReminder(...input);
      return message ? queue.dispatch(message) : null;
    },
    history: queue.history,
  };
}

export function runDocumentReminder(...input: Parameters<typeof documentReminder>) {
  return documentReminderQueue().run(...input);
}

export function planDocumentCleanup(records: readonly RetentionRecord[], on: string, policy: RetentionPolicy | null = null) {
  return planRetention(records.filter(record => record.recordClass === "registration_document"), on, policy);
}
