import { uuid } from "../communications/input";
import type { Json } from "../supabase/database.types";
import { methods, offerTypes } from "./contracts";

const states = new Set(("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE " +
  "NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI").split(" "));

class InvalidForm extends Error {}

function check(value: unknown): asserts value {
  if (!value) throw new InvalidForm();
}

function id(value: unknown) {
  check(uuid(value));
  return value.toLowerCase();
}

function positive(value: string, max = 2_147_483_647) {
  check(/^[1-9]\d*$/.test(value) && Number(value) <= max);
  return Number(value);
}

// Convert dollars to cents and percentages to basis points without floating point rounding.
function hundredths(value: string, max = 1_000_000_000) {
  check(/^\d+(\.\d{1,2})?$/.test(value));
  const [whole, decimal = ""] = value.split(".");
  const result = Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  check(result > 0 && result <= max);
  return result;
}

// The offer editor labels both date controls in UTC. Reject calendar overflow.
function timestamp(value: string) {
  check(/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?Z?$/.test(value));
  const local = value.replace(/Z$/, "");
  const date = new Date(local + "Z");
  check(date.getUTCFullYear() > 0 && date.toISOString().startsWith(local));
  return date.toISOString();
}

function coordinate(value: string, bound: number) {
  check(/^-?\d+(\.\d+)?$/.test(value) && Math.abs(Number(value)) <= bound);
  return Number(value);
}

function phone(value: string) {
  check(/^\+?[0-9 ().-]+$/.test(value));
  const digits = value.replace(/\D/g, "");
  check(value[0] !== "+" || /^1\d{10}$/.test(digits));
  check(/^1?\d{10}$/.test(digits));
  return digits.slice(-10);
}

async function webp(file: File, limit: number) {
  check(file.type === "image/webp" && file.size >= 20 && file.size <= limit);
  const bytes = Buffer.from(await file.arrayBuffer());
  check(bytes.toString("latin1", 0, 4) === "RIFF" && bytes.readUInt32LE(4) + 8 === bytes.length);
  check(bytes.toString("latin1", 8, 12) === "WEBP" && ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("latin1", 12, 16)));
  check(bytes.readUInt32LE(16) > 0 && bytes.readUInt32LE(16) <= bytes.length - 20);
  return "data:image/webp;base64," + bytes.toString("base64");
}

