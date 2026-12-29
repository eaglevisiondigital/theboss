import { PGlite } from "@electric-sql/pglite";
import { directory } from "../../src/lib/back-office/fixtures";
import { personId } from "../../src/lib/trials/identity";
import { addCampaign } from "../../src/lib/trials/lifecycle";
import places from "../../src/lib/trials/places.fixture.json";
import { seedLocations } from "../../src/lib/trials/locations";
import type { Db } from "../../src/lib/trials/database";
import type { schema } from "./schema";

export type Schema = ReturnType<typeof schema>;
export type Accounts = Db & {
  transaction<T>(callback: (db: Db) => Promise<T>): Promise<T>;
};

// These references are fixture data. The service never branches on a city.
export async function seedCampaigns(db: Db) {
  for (const { id, city, days } of places.campaigns) {
    if (days !== 30 && days !== 60 && days !== 90) throw Error("Invalid TEST term.");
    await addCampaign(db, { id, city, days });
  }
  await seedLocations(db);
}

// This is called once at portal creation, before anyone follows a trial link.
export async function seedPeople(db: Db, names: string[]) {
  for (const name of names) {
    const actor = directory.people.find(row => row.id === name);
    await db.query("insert into auth.users(id) values ($1)", [personId("auth:" + name)]);
    await db.query("insert into public.people(id, display_name) values ($1, $2)", [personId(name), actor?.name ?? name]);
    await db.query(`insert into public.user_accounts(id, person_id, auth_user_id, account_status)
      values ($1, $2, $3, 'active')`, [personId("account:" + name), personId(name), personId("auth:" + name)]);
  }
}

export async function activePerson(db: Pick<Db, "query">, login: string) {
  const { rows } = await db.query<{ id: string; name: string; choice: string | null }>(`
    select p.id, p.display_name as name, p.trial_choice_name as choice from public.user_accounts a
      join public.people p on a.person_id = p.id
      where a.auth_user_id = $1 and a.account_status = 'active' and p.status = 'active'`,
  [personId("auth:" + login)]);
  return rows.length === 1 && rows[0].id === personId(login) ? rows[0] : null;
}

// Single embedded PostgreSQL engine for the entire synthetic portal. Never run
// the local Auth bootstrap against a network PostgreSQL or Supabase connection.
export async function openPortal(sql: Schema, options: { dir?: string; archive?: Blob; people?: string[] } = {}) {
  const pg = await PGlite.create({ dataDir: options.dir, loadDataDir: options.archive });
  try {
    const check = await pg.query<{ready: boolean; premium: boolean}>(`select
      to_regclass('public.people') is not null as ready,
      exists (select 1 from pg_catalog.pg_attribute where attrelid = to_regclass('public.people')
        and attname = 'trial_premium_end' and not attisdropped) as premium`);
    if (!check.rows[0].ready) {
      if (options.archive) throw Error("Missing portal identity schema.");
      await pg.transaction(async db => {
        for (const statement of sql.identity) await db.exec(statement);
        await seedPeople(db, options.people ?? directory.people.map(row => row.id));
        for (const statement of sql.proposed) await db.exec(statement);
        await seedCampaigns(db);
        await db.exec(`create table boss_private.portal_version (id boolean primary key check(id), revision integer not null);
          insert into boss_private.portal_version values(true, 0);`);
      });
    } else if (!check.rows[0].premium) {
      // Reopen older local previews in place, preserving their original TEST gifts.
      await pg.exec(sql.premium);
    }
    return pg;
  } catch (error) {
    await pg.close();
    throw error;
  }
}
