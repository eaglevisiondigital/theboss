import { directory } from "../back-office/fixtures";
import type { Db } from "./database";
import { resolveHome } from "./locations";
import type { Campaign, Choice, Donation, Member, Signup } from "./types";

export const choices: Choice[] = [...directory.organizations, ...directory.teams].map(({ id, name }) => ({ id, name }));

function clean(value: string, max: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max || /[\p{Cc}\p{Cf}\u2014]/u.test(value)) {
    throw new Error("Check the required fields.");
  }
  return value.trim();
}

function instant(now: string) {
  const millis = Date.parse(now);
  if (!Number.isFinite(millis)) throw new Error("Invalid TEST clock.");
  const iso = new Date(millis).toISOString();
  if (iso !== now && iso.replace(".000Z", "Z") !== now) throw new Error("Use a UTC timestamp.");
  return iso;
}

export async function campaigns(db: Db) {
  return (await db.query<Campaign>("SELECT id, city, days FROM boss_private.trial_campaigns ORDER BY city, id")).rows;
}

export async function addCampaign(db: Db, input: Campaign) {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(clean(input.id, 64)) ||
      input.id.trim() !== input.id || ![30, 60, 90].includes(input.days)) {
    throw new Error("Choose a campaign ID and a 30, 60, or 90 day trial.");
  }
  const inserted = await db.query(`WITH city AS (
    INSERT INTO boss_private.trial_cities(city) SELECT $2::text
    WHERE NOT EXISTS (SELECT 1 FROM boss_private.trial_campaigns WHERE id = $1)
    ON CONFLICT DO NOTHING
  ) INSERT INTO boss_private.trial_campaigns(id, city, days) VALUES($1, $2, $3)
    ON CONFLICT(id) DO NOTHING RETURNING id`, [input.id, clean(input.city, 100), input.days]);
  if (!inserted.rows.length) throw new Error("That campaign ID is already in use.");
}

function phone(value: string) {
  const digits = clean(value, 32).replace(/[ ().-]/g, "");
  if (!/^(?:\+?1)?[0-9]{10}$/.test(digits)) throw new Error("Enter a US mobile number.");
  return "+1" + digits.slice(-10);
}

function toggle(value: boolean) {
  if (typeof value !== "boolean") throw new Error("Select your notification preferences.");
  return value;
}

const activeAccount = `p.status = 'active' AND EXISTS (
  SELECT 1 FROM public.user_accounts a WHERE a.person_id = p.id
    AND a.account_status = 'active' AND a.auth_user_id IS NOT NULL
)`;

// The person UUID comes from the signed-in BOSS account. Enrollment changes
// that row once. Referral city and length come only from the campaign record.
export async function signup(db: Db, person: string, input: Signup, now: string) {
  const email = clean(input.email, 254).toLowerCase();
  const choice = choices.find(item => item.id === input.choiceId);
  const zip = clean(input.zip, 5);
  const address = input.address?.trim() ? clean(input.address, 240) : null;
  if (!choice || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !/^\d{5}$/.test(zip)) {
    throw new Error("Check your email, ZIP and organization or team.");
  }
  await resolveHome(db, zip, address);
  const result = await db.query(`WITH enrolled AS (
    UPDATE public.people p SET first_name = $3, last_name = $4, primary_email = $5, primary_phone = $6,
      trial_zip = $7, trial_address = $8, trial_choice_id = $9, trial_choice_name = $10,
      trial_email_alerts = $11, trial_text_alerts = $12, trial_start = $13::timestamptz,
      trial_status = 'trial', trial_campaign_id = c.id, trial_city = c.city, trial_days = c.days
    FROM boss_private.trial_campaigns c
    WHERE p.id = $1 AND ${activeAccount} AND p.trial_status = 'none' AND c.id = $2
      AND NOT EXISTS (
        SELECT 1 FROM public.people other WHERE other.trial_status <> 'none'
        AND (lower(btrim(other.primary_email)) = $5
          OR right(regexp_replace(other.primary_phone, '[^0-9]', '', 'g'), 10) = right($6, 10))
      )
    RETURNING p.id, p.trial_start, p.trial_email_alerts, p.trial_text_alerts
  ) INSERT INTO boss_private.trial_consent(person, recorded_at, reason, email_alerts, text_alerts)
    SELECT id, trial_start, 'signup', trial_email_alerts, trial_text_alerts FROM enrolled RETURNING person`,
  [person, clean(input.campaignId, 64), clean(input.firstName, 80), clean(input.lastName, 80), email, phone(input.mobile),
    zip, address, choice.id, choice.name, toggle(input.emailAlerts), toggle(input.textAlerts), instant(now)]);
  if (!result.rows.length) throw new Error("Check the campaign and whether a trial already exists.");
}

