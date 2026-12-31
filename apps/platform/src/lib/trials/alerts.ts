import { coordinatePair } from "../discounts/discovery";
import type { Db } from "./database";
import { members } from "./lifecycle";
import { homePoints, resolveHome } from "./locations";
import type { Deal, Delivery, Member, Point } from "./types";

export { addLocation, locations, resolveHome, seedLocations } from "./locations";

// Great-circle distance on a sphere using the mean Earth radius in miles.
// Compare before rounding, including the 30-mile boundary.
function distance(a: Point, b: Point) {
  const radians = Math.PI / 180;
  const lat = Math.sin((b.latitude - a.latitude) * radians / 2);
  const lng = Math.sin((b.longitude - a.longitude) * radians / 2);
  const h = lat * lat + Math.cos(a.latitude * radians) * Math.cos(b.latitude * radians) * lng * lng;
  const radius = 6371.0088 / 1.609344;
  const miles = 2 * radius * Math.asin(Math.sqrt(Math.min(1, h)));
  // Remove only floating-point noise from coordinate subtraction at the edge.
  return Math.abs(miles - 30) <= 4 * radius * Number.EPSILON ? 30 : miles;
}

function plain(value: string, limit: number) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= limit &&
    !/[\p{Cc}\p{Cf}\u2014]/u.test(value);
}

// The caller wraps deal creation and TEST delivery in a single transaction.
// A replay never produces an alert for a later signup or a newly enabled channel.
export async function addDeal(db: Db, input: Deal, now: string) {
  const { id, latitude, longitude } = input;
  if (!plain(id, 100) || !plain(input.title, 120) || !plain(input.code, 48) ||
      !coordinatePair(latitude, longitude) || id.trim() !== id) {
    throw Error("Check the deal details and coordinates.");
  }
  const title = input.title.trim();
  const code = input.code.trim();
  const recipients = (await members(db, now)).filter(member =>
    (member.status === "trial" || member.status === "premium") && (member.emailAlerts || member.textAlerts));
  const inserted = await db.query(`INSERT INTO boss_private.trial_deals (id, title, code, latitude, longitude, created_at)
    VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING RETURNING id`,
    [id, title, code, latitude, longitude, now]);
  if (!inserted.rows.length) {
    const { rows: [prior] } = await db.query<Deal>("SELECT * FROM boss_private.trial_deals WHERE id = $1", [id]);
    if (!prior || prior.latitude !== latitude || prior.longitude !== longitude || prior.title !== title || prior.code !== code) {
      throw Error("This deal ID is already in use.");
    }
    return;
  }
  if (!recipients.length) return;
  const homes = await homePoints(db, recipients);
  const deliveries: Pick<Delivery, "person" | "channel" | "miles">[] = [];
  for (const [index, member] of recipients.entries()) {
    const miles = distance(homes[index], input);
    if (miles > 30) continue;
    const person = member.person;
    if (member.emailAlerts) deliveries.push({ person, channel: "email", miles });
    if (member.textAlerts) deliveries.push({ person, channel: "text", miles });
  }
  if (!deliveries.length) return;
  // The TEST inbox is the only destination. Never put contact details or
  // premium codes into a notification or retained history.
  await db.query(`INSERT INTO boss_private.trial_test_inbox (person, deal_id, channel, sent_at, message, miles)
    SELECT person, $1, channel, $2, $3, miles
    FROM jsonb_to_recordset($4::jsonb) AS delivery(person uuid, channel text, miles double precision)`,
    [id, now, "Nearby deal · " + title, JSON.stringify(deliveries)]);
}

export async function alerts(db: Db, person: string): Promise<Delivery[]> {
  return (await db.query<Delivery>(`SELECT person, deal_id AS "dealId", channel,
    to_char(sent_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "sentAt", message, miles
    FROM boss_private.trial_test_inbox WHERE person = $1 ORDER BY sent_at DESC, deal_id, channel`, [person])).rows;
}

export async function deals(db: Db): Promise<Deal[]> {
  return (await db.query<Deal>(`SELECT id, title, code, latitude, longitude
    FROM boss_private.trial_deals ORDER BY created_at DESC, id`)).rows;
}

// Opt-out affects delivery only. Keep the same distance test for browsing and
// return premium codes only for members within their active benefit year.
export async function nearbyDeals(db: Db, member: Member): Promise<Deal[]> {
  if (member.status !== "trial" && member.status !== "premium") return [];
  const home = await resolveHome(db, member.zip, member.address);
  return (await deals(db)).filter(deal => distance(home, deal) <= 30)
    .map(deal => member.status === "premium" ? deal : { ...deal, code: "" });
}