// Allow only the fields used by this action and shape. A location selection is
// the sole repeatable control. SQL checks the actor, catalog and current state.
async function command(form: FormData, issue: boolean) {
  const used = new Set<string>();
  const result: Record<string, Json> = {};

  function take(key: string) {
    used.add(key);
    const fields = form.getAll(key);
    check(fields.length <= 1);
    return fields[0];
  }

  function text(key: string, max = 500, optional = false) {
    const raw = take(key);
    if (optional && raw === undefined) return "";
    check(typeof raw === "string" && raw.length <= max * 2);
    const value = raw.replace(/[\r\n\t]+/g, " ").trim();
    check((optional || value) && value.length <= max && !/[<>\p{Cc}]/u.test(value));
    return value;
  }

  function copy(key: string, optional = false, max = 500) {
    const value = text(key, max, optional);
    check(!/(?:\/\/|\b(?:https?|ftp|mailto|tel|data|javascript):|\bwww\.|[\p{L}\p{N}-]+\.[\p{L}]{2,}\b)/iu.test(value));
    return value;
  }

  async function image(key: "photo" | "logo", required: boolean) {
    const file = take(key);
    // Unchanged browser file inputs arrive either absent or as an unnamed empty file.
    if (!required && (file === undefined || (typeof file !== "string" && !file.name && !file.size))) return;
    check(file && typeof file !== "string");
    result[key] = await webp(file, key === "logo" ? 74_000 : 185_000);
  }

  function edit(key: string) {
    if (!form.has(key)) return false;
    result[key] = id(text(key));
    result.version = positive(text("version"));
    return true;
  }

  function placement() {
    used.add("location_ids");
    const locations = form.getAll("location_ids").map(id);
    check(locations.length >= 1 && locations.length <= 100 && new Set(locations).size === locations.length);
    result.location_ids = locations;
    const variants: Record<string, string> = {};
    for (const location of locations) {
      const value = copy("variant." + location, true);
      if (value) variants[location] = value;
    }
    result.variants = variants;
    const standing = text("standing", 5, true);
    check(["", "true", "false"].includes(standing));
    result.standing = standing === "true";
    if (result.standing) return;
    const limit = text("usage_limit", 5, true);
    check(["", "100", "1000", "10000"].includes(limit));
    if (limit) result.usage_limit = Number(limit);
    const start = text("starts_at", 32, true);
    const end = text("ends_at", 32, true);
    if (start) result.starts_at = timestamp(start);
    if (end) result.ends_at = timestamp(end);
    if (start && end) check(String(result.starts_at) < String(result.ends_at));
  }

  async function offer(intake: boolean) {
    const shape = text("offer_type");
    const method = text("redemption_method");
    check(offerTypes.some(type => type === shape) && methods.some(type => type === method));
    result.offer_type = shape;
    result.redemption_method = method;
    result.description = copy("description");
    result.instructions = copy("instructions");
    result.exclusions = copy("exclusions", true);
    if (shape === "percentage_off") {
      result.discount_bps = hundredths(text("percentage"), 10_000);
      const cap = text("max_discount", 32, true);
      if (cap) result.maximum_minor = hundredths(cap);
    } else if (shape === "fixed_amount_off") {
      result.amount_minor = hundredths(text("amount"));
      const minimum = text("minimum", 32, true);
      if (minimum) result.minimum_minor = hundredths(minimum);
    }
    await image("photo", intake || !edit("deal_id"));
    if (!intake) placement();
    if (result.standing) return;
    const daily = text("daily_limit", 10, true);
    const total = text("total_limit", 10, true);
    if (daily) result.daily_limit = positive(daily);
    if (total) result.total_limit = positive(total);
    if (daily && total) check(Number(daily) <= Number(total));
  }

  const action = issue ? "issue" : text("action");
  result.action = action;
  result.request_id = id(text("request_id"));

  if (action === "issue") {
    check(issue);
    result.deal_id = id(text("deal_id"));
    result.location_id = id(text("location_id"));
    result.version = positive(text("version"));
  } else if (action === "redeem") {
    result.location_id = id(text("location_id"));
    const token = text("token").toUpperCase();
    check(/^[0-9A-F]{12}$/.test(token));
    result.token = token;
  } else if (action === "push.save" || action === "feature") {
    result.merchant_id = id(text("merchant_id"));
    result.deal_id = id(text("deal_id"));
    if (action === "push.save") {
      result.message = copy("message", false, 240);
    } else {
      result.market = text("market", 100);
      check(form.has("rank"));
      const rank = text("rank", 2, true);
      result.rank = rank ? positive(rank, 18) : null;
    }
  } else {
    const intake = action === "intake";
    check(intake || ["merchant.save", "location.save", "deal.save"].includes(action));
    if (!intake && action !== "merchant.save") result.merchant_id = id(text("merchant_id"));
    if (action !== "deal.save") {
      result.name = text("name", 120);
      result.market = text("market", 100);
    }
    if (intake || action === "merchant.save") {
      result.category = text("category", 40);
      check(/^[a-z][a-z0-9_]{1,39}$/.test(result.category));
      if (form.has("business_description")) result.business_description = copy("business_description", true);
      await image("logo", intake || !edit("merchant_id"));
    }
    if (intake || action === "location.save") {
      if (intake) result.location_name = text("location_name", 120);
      else edit("location_id");
      result.address = text("address", 250);
      result.city = text("city", 100);
      result.state = text("state", 2).toUpperCase();
      check(states.has(result.state));
      result.postal_code = text("postal_code", 10);
      check(/^\d{5}(-\d{4})?$/.test(result.postal_code));
      result.timezone = text("timezone", 80);
      result.phone = phone(text("phone", 30));
      result.latitude = coordinate(text("latitude", 32), 90);
      result.longitude = coordinate(text("longitude", 32), 180);
    }
    if (intake || action === "deal.save") await offer(intake);
  }
  for (const key of form.keys()) check(key.startsWith("$ACTION_") || used.has(key));
  return result;
}

export async function parseDiscountForm(form: FormData, issue = false): Promise<Record<string, Json> | null> {
  if (!(form instanceof FormData)) return null;
  try {
    return await command(form, issue);
  } catch (error) {
    if (error instanceof InvalidForm) return null;
    throw error;
  }
}
