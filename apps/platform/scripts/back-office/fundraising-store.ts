import { isDeepStrictEqual } from "node:util";
import { directory, initialState } from "../../src/lib/back-office/fixtures";
import type { State } from "../../src/lib/back-office/model";
import type { Db } from "../../src/lib/trials/database";
import type { Accounts } from "./accounts";

// One query reads one MVCC snapshot. Order matters for roster exports, the
// currently selected campaign and calculation snapshots. No sign-in session,
// guardian grant or account secret is part of the fundraising data.
export async function readFundraising(db: Db): Promise<State> {
  const { rows } = await db.query<State>(`
    select v.revision, v.books,
      coalesce((select jsonb_agg(profile order by position) from boss_private.office_teams
        where profile ? 'ownerId'), '[]') as groups,
      coalesce((select jsonb_object_agg(id,settings) from boss_private.office_teams
        where settings is not null), '{}') as "teamSettings",
      (select jsonb_agg(c.profile || jsonb_build_object(
        'participants',coalesce((select jsonb_agg(p.profile order by position) from boss_private.office_participants p
          where p.campaign=c.id),'[]'),
        'sales',coalesce((select jsonb_agg(r.receipt order by position) from boss_private.office_receipts r
          where r.campaign=c.id),'[]'),
        'challenges',coalesce((select jsonb_agg(h.profile order by position) from boss_private.office_challenges h
          where h.campaign=c.id),'[]')
      ) order by c.position) from boss_private.office_campaigns c) as campaigns
    from boss_private.office_version v`);
  if (rows.length !== 1 || !Array.isArray(rows[0].campaigns)) throw Error("Missing fundraising records.");
  return rows[0];
}

async function writeRows(db: Db, state: State, before?: State) {
  const teams = [
    ...directory.teams.map(({ id, name, organizationId }) => ({ id, name, organizationId })),
    ...(state.groups ?? []),
  ];
  if (!before || !isDeepStrictEqual(state.groups, before.groups) ||
      !isDeepStrictEqual(state.teamSettings, before.teamSettings)) {
    await db.query(`insert into boss_private.office_teams(id,position,profile,settings)
      select item->>'id', ord, item, ($2::jsonb)->(item->>'id')
      from jsonb_array_elements($1::jsonb) with ordinality as r(item,ord)
      on conflict (id) do update set profile=excluded.profile, settings=excluded.settings`,
    [JSON.stringify(teams), JSON.stringify(state.teamSettings ?? {})]);
  }
  for (const [index, campaign] of state.campaigns.entries()) {
    const old = before?.campaigns[index];
    if (isDeepStrictEqual(old, campaign)) continue;
    const { participants, sales, challenges, ...profile } = campaign;
    if (old && (old.id !== profile.id || !isDeepStrictEqual(old.teamIds, profile.teamIds) ||
        !isDeepStrictEqual(old.participants, participants.slice(0, old.participants.length)) ||
        !isDeepStrictEqual(old.sales, sales.slice(0, old.sales.length)))) {
      throw Error("Existing teams, roster identities and receipts must be retained.");
    }
    await db.query(`insert into boss_private.office_campaigns(id,position,profile)
      values ($1,$2,$3) on conflict (id) do update set profile=excluded.profile`,
    [profile.id, index, JSON.stringify(profile)]);
    if (!old) await db.query(`insert into boss_private.office_campaign_teams(campaign,team)
        select $1,unnest($2::text[])`, [profile.id, profile.teamIds]);
    const rosterSize = old?.participants.length ?? 0;
    if (participants.length > rosterSize) {
      await db.query(`insert into boss_private.office_participants(id,campaign,team,position,profile)
        select item->>'id',$1,item->>'teamId',ord+$3::int,item
        from jsonb_array_elements($2::jsonb) with ordinality as r(item,ord)`,
      [profile.id, JSON.stringify(participants.slice(rosterSize)), rosterSize]);
    }
    const saleCount = old?.sales.length ?? 0;
    if (sales.length > saleCount) {
      await db.query(`insert into boss_private.office_receipts(id,campaign,team,participant,position,receipt)
        select item->>'id',$1,item->>'teamId',item->>'participantId',ord+$3::int,item
        from jsonb_array_elements($2::jsonb) with ordinality as r(item,ord)`,
      [profile.id, JSON.stringify(sales.slice(saleCount)), saleCount]);
    }
    if (challenges.length && !isDeepStrictEqual(old?.challenges, challenges)) {
      await db.query(`insert into boss_private.office_challenges(id,campaign,position,profile)
        select item->>'id',$1,ord,item from jsonb_array_elements($2::jsonb) with ordinality as r(item,ord)
        on conflict(id) do update set profile=excluded.profile`, [profile.id, JSON.stringify(challenges)]);
    }
  }
}

export async function initializeFundraising(engine: Accounts, sql: string) {
  await engine.transaction(async db => {
    const ready = await db.query("select to_regclass('boss_private.office_version') is not null as ready");
    if (ready.rows[0].ready) return;
    await db.exec(sql);
    const state = initialState();
    await db.query("insert into boss_private.office_version(revision,books) values(0,$1)", [JSON.stringify(state.books)]);
    await writeRows(db, state);
  });
}

// Staff and Books share a revision. A stale browser cannot replace a receipt,
// change its team, or approve a calculation made from a previous revision.
export function saveFundraising(engine: Accounts, before: State, next: State) {
  return engine.transaction(async db => {
    if (next.revision !== before.revision + 1 || next.campaigns.length < before.campaigns.length) return false;
    const updated = await db.query(`update boss_private.office_version set revision=revision+1,books=$1
      where singleton and revision=$2 returning revision`, [JSON.stringify(next.books), before.revision]);
    if (!updated.rows.length) return false;
    await writeRows(db, next, before);
    return true;
  });
}
