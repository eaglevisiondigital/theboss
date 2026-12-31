import { isRecord, uuid } from "../communications/input";

type Decision = { intake: string; id: string; revision: number; decision: "accept" | "withdraw"; recorded_at: string };
type Form = { revision: number; body: string };
export type Consent = { form: Form | null; events: Decision[] };

function revision(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2147483647;
}

export function parseConsent(value: unknown): Consent | null {
  if (!isRecord(value) || !Array.isArray(value.events)) return null;
  let form: Form | null = null;
  if (value.form !== null) {
    const row = value.form;
    if (!isRecord(row) || !revision(row.revision)) return null;
    if (row.body !== null) {
      if (typeof row.body !== "string" || !row.body.trim() || row.body.length > 12000) return null;
      form = { revision: row.revision, body: row.body };
    }
  }
  const events: Decision[] = [];
  const seen = new Set<string>();
  for (const row of value.events) {
    if (!isRecord(row)) return null;
    const { intake, id, revision: version, decision, recorded_at } = row;
    if (!uuid(intake) || !uuid(id) || !revision(version) || seen.has(intake) ||
        (decision !== "accept" && decision !== "withdraw") ||
        typeof recorded_at !== "string" || !Number.isFinite(Date.parse(recorded_at))) return null;
    seen.add(intake);
    events.push({ intake, id, revision: version, decision, recorded_at });
  }
  return { form, events };
}

export function consentCommand(fields: FormData) {
  const keys = ["decision", "intake", "previous", "revision", "confirm"];
  if (keys.some(key => fields.getAll(key).length !== 1) ||
      [...fields.keys()].some(key => !keys.includes(key) && !key.startsWith("$ACTION_"))) return null;
  const action = fields.get("decision");
  const intake = fields.get("intake");
  const previous = fields.get("previous");
  const raw = fields.get("revision");
  if ((action !== "accept" && action !== "withdraw") || !uuid(intake) ||
      (!(action === "accept" && previous === "") && !uuid(previous)) ||
      typeof raw !== "string" || !/^[1-9]\d{0,9}$/.test(raw) || !revision(Number(raw)) ||
      fields.get("confirm") !== "yes") return null;
  return { action, intake, previous: previous || null, revision: Number(raw) };
}
