import { statUuid } from "../stat-intelligence/input";
import { record } from "./contracts";

const reportPath = "/app/fundraising/report";
const filterNames = ["org", "campaign", "team", "unit", "after"] as const;
type FilterName = (typeof filterNames)[number];
type ReportFilters = Partial<Record<FilterName, string>> & { org: string; campaign: string };

export function fundraisingReportHref(filters: ReportFilters) {
  return reportPath + "?" + new URLSearchParams(Object.entries(filters));
}

export function parseFundraisingReportFilters(params: URLSearchParams): ReportFilters | null {
  const org = params.get("org");
  const campaign = params.get("campaign");
  if (!statUuid(org) || !statUuid(campaign)) return null;

  const filters: ReportFilters = { org, campaign };
  for (const [key, value] of params) {
    const name = filterNames.find(filter => filter === key);
    if (!name || params.getAll(name).length !== 1 || !statUuid(value)) return null;
    filters[name] = value;
  }
  return filters;
}

export function fundraisingReportQuery(filters: ReportFilters) {
  return {
    organization_id: filters.org,
    campaign_id: filters.campaign,
    ...(filters.team ? { team_id: filters.team } : {}),
    ...(filters.unit ? { unit_id: filters.unit } : {}),
    ...(filters.after ? { after: filters.after } : {}),
  };
}

const columns = [
  "Row type", "Campaign", "Scope", "Approved participant display", "Currency",
  "Confirmed gross (minor units)", "Confirmed contributions", "Average contribution (minor units)",
  "Board state",
];

function csvCell(value: string) {
  // Quotes are escaped for CSV parsers. Prefix potentially executable text
  // even when a spreadsheet strips leading whitespace or formatting marks.
  const safe = /^(?:[\s\p{Cf}\p{Cc}]*[=+\-@＝＋－＠]|[\t\r\n])/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function rowCells(value: unknown) {
  if (!record(value) || typeof value.scope !== "string") return null;
  const gross = value.confirmed_gross_minor;
  const count = value.contribution_count;
  const average = value.average_minor;
  const integer = (candidate: unknown): candidate is string =>
    typeof candidate === "string" && /^\d{1,30}$/.test(candidate);
  if (!integer(gross) || !integer(count) || !integer(average)) return null;

  return {
    scope: value.scope,
    participant: typeof value.participant_display === "string" ? value.participant_display : "",
    gross,
    count,
    average,
    boardState: typeof value.board_state === "string" ? value.board_state : "",
  };
}

export function fundraisingReportCsv(data: unknown): { body: string; next?: string } | null {
  if (!record(data) || typeof data.campaign !== "string" || typeof data.currency !== "string" ||
    !/^[A-Z]{3}$/.test(data.currency) || !Array.isArray(data.participants) || data.participants.length > 50) return null;

  const summary = rowCells(data.summary);
  if (!summary || (data.next_cursor !== null && !statUuid(data.next_cursor))) return null;

  const cells = [columns, [
    "Campaign summary", data.campaign, summary.scope, "", data.currency,
    summary.gross, summary.count, summary.average, summary.boardState,
  ]];
  for (const participant of data.participants) {
    const row = rowCells(participant);
    if (!row) return null;
    cells.push(["Participant", data.campaign, row.scope, row.participant, data.currency,
      row.gross, row.count, row.average, row.boardState]);
  }

  return {
    body: cells.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n",
    next: statUuid(data.next_cursor) ? data.next_cursor : undefined,
  };
}

// A continuation can advance the cursor, but never change the authorized scope.
export function reportContinuation(current: string, link: string | null) {
  if (link === null) return null;
  const target = /^<([^>]+)>; rel="next"$/.exec(link)?.[1];
  const read = (url: string) => url.startsWith(reportPath + "?")
    ? parseFundraisingReportFilters(new URLSearchParams(url.slice(reportPath.length + 1))) : null;
  const before = read(current);
  const next = target && read(target);
  if (!before || !next || !next.after || next.after === before.after ||
    (["org", "campaign", "team", "unit"] as const).some(key => before[key] !== next[key])) {
    throw new Error("Invalid fundraising report continuation");
  }
  return fundraisingReportHref(next);
}
