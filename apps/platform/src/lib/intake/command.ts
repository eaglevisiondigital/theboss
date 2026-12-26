import { readUrlEncodedForm } from "../auth/request-security";
import { statUuid } from "../stat-intelligence/input";
import type { Json } from "../supabase/database.types";
import { parseIntake } from "./parse";

export const intakeActions = ["create", "duplicate", "extend", "pause", "resume", "end"] as const;
export type IntakeAction = typeof intakeActions[number];

export async function readIntakeCommand(request: Request, action: string): Promise<Record<string, Json> | null> {
  if (!intakeActions.some(value => action === value)) return null;
  // Allow for percent encoding of the photo and non-ASCII display names.
  const fields = await readUrlEncodedForm(request, action === "create" ? 1_700_000 : 1024);
  if (!fields || fields.size > 16 || new Set(fields.keys()).size !== fields.size) return null;
  const organization_id = fields.get("organizationId"), request_id = fields.get("requestId");
  if (!statUuid(organization_id) || !statUuid(request_id)) return null;
  const base = { action, organization_id, request_id };
  if (action === "create") {
    const form = new FormData();
    fields.forEach((value, key) => form.append(key, value));
    const parsed = parseIntake(form);
    return "value" in parsed ? { ...base, intake: parsed.value } : null;
  }
  const id = fields.get("id"), version = fields.get("version");
  if (!statUuid(id) || !version || !/^[1-9]\d{0,8}$/.test(version)) return null;
  const update = { ...base, id, version: Number(version) };
  if (action !== "extend") return fields.size === 4 ? update : null;
  const endsOn = fields.get("endsOn");
  if (fields.size !== 5 || !endsOn || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) ||
      !Number.isFinite(Date.parse(endsOn)) || new Date(endsOn).toISOString().slice(0, 10) !== endsOn) return null;
  return { ...update, endsOn };
}
