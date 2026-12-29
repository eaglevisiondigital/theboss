import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { openPortal } from "../scripts/back-office/accounts";
import { initializeFundraising, readFundraising, saveFundraising } from "../scripts/back-office/fundraising-store";
import { schema } from "../scripts/back-office/schema";
import { currentPayout, updateAgreement } from "../src/lib/back-office/agreements";
import { updateCampaign } from "../src/lib/back-office/campaign";
import { directory } from "../src/lib/back-office/fixtures";
import { recordTestSale } from "../src/lib/back-office/fundraising-receipts";
import { teamSettings, updateGroups, withGroups } from "../src/lib/back-office/groups";
import type { Context, State } from "../src/lib/back-office/model";
import { portalAccess } from "../src/lib/portal/access";
import { portalPreviewTime } from "../src/lib/portal/fixtures";

const sql = schema();
let engine: Awaited<ReturnType<typeof openPortal>>;
before(async () => {
  engine = await openPortal(sql);
  await initializeFundraising(engine, sql.fundraising);
});
after(async () => { await engine?.close(); });

function context(state: State, page: Context["page"], id = "fall"): Context {
  const actor = portalAccess(withGroups(directory, state), "coordinator", new Date(portalPreviewTime))!;
  return {
    state, actor, page, teams: actor.teams, teamId: "owls", campaign: state.campaigns.find(c => c.id === id)!,
    role: "coordinator", csrf: "test", origin: "https://portal.invalid",
  };
}

