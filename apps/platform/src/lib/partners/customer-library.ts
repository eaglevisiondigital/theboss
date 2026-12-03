import { isRecord } from "./contracts";

export const partnerCategories = {
  national: "National partner benefits",
  travel: "Travel benefits",
  gift_card: "Gift-card benefits",
} as const;

export type PartnerCategory = keyof typeof partnerCategories;
export type PartnerSave = { category: PartnerCategory; saved: boolean; saved_at: string };

export function isPartnerCategory(value: unknown): value is PartnerCategory {
  return typeof value === "string" && Object.hasOwn(partnerCategories, value);
}

export function readPartnerSave(form: FormData) {
  if (form.getAll("category").length !== 1 || form.getAll("saved").length !== 1) return null;
  const category = form.get("category");
  const saved = form.get("saved");
  return isPartnerCategory(category) && (saved === "true" || saved === "false")
    ? { category, saved: saved === "true" }
    : null;
}

export function projectPartnerLibrary(payload: unknown): PartnerSave[] | null {
  if (!isRecord(payload) || !Array.isArray(payload.saved_history) || payload.saved_history.length > 3) return null;
  const saves: PartnerSave[] = [];
  for (const row of payload.saved_history) {
    if (!isRecord(row) || !isPartnerCategory(row.category) || typeof row.saved !== "boolean" ||
        typeof row.saved_at !== "string" || !Number.isFinite(Date.parse(row.saved_at)) ||
        saves.some(save => save.category === row.category)) return null;
    saves.push({ category: row.category, saved: row.saved, saved_at: row.saved_at });
  }
  return saves;
}