// A qualifying TEST receipt starts an independent year. The stored signup
// anniversary still limits the first gift, never the duration of premium.
const benefitEnd = "COALESCE(trial_premium_end, trial_benefit_end)";
const effectiveStatus = `CASE
  WHEN trial_premium_at IS NOT NULL THEN
    CASE WHEN trial_premium_at <= $1::timestamptz AND $1::timestamptz < trial_premium_end
      THEN 'premium' ELSE 'expired' END
  WHEN trial_benefit_end <= $1::timestamptz OR (trial_status = 'trial' AND trial_end <= $1::timestamptz)
    THEN 'expired'
  ELSE trial_status END`;

// Effective access always ends at the boundary, even before an expiry sweep.
export async function expireTrials(db: Db, now: string) {
  await db.query(`UPDATE public.people SET trial_status = 'expired'
    WHERE trial_status NOT IN ('none','expired') AND (trial_premium_at IS NULL OR trial_premium_at <= $1::timestamptz)
      AND (${effectiveStatus}) = 'expired'`, [instant(now)]);
}

async function read(db: Db, now: string, person?: string) {
  const sql = `SELECT id AS person, trial_campaign_id AS "campaignId", trial_city AS city, trial_days AS days,
    first_name AS "firstName", last_name AS "lastName", primary_email AS email, primary_phone AS mobile,
    trial_zip AS zip, trial_address AS address, trial_choice_id AS "choiceId", trial_choice_name AS "choiceName",
    trial_email_alerts AS "emailAlerts", trial_text_alerts AS "textAlerts",
    to_char(trial_start AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS start,
    to_char(trial_end AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "trialEnd",
    to_char(trial_benefit_end AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "trialBenefitEnd",
    to_char(${benefitEnd} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "benefitEnd",
    to_char(trial_cancelled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "cancelledAt",
    to_char(trial_premium_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "premiumAt",
    ${effectiveStatus} AS status
    FROM public.people p WHERE ${activeAccount} AND trial_start <= $1::timestamptz`;
  const at = instant(now);
  return person === undefined
    ? (await db.query<Member>(sql + " ORDER BY id", [at])).rows
    : (await db.query<Member>(sql + " AND id = $2", [at, person])).rows;
}

export async function member(db: Db, person: string, now: string): Promise<Member | null> {
  if (!person) return null;
  return (await read(db, now, person))[0] ?? null;
}

export async function members(db: Db, now: string) {
  return read(db, now);
}

export async function cancel(db: Db, person: string, now: string) {
  const at = instant(now);
  const stopped = await db.query(`WITH stopped AS (
    UPDATE public.people p SET trial_cancelled_at = $1, trial_status = 'cancelled',
      trial_email_alerts = false, trial_text_alerts = false
    WHERE id = $2 AND ${activeAccount} AND trial_start <= $1 AND (${effectiveStatus}) = 'trial'
    RETURNING id
  ) INSERT INTO boss_private.trial_consent(person, recorded_at, reason, email_alerts, text_alerts)
    SELECT id, $1, 'cancel', false, false FROM stopped RETURNING person`, [at, person]);
  if (!stopped.rows.length && (await member(db, person, at))?.status !== "cancelled") {
    throw new Error("There is no active trial to cancel.");
  }
}

export async function preferences(db: Db, person: string, emailAlerts: boolean, textAlerts: boolean, now: string) {
  const updated = await db.query(`WITH changed AS (
    UPDATE public.people p SET trial_email_alerts = $3, trial_text_alerts = $4
    WHERE id = $2 AND ${activeAccount} AND trial_start <= $1
      AND ((${effectiveStatus}) IN ('trial', 'premium') OR (NOT $3 AND NOT $4))
    RETURNING id, trial_email_alerts, trial_text_alerts
  ) INSERT INTO boss_private.trial_consent(person, recorded_at, reason, email_alerts, text_alerts)
    SELECT id, $1, 'preferences', trial_email_alerts, trial_text_alerts FROM changed RETURNING person`,
  [instant(now), person, toggle(emailAlerts), toggle(textAlerts)]);
  if (!updated.rows.length) throw new Error("An active account is needed for deal alerts.");
}

// Only the TEST recorder can submit an event. The AFTER INSERT trigger updates
// the same account atomically, and a replay must match all original fields.
export async function donate(db: Db, input: Donation, now: string) {
  const reference = clean(input.reference, 100);
  if (!Number.isSafeInteger(input.cents) || input.cents <= 0) throw new Error("Enter a positive TEST amount.");
  const values = [reference, input.person, input.choiceId, input.cents];
  const inserted = await db.query(`INSERT INTO boss_private.trial_donations(reference, person, choice_id, cents, recorded_at)
    SELECT $1, id, trial_choice_id, $4, $5::timestamptz FROM public.people p
    WHERE id = $2 AND ${activeAccount} AND trial_choice_id = $3 AND trial_start <= $5 AND trial_benefit_end > $5
    ON CONFLICT(reference) DO NOTHING RETURNING reference`, [...values, instant(now)]);
  if (inserted.rows.length) return;
  const replay = await db.query(`SELECT 1 FROM boss_private.trial_donations
    WHERE reference = $1 AND person = $2 AND choice_id = $3 AND cents = $4`, values);
  if (!replay.rows.length) throw new Error("Check the TEST reference, member’s chosen team or organization, and activation deadline.");
}
