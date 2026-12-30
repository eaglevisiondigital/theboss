import { isRecord, uuid } from "../communications/input";

export const rosterMaxBytes = 48_000;
const MAX_ROWS = 100;
const rosterColumns = ["reference", "name", "birth_date", "jersey_number", "position_label", "guardian_email"] as const;
const importRef = /^[a-z\d][a-z\d_.-]{0,63}$/i;
const plainText = (value: string) => [...value].every(character => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127);

type RosterImportRow = {
  reference: string;
  display_name: string;
  birth_date: string | null;
  jersey_number: string | null;
  position_label: string | null;
  guardian_email: string | null;
};
type RosterProposal = {
  operation: "correct" | "transfer";
  team_id: string;
  source_membership_id: string;
  jersey_number: string | null;
  position_label: string | null;
};
export type RosterCommand =
  | { operation: "import"; team_id: string; rows: RosterImportRow[] }
  | RosterProposal
  | { operation: "review"; proposal_id: string; decision: "approved" | "rejected" };

function finite(value: Record<string, unknown>, fields: string[]) {
  return Object.keys(value).every(key => fields.includes(key));
}

function optionalText(value: unknown, max: number): value is string | null {
  return value === null || (typeof value === "string" && !!value.trim() && value.length <= max && plainText(value));
}

function validBirthDate(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().startsWith(value);
}

function validEmail(value: unknown): value is string | null {
  return value === null || (typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

function importRow(value: unknown): RosterImportRow | null {
  if (!isRecord(value) || !finite(value, ["reference", "display_name", "birth_date", "jersey_number", "position_label", "guardian_email"])) return null;
  const { reference, display_name, birth_date = null, jersey_number = null, position_label = null, guardian_email = null } = value;
  if (typeof reference !== "string" || !importRef.test(reference) || typeof display_name !== "string" ||
    !optionalText(display_name, 200) || !validBirthDate(birth_date) || !optionalText(jersey_number, 30) ||
    !optionalText(position_label, 80) || !validEmail(guardian_email)) return null;
  return { reference: reference.toLowerCase(), display_name: display_name.trim(), birth_date, jersey_number, position_label, guardian_email };
}

export function parseRosterCommand(value: unknown): RosterCommand | null {
  if (!isRecord(value)) return null;
  const { operation } = value;
  if (operation === "import") {
    if (!finite(value, ["operation", "team_id", "rows"]) || !uuid(value.team_id) ||
      !Array.isArray(value.rows) || value.rows.length < 1 || value.rows.length > MAX_ROWS) return null;
    const rows = value.rows.map(importRow);
    return rows.every(row => row !== null) ? { operation, team_id: value.team_id, rows } : null;
  }
  if (operation === "correct" || operation === "transfer") {
    if (!finite(value, ["operation", "team_id", "source_membership_id", "jersey_number", "position_label"]) ||
      !uuid(value.team_id) || !uuid(value.source_membership_id) ||
      !optionalText(value.jersey_number, 30) || !optionalText(value.position_label, 80)) return null;
    return {
      operation, team_id: value.team_id, source_membership_id: value.source_membership_id,
      jersey_number: value.jersey_number, position_label: value.position_label,
    };
  }
  if (operation === "review" && finite(value, ["operation", "proposal_id", "decision"]) &&
    uuid(value.proposal_id) && (value.decision === "approved" || value.decision === "rejected")) {
    return { operation, proposal_id: value.proposal_id, decision: value.decision };
  }
  return null;
}

export function csvRecords(csv: string): string[][] | null {
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;

  for (let index = 0; index < csv.length; index++) {
    const character = csv[index];
    if (quoted) {
      if (character === '"' && csv[index + 1] === '"') {
        field += '"';
        index++;
      } else if (character === '"') {
        quoted = false;
        closed = true;
      } else {
        field += character;
      }
      continue;
    }
    if (character === "," || character === "\n") {
      row.push(field.trim());
      field = "";
      closed = false;
      if (row.length > rosterColumns.length) return null;
      if (character === "\n") {
        if (row.some(Boolean)) records.push(row);
        if (records.length > MAX_ROWS + 1) return null;
        row = [];
      }
    } else if (closed) {
      return null;
    } else if (character === '"') {
      if (field) return null;
      quoted = true;
    } else {
      field += character;
    }
  }
  return !quoted && !row.length && !field ? records : null;
}

export function parseRosterCsv(value: string): { rows: RosterImportRow[] } | { error: string } {
  if (!value.trim() || new TextEncoder().encode(value).length > rosterMaxBytes) {
    return { error: "Select a CSV file under 48 KB." };
  }
  const records = csvRecords(value.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n") + "\n");
  if (!records || records.length < 2) return { error: "Use a CSV header and 1 to 100 roster rows." };
  const [header, ...rows] = records;
  if (new Set(header).size !== header.length || !["reference", "name", "birth_date"].every(column => header.includes(column)) ||
    header.some(column => !rosterColumns.some(allowed => allowed === column))) {
    return { error: "Use reference, name and birth_date. Optional columns are jersey_number, position_label and guardian_email." };
  }
  const result: RosterImportRow[] = [];
  for (const [index, values] of rows.entries()) {
    const cells = new Map(header.map((column, columnIndex) => [column, values[columnIndex]]));
    const row = values.length === header.length ? importRow({
      reference: cells.get("reference"), display_name: cells.get("name"), birth_date: cells.get("birth_date") || null,
      jersey_number: cells.get("jersey_number") || null, position_label: cells.get("position_label") || null,
      guardian_email: cells.get("guardian_email") || null,
    }) : null;
    if (!row) return { error: `Review the values in roster row ${index + 1}.` };
    result.push(row);
  }
  return { rows: result };
}
