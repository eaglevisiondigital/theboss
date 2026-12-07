import { isRecord, uuid } from "@/lib/communications/input";

export const deletionRequestPath = "/app/account/deletion-request";

export type DeletionCommand =
  | { p_action: "read" }
  | { p_action: "request" }
  | { p_action: "withdraw"; p_request: string };

export type DeletionRequest = {
  id: string;
  requested_at: string;
  status: "requested" | "withdrawn";
};

export type DeletionRpc = {
  rpc(name: "boss_account_deletion_request", command: DeletionCommand): Promise<{
    data: unknown;
    error: { code: string } | null;
  }>;
};

export function deletionCommand(form: URLSearchParams | null): DeletionCommand | null {
  if (!form || form.size !== 2 || form.getAll("action").length !== 1) return null;
  if (form.get("action") === "request" && form.get("confirm") === "yes") return { p_action: "request" };
  const requestId = form.get("request");
  if (form.get("action") === "withdraw" && uuid(requestId)) return { p_action: "withdraw", p_request: requestId };
  return null;
}

export function decodeDeletionRequest(data: unknown): { request: DeletionRequest | null } | null {
  if (!isRecord(data)) return null;
  if (data.request === null) return { request: null };
  const row = data.request;
  if (!isRecord(row) || !uuid(row.id) || typeof row.requested_at !== "string" ||
    !Number.isFinite(Date.parse(row.requested_at)) || (row.status !== "requested" && row.status !== "withdrawn")) return null;
  return { request: { id: row.id, requested_at: row.requested_at, status: row.status } };
}
