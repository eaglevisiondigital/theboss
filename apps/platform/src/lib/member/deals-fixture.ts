import { readFileSync, readdirSync } from "node:fs";
import { publishMemberDealAlerts } from "./deals";
import type { Db } from "../trials/database";

const discountRpc = "20261229111340_merchant_discounts.sql";
const discountDraft = new Set([discountRpc, "20261230110000_merchant_intake_history.sql",
  "20261230113000_discount_intake_consent.sql"]);

// A standalone fixture must start without the merchant RPC. The native race
// test installs it later, after exercising the original counter path.
export function fixtureMigrations(files: string[], reviewed?: string, read = (file: string) =>
  readFileSync("../../supabase/migrations/" + file, "utf8")) {
  const includeDraft = reviewed !== undefined;
  const names = files.filter(file => file.endsWith(".sql") && (includeDraft || !discountDraft.has(file)));
  if (includeDraft && !names.includes(discountRpc)) names.push(discountRpc);
  return names.sort().map(file => {
    if (file !== discountRpc || reviewed === undefined) return read(file);
    if (files.includes(file) && read(file) !== reviewed) throw Error("Merchant migration differs from the reviewed SQL.");
    return reviewed;
  });
}

export function localMigrations(reviewed?: string) {
  return fixtureMigrations(readdirSync("../../supabase/migrations/"), reviewed);
}

// Local PGlite only. Its postgres role already exists. Use every platform
// migration for the chosen mode, including eligibility, windows and triggers.
export function dealsSchema(reviewed?: string): string[] {
  return [
    readFileSync("../../supabase/tests/local-bootstrap.sql", "utf8").replace(/create role postgres [^;]+;/, ""),
    ...localMigrations(reviewed),
  ];
}

