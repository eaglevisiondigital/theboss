// This adapter belongs only to the loopback TEST review. It never accepts a DB URL.
import { readFileSync } from "node:fs";
import { merchantMigration, seedDiscounts } from "./merchant-fixture";
import { merchantAvailable } from "../../src/lib/member/merchant-feed";
import { memberDeals, publishMemberDealAlerts, selectedDeal } from "../../src/lib/member/deals";
import { openPortal } from "../back-office/accounts";
import { schema } from "../back-office/schema";
import { directory } from "../../src/lib/back-office/fixtures";
import { personId } from "../../src/lib/trials/identity";
import type { Db } from "../../src/lib/trials/database";
import { addCampaign, campaigns } from "../../src/lib/trials/lifecycle";
import { addLocation } from "../../src/lib/trials/locations";
import cities from "../../src/lib/member/cities.fixture.json";
import { dealsSchema, seedMemberDeals } from "../../src/lib/member/deals-fixture";
import { postWallet } from "../../src/lib/member/wallet";
import type { Asset } from "../back-office/app";

export const memberAccounts = ["trial-one", "trial-two", "trial-three", "parent-empty", "spouse", "serving",
  "supporter", "supporter-bucks"];

export function memberAssets(assets: Map<string, Asset>) {
  const read = (name: string) => readFileSync("scripts/member/" + name);
  assets.set("/portal.css", { type: "text/css",
    body: new Uint8Array(Buffer.concat([assets.get("/portal.css")!.body, read("member.css")])) });
  assets.set("/assets/location.js", { type: "text/javascript", body: new Uint8Array(read("location.js")) });
  assets.set("/assets/expiry.js", { type: "text/javascript", body: new Uint8Array(read("expiry.js")) });
  const art = "boss-bucks-wallet-approved.png";
  assets.set("/assets/" + art, { type: "image/png", body: new Uint8Array(read(art)) });
}

// Both reviews run the registry's premium.sql unchanged. Only the first
// qualifying gift sets the start, including after cancellation or trial expiry.
export function memberSchema(merchant?: string) {
  const base = schema();
  const read = (name: string) => readFileSync("src/lib/member/" + name + ".sql", "utf8");
  const guards = [read("wallet"), read("deals")];
  if (merchant) guards.push(read("merchant-bridge"));
  const proposed = [...base.proposed, ...(merchant ? [merchant] : []), ...guards];
  return { ...base, guards, proposed };
}

// Early loopback reviews stored a different generated expression and checks
// inside PostgreSQL. Recompute only that derived column and refresh the guards
// in the same transaction. Keep the recorded gifts, contacts and journal.
async function upgradePreview(db: Db, premium: string, guards: string[]) {
  const { rows } = await db.query(`select 1 from information_schema.columns
    where table_schema='public' and table_name='people' and column_name='trial_premium_end'
      and is_generated='ALWAYS' and generation_expression like '%trial_start%'`);
  if (!rows.length) return;
  await db.exec("alter table public.people drop column trial_premium_end");
  await db.exec(premium);
  for (const sql of guards) await db.exec(sql);
  await db.exec(`update public.people set trial_status='premium' where trial_status='expired'
    and trial_premium_at <= now() and now() < trial_premium_end`);
}

// Add missing campaign rows only. Keep the registry's terms if an operator
// changes them, including when this local review is reopened.
export async function seedIntake(db: Db) {
  const known = new Set((await campaigns(db)).map(c => c.id));
  for (const { id, city, days, zip, latitude, longitude } of cities) {
    if (days !== 30 && days !== 60 && days !== 90) throw Error("Invalid TEST campaign term.");
    if (!known.has(id)) await addCampaign(db, { id, city, days });
    await addLocation(db, { zip, address: null, latitude, longitude });
  }
}

// Sample history for the eight named TEST accounts only. These are independent
// noncash events, never a signup award, a donation conversion or a checkout.
export async function sampleHistory(db: Db, person: string, now: string) {
  if (!memberAccounts.some(login => personId(login) === person)) return;
  await postWallet(db, person, { kind: "earn", reference: "test-credit:" + person,
    label: "Sample team credit", cents: 10000 }, now);
  await postWallet(db, person, { kind: "spend", reference: "test-spend:" + person,
    label: "Sample team gear", cents: 2450 }, now);
}

// The isolated preview has only synthetic identities. Resolve the already
// verified portal account inside this transaction, never from form values.
export async function localMemberSession(db: Db, person: string) {
  if (!await merchantAvailable(db)) return;
  await db.query(`select set_config('request.jwt.claims',jsonb_build_object(
      'role','authenticated','sub',a.auth_user_id,'session_id',s.id)::text,true)
    from public.user_accounts a join auth.sessions s on s.user_id=a.auth_user_id
    where a.person_id=$1 and a.account_status='active' limit 1`, [person]);
}

// Inbox IDs are historical. Only the current feed can supply a coupon path,
// including the current merchant version. Never copy the alert text into a URL.
export async function alertCoupons(db: Db, person: string, now: string, ids: string[]) {
  const wanted = new Set(ids.filter(id => selectedDeal(id) && id.split(":").length === 2));
  const coupons = new Map<string, string>();
  if (!wanted.size) return coupons;
  await localMemberSession(db, person);
  for (const { dealId } of await memberDeals(db, person, now)) {
    const id = dealId.split(":", 2).join(":");
    if (wanted.has(id) && selectedDeal(dealId)) coupons.set(id, dealId);
  }
  return coupons;
}

export async function openMemberPortal(dir?: string) {
  if (process.env.NODE_ENV === "production" || process.env.NETLIFY || process.env.VERCEL || process.env.CODEX_PREVIEW_HOST) {
    throw Error("Use the member review on loopback only.");
  }
  const merchant = merchantMigration();
  const sql = memberSchema(merchant);
  const pg = await openPortal({ ...sql, identity: dealsSchema() }, { dir });
  try {
    await pg.transaction(async db => {
      if (Boolean(merchant) !== await merchantAvailable(db)) {
        throw Error("Use a new local review directory when switching the merchant draft.");
      }
      await upgradePreview(db, sql.premium, sql.guards);
      await seedIntake(db);
      const { rows } = await db.query("select 1 from boss_private.member_test_counters limit 1");
      if (rows.length) {
        await publishMemberDealAlerts(db, new Date().toISOString());
        return;
      }
      const adults = directory.people.filter(row => !row.minor && !row.tags.includes("merchant")).map(row => row.id);
      await db.query("update auth.users set email_confirmed_at = now() where id = any($1::uuid[])",
        [[...adults, "merchant"].map(name => personId("auth:" + name))]);
      await seedMemberDeals(db, personId("merchant"), new Date().toISOString(), adults.map(personId));
      if (merchant) {
        await seedDiscounts(db);
        await publishMemberDealAlerts(db, new Date().toISOString());
      }
    });
    return pg;
  } catch (error) {
    await pg.close();
    throw error;
  }
}
