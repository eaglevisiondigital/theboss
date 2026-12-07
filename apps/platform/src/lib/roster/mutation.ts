import type { Json } from "../supabase/database.types";
import { isSameOriginPost } from "../auth/request-security";
import { isRecord, readBoundedJson, uuid } from "../communications/input";
import { type GuardedClient, verifiedCommunicationCaller } from "../communications/mutation";
import { parseRosterCommand, rosterMaxBytes } from "./input";

export type RosterMutationClient = GuardedClient & {
  rpc(name: "boss_roster_mutate", args: { p_input: Json; p_request_id: string }): PromiseLike<{
    data: unknown;
    error: { code?: string } | null;
  }>;
};

export function rosterFailure(code?: string) {
  const failures = {
    PT401: { status: 401, error: "Please sign in again." },
    PT403: { status: 403, error: "You do not have permission for this roster action." },
    PT409: { status: 409, error: "A roster record already exists or has changed. Refresh and review the proposal." },
    PT422: { status: 422, error: "Review the roster information and age eligibility." },
  };
  const result = failures[code as keyof typeof failures] ?? { status: 503, error: "The change could not be confirmed. Retry the same request." };
  return { status: result.status, body: { ok: false as const, error: result.error } };
}

export async function performRosterMutation(request: Request, client: RosterMutationClient, origin?: string) {
  if (!isSameOriginPost(request, origin)) return rosterFailure("PT403");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return rosterFailure("PT422");
  }
  const envelope = await readBoundedJson(request, rosterMaxBytes);
  if (!isRecord(envelope) || !uuid(envelope.request_id) || Object.keys(envelope).some(key => !["request_id", "command"].includes(key))) {
    return rosterFailure("PT422");
  }
  const command = parseRosterCommand(envelope.command);
  if (!command) return rosterFailure("PT422");

  try {
    if (!await verifiedCommunicationCaller(client)) return rosterFailure("PT401");
    const { data, error } = await client.rpc("boss_roster_mutate", { p_input: command, p_request_id: envelope.request_id });
    if (error) return rosterFailure(error.code);
    const state = command.operation === "review" ? command.decision : "staged";
    if (!isRecord(data) || data.request_id !== envelope.request_id || !uuid(data.resource_id) || data.state !== state) {
      return rosterFailure();
    }
    return { status: 200, body: { ok: true as const, resourceId: data.resource_id, state } };
  } catch {
    return rosterFailure();
  }
}