// Explicit synthetic participants get the same native TEST market coverage as
// supabase/tests/phase7b_family_money_status.sql. This fixture is independent of
// the premium check. There is no enrollment, purchase or production grant here.
export async function seedMemberDeals(db: Db, clerk: string, now: string, participants: string[]) {
  await db.query(`with product as (
      insert into public.discount_products(code,name,kind,status,created_by)
      values ('member_test','Member TEST coverage','digital','active',$1) returning id
    ), revision as (
      insert into public.discount_product_revisions(product_id,revision,membership_product_id,subject_type,
        claim_policy,currency,price_minor,country,region,market,tier,fulfillment_type,starts_at,created_by)
      select id,1,id,'person','authenticated_self','USD',0,'US','TX','Member TEST','local','digital',
        clock_timestamp() - interval '1 day',$1 from product returning *
    ), coverage as (
      insert into public.discount_memberships(product_id,subject_type,subject_id,country,region,market,state)
      select product_id,'person',person,country,region,market,'trial' from revision
        cross join unnest($2::uuid[]) person returning id,subject_id
    )
    insert into public.discount_member_sources(membership_id,revision_id,kind,source_key,tier,starts_at,ends_at)
    select c.id,r.id,'fundraising_trial','test-member:' || c.subject_id,r.tier,r.starts_at,
      clock_timestamp() + interval '1 year' from coverage c cross join revision r`, [clerk, participants]);

  const { rows: [market] } = await db.query<{ id: string }>(`
    insert into public.merchant_markets(country,region,market) values ('US','TX','Member TEST') returning id`);
  for (const sample of inventory) {
    const { rows: [store] } = await db.query<{ id: string }>(`
      insert into public.merchants(name,category,primary_market_id,status,created_by,description,logo_ref)
        values ($1,$2,$3,'active',$4,$5,$6) returning id`, [sample.name, sample.category, market.id,
      clerk, sample.description, "/merchant-images/" + sample.mark + ".png"]);
    await db.query(`insert into public.merchant_modules(merchant_id,module_id,status,configuration)
      select $1,id,'active','{"portal":true,"offers":true,"redemption":true}' from public.modules where key='commerce'`,
    [store.id]);
    // The native clerk verifies the BOSS proof. No reusable merchant code.
    await db.query(`insert into boss_private.merchant_redemption_methods(merchant_id,method) values ($1,'honor')`, [store.id]);
    const zone = sample.mark === "ridge" ? "America/Denver" : "America/Chicago";
    const { rows: [offer] } = await db.query<{ id: string; family_id: string }>(`with family as (
        insert into public.merchant_offer_families(merchant_id,usage_limit,reset_period,usage_timezone,created_by)
        values ($1,$2,'lifetime',$3,$4) returning id)
      insert into public.merchant_offer_revisions(merchant_id,family_id,revision,title,description,offer_type,
        discount_bps,qualification,exclusions,stacking,starts_at,ends_at,location_policy,created_by)
      select $1,id,1,$5,$6,'percentage_off',$7,'none',$8,'none',clock_timestamp() - interval '1 day',
        clock_timestamp() + interval '1 year','selected',$4 from family returning id,family_id`,
    [store.id, sample.total, zone, clerk, sample.title, sample.offer, sample.percent * 100, sample.exclusions]);
    await db.query(`insert into boss_private.member_test_rules(family_id,daily_limit,mode) values ($1,$2,$3)`,
      [offer.family_id, sample.daily, sample.mode]);
    for (const site of sample.locations) {
      const { rows: [location] } = await db.query<{ id: string }>(`
        insert into public.merchant_locations(merchant_id,market_id,name,address,city,postal_code,timezone,phone)
        values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [store.id, market.id, site.name, site.address, site.city, site.zip, zone, site.phone]);
      await db.query(`insert into public.merchant_offer_locations(merchant_id,revision_id,location_id)
        values ($1,$2,$3)`, [store.id, offer.id, location.id]);
      await db.query(`with assignment as (
        insert into public.merchant_access_assignments(merchant_id,location_id,person_id,role_id,granted_by)
          select $1,$2,$3,id,$3 from public.roles where key='redemption_clerk' returning id)
        insert into boss_private.member_test_counters(assignment_id,revision_id,location_id,variant,instructions)
          select id,$4,$2,$5,$6 from assignment`,
      [store.id, location.id, clerk, offer.id, site.variant, site.instructions]);
      await db.query(`insert into boss_private.discounts_location_coordinates(location_id,latitude,longitude)
        values ($1,$2,$3)`, [location.id, site.latitude, site.longitude]);
    }
    await db.query(`insert into public.merchant_offer_events(revision_id,state,actor_id)
      values ($1,'published',$2)`, [offer.id, clerk]);
  }
  await publishMemberDealAlerts(db, now);
}

// Input only for the TEST fixture above. Member reads never use this list.
const inventory = [
  {
    mark: "pine", name: "Pine Street Sports", category: "retail", description: "We outfit local teams for practice and game day.",
    title: "20% off team gear", offer: "Save 20% on one team jersey or warmup top.", percent: 20, exclusions: "Excludes clearance items.",
    total: 1, daily: 1, mode: "show",
    locations: [
      { name: "Austin", address: "10 Sample Lane", city: "Austin", zip: "78701", phone: "+15125550121",
        latitude: 30.2672, longitude: -97.7431, variant: "Austin team shop", instructions: "Show this receipt to the cashier at Austin." },
    ],
  },
  {
    mark: "lake", name: "Lake Running Co.", category: "retail", description: "Our team fits running shoes for the road and trail.",
    title: "10% off shoes", offer: "Save 10% on one pair of running shoes.", percent: 10, exclusions: "Excludes custom orders.",
    total: 4, daily: 2, mode: "code",
    locations: [
      { name: "Downtown Dallas", address: "21 Sample Avenue", city: "Dallas", zip: "75201", phone: "+12145550122",
        latitude: 32.7767, longitude: -96.797, variant: "Dallas road shoes", instructions: "Give this code to the cashier at Downtown Dallas." },
      { name: "West Fort Worth", address: "36 Sample Road", city: "Fort Worth", zip: "76116", phone: "+18175550123",
        latitude: 32.723, longitude: -97.445, variant: "Fort Worth trail shoes", instructions: "Give this code to the cashier at West Fort Worth." },
    ],
  },
  {
    mark: "brook", name: "Brook Café", category: "restaurants", description: "We serve breakfast and lunch all week.",
    title: "15% off breakfast", offer: "Save 15% on any breakfast plate.", percent: 15, exclusions: "Drinks sold separately.",
    total: 3, daily: 2, mode: "barcode",
    locations: [
      { name: "Houston", address: "44 Sample Street", city: "Houston", zip: "77002", phone: "+17135550124",
        latitude: 29.7604, longitude: -95.3698, variant: "Houston breakfast menu", instructions: "Ask the cashier to scan this barcode at Houston." },
    ],
  },
  {
    mark: "ridge", name: "Ridge Outfitters", category: "retail", description: "Find supplies for day hikes and weekend camping trips.",
    title: "25% off backpacks", offer: "Save 25% on one hiking backpack.", percent: 25, exclusions: "Excludes rentals.",
    total: 2, daily: 1, mode: "qr",
    locations: [
      { name: "El Paso", address: "51 Sample Way", city: "El Paso", zip: "79901", phone: "+19155550125",
        latitude: 31.7619, longitude: -106.485, variant: "El Paso day packs", instructions: "Ask the cashier to scan this QR code at El Paso." },
    ],
  },
];
