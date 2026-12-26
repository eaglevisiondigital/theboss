import { uuid } from "./input";
import { parseOrganizationFinance } from "./organization";

type ReadFinance = (query: { mode: "organization"; organization_id: string }) =>
  PromiseLike<{ data: unknown; error: { code?: string } | null }>;

// The caller supplies the verified session, never an actor or a role from the URL.
// The RPC independently checks live Auth and the selected organization's permissions.
export async function financeResponse(params: URLSearchParams, signedIn: boolean, read: ReadFinance) {
  if (!signedIn) return { status: 401, body: { error: "Sign in to continue." } };
  const org = params.get("org");
  if (params.size !== 1 || !uuid(org)) return { status: 400, body: { error: "Select one organization." } };
  const query = { mode: "organization" as const, organization_id: org.toLowerCase() };
  try {
    const { data, error } = await read(query);
    if (error?.code === "PT401") return { status: 401, body: { error: "Sign in to continue." } };
    if (error?.code === "PT403" || error?.code === "42501") {
      return { status: 403, body: { error: "This report is restricted." } };
    }
    const result = !error && parseOrganizationFinance(data, query.organization_id);
    if (result) return { status: 200, body: result };
  } catch {
    // Do not disclose database errors or return a partial or empty report on failure.
  }
  return { status: 503, body: { error: "Finance is temporarily unavailable." } };
}
