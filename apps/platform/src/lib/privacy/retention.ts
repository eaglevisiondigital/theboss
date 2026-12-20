// Inputs come from the record owner and the reviewed policy store. No request
// parameters, wall clock or writable client enter the planning job.
export type RecordClass =
  | "account" | "membership" | "audit" | "consent" | "private_media" | "registration_document";

type RetentionRule = { disposition: "retain" } | { disposition: "expire"; days: number };
export type RetentionPolicy = Readonly<{
  ownerReview: string;
  legalReview: string;
  rules: Partial<Record<RecordClass, RetentionRule>>;
  // A review date never releases a hold. Only removal of the condition by
  // its authority can do that. Null means indefinite retention.
  holdCriteria: Readonly<Record<string, { reviewAfterDays: number | null }>>;
}>;

export type RetentionRecord = Readonly<{
  id: string;
  recordClass: RecordClass;
  retentionStartsOn: string | null;
  deletionConditionsMet: boolean;
  legalHold: boolean;
  openHolds: readonly { criterion: string; since: string }[];
}>;

type Decision = {
  outcome: "unconfigured" | "retained" | "held" | "waiting" | "would_remove";
  dueOn?: string;
  reviewOn?: string;
};

export function calendarDay(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null;
}

function after(date: string | null, days: number | null) {
  const start = calendarDay(date);
  if (start === null || days === null || !Number.isSafeInteger(days) || days <= 0) return null;
  const end = new Date(start + days * 86_400_000);
  if (!Number.isFinite(end.getTime()) || end.getUTCFullYear() > 9999) return null;
  return end.toISOString().slice(0, 10);
}

function assess(record: RetentionRecord, on: string, policy: RetentionPolicy | null): Decision {
  const reviewed = policy?.ownerReview?.trim() && policy.legalReview?.trim();
  if (record.legalHold !== false || !Array.isArray(record.openHolds)) return { outcome: "held" };
  if (record.openHolds.length) {
    const reviews: string[] = [];
    for (const hold of record.openHolds) {
      const criteria = reviewed && policy?.holdCriteria;
      if (!criteria || !hold?.criterion || !Object.hasOwn(criteria, hold.criterion)) continue;
      const day = after(hold.since, criteria[hold.criterion]?.reviewAfterDays);
      if (day) reviews.push(day);
    }
    return reviews.length ? { outcome: "held", reviewOn: reviews.sort()[0] } : { outcome: "held" };
  }
  const rules = reviewed && policy?.rules;
  if (!rules || !Object.hasOwn(rules, record.recordClass)) return { outcome: "unconfigured" };
  const rule = rules[record.recordClass];
  if (rule?.disposition === "retain") return { outcome: "retained" };
  if (rule?.disposition !== "expire") return { outcome: "unconfigured" };
  const dueOn = after(record.retentionStartsOn, rule.days);
  if (!dueOn || calendarDay(on) === null) return { outcome: "unconfigured" };
  return { outcome: record.deletionConditionsMet === true && on >= dueOn ? "would_remove" : "waiting", dueOn };
}

export function planRetention(records: readonly RetentionRecord[], on: string, policy: RetentionPolicy | null = null) {
  return {
    mode: "dry-run" as const,
    destructiveProcessing: false as const,
    records: records.map(record => ({
      id: record.id, recordClass: record.recordClass, ...assess(record, on, policy),
    })),
  };
}
