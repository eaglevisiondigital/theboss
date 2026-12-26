import type { Intake } from "./model";
import { parseWatchSource } from "../engage-video/source";

export const maxCsvBytes = 48_000;

// Only import the public label. Private team exports can include contact and
// guardian details and must never be copied into these pages.
export function parseIntakeCsv(source: string): string[] | null {
  if (new TextEncoder().encode(source).length > maxCsvBytes) return null;
  const rows = source.replace(/^\ufeff/, "").split(/\r\n?|\n/).filter(row => row.trim());
  if (!/^(?:name|display_name|"name"|"display_name")$/i.test(rows.shift()?.trim() ?? "")) return null;
  const names: string[] = [];
  for (const row of rows) {
    const match = /^(?:"((?:[^"]|"")*)"|([^",]*))$/.exec(row.trim());
    if (!match) return null;
    const name = (match[1] ?? match[2]).replaceAll('""', '"').trim();
    if (!name) return null;
    names.push(name);
  }
  return names.length ? names : null;
}

function videoLink(value: string) {
  const video = parseWatchSource(value);
  if (video?.provider !== "YouTube" || !video.sourceUrl.startsWith("https://www.youtube.com/watch?v=")) return null;
  return video.sourceUrl;
}

const lines = (input: string) => input.split(/\r\n?|\n/).map(row => row.trim()).filter(Boolean);
const whole = (value: string, min: number, max: number) =>
  /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
const plain = (input: string, max: number) =>
  !!input && input.length <= max && !/[\p{Cc}\u2014]|benefit\s*hub/iu.test(input);

function validPhoto(value: string) {
  const prefix = "data:image/jpeg;base64,";
  if (value.length > maxPhotoLength || !value.startsWith(prefix)) return false;
  const encoded = value.slice(prefix.length);
  if (!encoded.startsWith("/9j/") || encoded.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  return atob(encoded.slice(-8)).endsWith("\xff\xd9");
}

export const maxPhotoLength = 500_000;
const fields = new Set([
  "orgType", "name", "why", "goal", "photo", "youtube", "roster",
  "support", "board", "count", "step", "purpose", "endsOn", "organizationId", "requestId",
]);

type ParsedIntake = { value: Intake } | { error: string };

export function parseIntake(form: FormData, today = new Date().toISOString().slice(0, 10)): ParsedIntake {
  const seen = new Set<string>();
  for (const [name, value] of form) {
    if (!fields.has(name) || seen.has(name) || typeof value !== "string") return { error: "Review the form and try again." };
    seen.add(name);
  }
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const orgType = read("orgType"), purpose = read("purpose");
  if (orgType !== "school_team" && orgType !== "church" && orgType !== "nonprofit" && orgType !== "individual") {
    return { error: "Choose the type of fundraiser." };
  }
  if (purpose !== "camp" && purpose !== "designated") return { error: "Choose how the money will be used." };
  const name = read("name"), why = read("why").replace(/\r\n?|\n/g, " ");
  if (!plain(name, 120) || !plain(why, 1200)) {
    return { error: "Check the name and reason for raising money. Use plain text without em dashes or supplier names." };
  }
  const goal = read("goal"), endsOn = read("endsOn");
  if (!whole(goal, 1, 100_000_000)) return { error: "Enter a goal of $1 to $100,000,000 in whole dollars." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || !Number.isFinite(Date.parse(endsOn)) ||
      new Date(endsOn).toISOString().slice(0, 10) !== endsOn || endsOn < today ||
      Date.parse(endsOn) - Date.parse(today) > 365 * 86_400_000) {
    return { error: "Choose an end date between today and 365 days from now." };
  }

  const photo = read("photo");
  if (photo && !validPhoto(photo)) return { error: "Choose another photo." };
  const youtube = lines(read("youtube")).map(videoLink);
  if (youtube.length > 3 || !youtube.every(link => link !== null)) {
    return { error: "Use up to three YouTube video links, one per line." };
  }

  const roster = lines(read("roster"));
  if (!roster.length || roster.length > 200 || roster.some(label => !plain(label, 60) || label.includes("@"))) {
    return { error: "Enter 1 to 200 display names of up to 60 characters each. Leave out email addresses." };
  }
  const amounts = read("support").split(",").map(value => value.trim());
  const support = amounts.map(Number);
  if (amounts.length > 12 || !amounts.every(value => whole(value, 1, 100_000)) || new Set(support).size !== amounts.length) {
    return { error: "Enter 1 to 12 different support amounts from $1 to $100,000 in whole dollars. Separate them with commas." };
  }
  const enabled = form.has("board");
  const count = enabled ? read("count") : "30", step = enabled ? read("step") : "5";
  if ((enabled && read("board") !== "on") || (!enabled && (form.has("count") || form.has("step"))) ||
      !whole(count, 3, 120) || !whole(step, 1, 100)) {
    return { error: "Use 3 to 120 tiles with a step of $1 to $100." };
  }
  return { value: {
    orgType, name, why, goal: Number(goal), endsOn, purpose,
    photo: photo || null, youtube, roster, support,
    board: { enabled, count: Number(count), step: Number(step) },
  } };
}
