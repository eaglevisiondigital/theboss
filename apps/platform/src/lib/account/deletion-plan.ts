import { uuid } from "../communications/input";
import { calendarDay, planRetention, type RetentionPolicy, type RetentionRecord } from "../privacy/retention";
import type { DeletionRequest } from "./deletion-request";

// The private intake binds the Auth subject. Neither app may nominate another
// account or erase unrelated family records from its public request form.
type AccountRequest = DeletionRequest & { authUserId: string };
type AccountRecord = RetentionRecord & { authUserId: string };

export function planAccountDeletion(
  request: AccountRequest | null,
  inventory: readonly AccountRecord[],
  on: string,
  policy: RetentionPolicy | null = null,
) {
  if (request?.status !== "requested" || !uuid(request.authUserId) || !uuid(request.id) ||
      !Number.isFinite(Date.parse(request.requested_at)) || calendarDay(on) === null ||
      new Date(request.requested_at).toISOString().slice(0, 10) > on) return null;
  const records = inventory.filter(record => record.authUserId === request.authUserId);
  return { requestId: request.id, ...planRetention(records, on, policy) };
}
