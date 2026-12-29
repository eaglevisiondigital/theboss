import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Db } from "../../src/lib/trials/database";
import marks from "./marks.fixture.json";

// PR #76 is separate from the back-office base. Consume its reviewed migration
// unchanged in a disposable local preview. No checkout of the other line needed.
export function merchantMigration() {
  const path = process.env.BOSS_TEST_MERCHANT_SQL;
  if (!path) return;
  const sql = readFileSync(path, "utf8");
  if (createHash("sha256").update(sql).digest("hex") !==
      "e7d7bff998ada7ee266f9f3cdcded38edf5649b7147f0c95063cfd00f3165ea7") {
    throw Error("Use the reviewed PR #76 TEST migration.");
  }
  return sql;
}

// Convert only the isolated sample inventory to merchant-owned placements.
// Each profile requires an annual standing offer before a capped special.
// Only the four specials are placed in the review market.
export async function seedDiscounts(db: Db) {
  await db.query(`insert into auth.sessions(id,user_id)
    select gen_random_uuid(),u.id from auth.users u join public.user_accounts a on a.auth_user_id=u.id
      where u.email_confirmed_at is not null and a.person_id in (
        select subject_id from public.discount_memberships where market='Member TEST' and subject_type='person'
        union select clerk from boss_private.member_offers
      )`);
  await db.query(`insert into boss_private.merchant_discount_states(location_id,state)
    select location_id,region from boss_private.member_offers`);
  await db.query(`insert into boss_private.merchant_discount_profiles(merchant_id,logo,enrollment)
    select m.id,$1::jsonb->>split_part(split_part(m.logo_ref,'/',3),'.',1),row_number() over(order by m.id)
    from public.merchants m where m.id in (select merchant_id from boss_private.member_offers)`, [JSON.stringify(marks)]);
  await db.query(`insert into boss_private.merchant_discount_deals(merchant_id,description,instructions,
    offer_type,photo,redemption_method,standing,usage_timezone,starts_at,ends_at)
    select merchant_id,'TEST annual discount','Show the code.','other',$1,'app',true,
      'America/Chicago',now()-interval '2 days',now()+interval '2 years'
    from boss_private.merchant_discount_profiles`, [marks.photo]);
  await db.query(`insert into boss_private.merchant_discount_deals(merchant_id,description,instructions,
    exclusions,offer_type,discount_bps,photo,redemption_method,standing,usage_limit,daily_limit,
    total_limit,usage_timezone,starts_at,ends_at)
    select distinct on (o.merchant_id) o.merchant_id,o.terms->>'description',
      case when r.mode='code' then 'Give the code to the cashier.' else c.instructions end,
      o.terms->>'exclusions','percentage_off',(o.terms->>'discount_bps')::int,$1,
      case when r.mode='show' then 'app' else r.mode end,false,100,r.daily_limit,
      o.usage_limit,o.usage_timezone,o.starts_at,o.ends_at
    from boss_private.member_offers o join boss_private.member_test_rules r using(family_id)
    join boss_private.member_test_counters c using(revision_id,location_id)
    order by o.merchant_id,o.location_id`, [marks.photo]);
  await db.query(`insert into boss_private.merchant_discount_locations(merchant_id,deal_id,location_id,variant)
    select o.merchant_id,d.id,o.location_id,o.variant from boss_private.member_offers o
    join boss_private.merchant_discount_deals d using(merchant_id) where not d.standing`);
}