function form(action: string, fields: Record<string, string> = {}) {
  const data = new FormData();
  data.set("action", action);
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

async function save(change: (state: State) => unknown) {
  const before = await readFundraising(engine);
  const next = structuredClone(before);
  await change(next);
  next.revision++;
  assert.equal(await saveFundraising(engine, before, next), true);
  const stored = await readFundraising(engine);
  assert.deepEqual(stored, next);
  return stored;
}

test("[2] independent team, campaign and participant URLs survive a PostgreSQL restart without copying history", async () => {
  const settings = { story: "New uniforms", goal: "2500", deals: "Library tote\nFree team patch" };
  await save(state => updateGroups(context(state, "groups"), form("team-edit", { teamId: "owls", ...settings })));
  await save(state => updateGroups(context(state, "groups"), form("fundraiser-edit", { campaignId: "fall", ...settings })));
  await save(state => updateCampaign(context(state, "challenges"), form("create", { title: "Top seller", prize: "Tote" })));
  await save(state => {
    const ctx = context(state, "overview");
    recordTestSale(ctx, form("record-test-sale", {
      receipt: "TEST-PERSIST-1", participantId: ctx.campaign.participants[0].id, productId: "direct",
      day: "2026-12-21", quantity: "1", amount: "40", refund: "0",
    }));
  });
  for (const stage of ["calculate", "approve", "record"]) {
    await save(state => updateAgreement(context(state, "payouts"),
      form("agreement." + stage, stage === "record" ? { receipt: "TEST-PAID" } : {})));
  }
  const teamState = await save(state => updateGroups(context(state, "groups"),
    form("team-duplicate", { teamId: "owls", name: "Travel team" })));
  const team = teamState.groups!.at(-1)!;
  assert.deepEqual(team.settings, teamSettings(teamState, directory.teams.find(t => t.id === "owls")!));
  const campaignState = await save(state => updateGroups(context(state, "groups"),
    form("fundraiser-duplicate", { campaignId: "fall", teamId: team.id, name: "Travel drive" })));
  const copy = campaignState.campaigns.at(-1)!;
  const original = campaignState.campaigns.find(c => c.id === "fall")!;
  assert.equal(currentPayout(original)?.paid?.reference, "TEST-PAID");
  assert.ok(original.sales.some(s => s.id === "TEST-PERSIST-1"));
  assert.deepEqual(copy.settings, original.settings);
  assert.deepEqual([copy.participants, copy.sales, copy.challenges, copy.payout, copy.agreement?.reference], [[], [], [], null, ""]);
  const expected = await save(state => updateCampaign(context(state, "roster", copy.id),
    form("add", { team: team.name, name: "Sam T." })));
  const participant = expected.campaigns.at(-1)!.participants[0];

  const archive = await engine.dumpDataDir("gzip");
  await engine.close();
  engine = await openPortal(sql, { archive });
  await initializeFundraising(engine, sql.fundraising);
  const restored = await readFundraising(engine);
  assert.deepEqual(restored, expected);
  assert.equal(currentPayout(restored.campaigns.find(c => c.id === "fall")!)?.paid?.reference, "TEST-PAID");
  const { rows } = await engine.query<{ path: string }>("select path from boss_private.office_pages");
  const paths = new Set(rows.map(row => row.path));
  assert.equal(paths.size, rows.length);
  for (const path of ["/team/owls", "/team/" + team.id, "/share/fall", "/share/" + copy.id,
    "/share/fall/" + original.participants[0].id, "/share/" + copy.id + "/" + participant.id]) {
    assert.ok(paths.has(path), path);
  }
  assert.ok(!paths.has("/share/" + copy.id + "/" + original.participants[0].id));
});

test("[1] conflicting creations at the same revision admit one complete fundraiser and roster", async () => {
  const before = await readFundraising(engine);
  const proposed = ["Robotics", "Debate"].map(name => {
    const next = structuredClone(before);
    updateGroups(context(next, "groups"), form("fundraiser-create", {
      name, teamId: "owls", start: "2026-12-01", end: "2027-01-01", story: "New equipment", goal: "1200",
    }));
    next.revision++;
    return next;
  });
  const accepted = await Promise.all(proposed.map(next => saveFundraising(engine, before, next)));
  assert.equal(accepted.filter(Boolean).length, 1);
  const saved = await readFundraising(engine);
  assert.deepEqual(saved, proposed[accepted.indexOf(true)]);
  assert.equal(saved.campaigns.at(-1)!.participants.length, 2);
  assert.equal(await saveFundraising(engine, before, proposed[accepted.indexOf(false)]), false);
});

test("[1] a receipt with a mismatched team and participant rolls back all edits and the shared revision", async () => {
  const before = await readFundraising(engine);
  const next = structuredClone(before);
  next.revision++;
  updateGroups(context(next, "groups"), form("team-create", { name: "Invalid batch", story: "Equipment", goal: "50" }));
  const fall = next.campaigns.find(c => c.id === "fall")!;
  const first = fall.sales[0];
  fall.sales.push({ ...first, id: "TEST-MISMATCH", teamId: first.teamId === "owls" ? "hawks" : "owls" });
  await assert.rejects(saveFundraising(engine, before, next), { code: "23503" });
  assert.deepEqual(await readFundraising(engine), before);
  fall.sales.pop();
  first.grossCents++;
  await assert.rejects(saveFundraising(engine, before, next), /retained/);
  assert.deepEqual(await readFundraising(engine), before);
});

test("[1] the office tables enforce RLS and browser roles cannot read or write the records or page index", async () => {
  const { rows } = await engine.query<{ name: string; secured: boolean; exposed: boolean }>(`
    select c.relname as name, c.relrowsecurity as secured,
      exists (select 1 from pg_roles r where rolname in ('anon','authenticated','service_role')
        and has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE')) as exposed
    from pg_class c where c.relnamespace='boss_private'::regnamespace
      and c.relname like 'office_%' and c.relkind in ('r','v')`);
  assert.equal(rows.length, 8);
  for (const row of rows) {
    if (row.name !== "office_pages") assert.equal(row.secured, true, row.name);
    assert.equal(row.exposed, false, row.name);
  }
  for (const role of ["anon", "authenticated", "service_role"]) {
    await assert.rejects(engine.transaction(async db => {
      await db.exec("set local role " + role);
      await db.query("select path from boss_private.office_pages");
    }), { code: "42501" });
  }
});
