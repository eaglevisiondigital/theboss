import { statUuid } from "../stat-intelligence/input";

export function campaignPage(input: Record<string, unknown>) {
  const { after, participants, campaign, status } = input;
  if (after !== undefined && !statUuid(after)) return null;
  if (participants !== undefined && (!statUuid(participants) || !statUuid(campaign) || after)) return null;
  if (status !== undefined && status !== "" && status !== "active" && status !== "draft" && status !== "scheduled") return null;
  return {
    ...(after ? {after} : {}),
    ...(participants ? {fundraiser_after: participants} : {}),
    ...(status ? {campaign_status: status} : {}),
  };
}

// The participant aggregate joins people after applying the cursor and limit.
// Its output order is not guaranteed. UUID text has the same order as the key.
export function participantCursor(rows: {id: string}[]) {
  return rows.length === 200 ? rows.reduce((max, row) => row.id > max ? row.id : max, "") : null;
}
