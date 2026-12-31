import { minorAmount, preview } from "../fundraising/contracts";

// This is the supporter projection. Organization, owner, payout route and
// private agreement terms come from the portal and never belong in this object.
export type Mission = {
  type: "missions-trip";
  name: string;
  individual: string;
  destination: string;
  why: string;
  purpose: string;
  endsOn: string;
  goalCents: number;
  tileCount: number;
  startCents: number;
  incrementCents: number;
  holdSeconds: number;
};

export const missionLimits = { name: 120, individual: 60, destination: 100, why: 1200, purpose: 240 };
const fields = new Set([
  "action", "csrf", "type", ...Object.keys(missionLimits), "endsOn", "goal",
  "tileCount", "start", "increment", "holdMinutes", "platformPercent", "processingPercent", "agreement",
]);

function publicText(input: string, field: keyof typeof missionLimits, label: string) {
  const value = field === "why" ? input.replace(/\r\n?/g, "\n") : input;
  if (!value || value.length > missionLimits[field]) {
    throw new Error(`Enter ${label} in up to ${missionLimits[field]} characters.`);
  }
  const text = field === "why" ? value.replaceAll("\n", " ") : value;
  if (/[\p{Cc}\p{Cf}\u2014<>@]|benefit\s*hub/iu.test(text) ||
      /:\/\/|\bwww\.|\b[\w-]+\.[a-z]{2,}\b|\b(?:\d[ ().+-]*){9}\d\b/i.test(text)) {
    throw new Error(`Check ${label}. Use plain text without links, contact details, em dashes or supplier names.`);
  }
  return value;
}

function dollars(input: string, label: string) {
  const cents = minorAmount(input);
  if (cents === null || cents < 100 || cents > 10_000_000_000) {
    throw new Error(`Enter ${label} from 1 to 100,000,000 dollars with up to two decimal places.`);
  }
  return cents;
}

function day(value: string) {
  const date = Date.parse(value);
  if (!/^\d{4}-\d\d-\d\d$/.test(value) || !Number.isFinite(date) ||
      new Date(date).toISOString().slice(0, 10) !== value) {
    throw new Error("Use a valid calendar date.");
  }
  return date;
}

export function parseMission(form: FormData, today: string): Mission {
  const values = new Map<string, string>();
  for (const [key, value] of form) {
    if (!fields.has(key) || values.has(key) || typeof value !== "string") {
      throw new Error("Review the fundraiser form and try again.");
    }
    values.set(key, value.trim());
  }
  const read = (key: string) => values.get(key) ?? "";
  if (read("type") !== "missions-trip" || (values.has("action") && read("action") !== "mission-create")) {
    throw new Error("Choose an individual missions trip.");
  }
  const endsOn = read("endsOn");
  const duration = day(endsOn) - day(today);
  if (duration < 0 || duration > 365 * 86_400_000) {
    throw new Error("Choose an end date between today and 365 days from now.");
  }
  const tileCount = Number(read("tileCount"));
  if (!/^\d{1,2}$/.test(read("tileCount")) || tileCount < 1 || tileCount > 50) {
    throw new Error("Use 1 to 50 tiles.");
  }
  if (!/^(8|9|10)$/.test(read("holdMinutes"))) {
    throw new Error("Choose a hold time of 8, 9 or 10 minutes.");
  }
  const startCents = dollars(read("start"), "the first tile amount");
  const incrementCents = dollars(read("increment"), "the increase per tile");
  const board = preview(startCents, incrementCents, tileCount);
  if (!board || board.total > 1_000_000_000) {
    throw new Error("The board total exceeds 10 million dollars. Reduce the tile count or amounts.");
  }
  return {
    type: "missions-trip",
    name: publicText(read("name"), "name", "the fundraiser name"),
    individual: publicText(read("individual"), "individual", "a display name"),
    destination: publicText(read("destination"), "destination", "the destination"),
    why: publicText(read("why"), "why", "the trip story"),
    purpose: publicText(read("purpose"), "purpose", "the designated purpose"),
    endsOn, goalCents: dollars(read("goal"), "the goal"),
    tileCount, startCents, incrementCents, holdSeconds: Number(read("holdMinutes")) * 60,
  };
}
