// Disposable local review. Use existing campaign/board RPCs as the synthetic
// coordinator. Extra data is private, including the proposed campaign fees.
import { randomUUID } from "node:crypto";
import type { Db } from "../../src/lib/trials/database";
import { personId } from "../../src/lib/trials/identity";
import { parseMission, type Mission } from "../../src/lib/back-office/mission";
import { calculate, parseFees, runPayout, type Agreement, type Calculation, type Receipt }
  from "../../src/lib/back-office/board-payout";
import { sponsor } from "./board-database";
import { verifyFixture, type FixtureOutcome } from "../../src/lib/back-office/board-checkout";

export type Review = {
  id: string; boardId: string; path: string; intake: Mission; accepted: boolean; terms: Agreement;
};
export type Run = { id: string; calculation: Calculation; approver: string | null; result: ReturnType<typeof runPayout> | null };

export async function createMission(db: Db, form: FormData, actor: string) {
  if (actor !== personId("coordinator")) throw Error("Coordinator access required.");
  const now = new Date().toISOString();
  const intake = parseMission(form, now.slice(0, 10));
  const fees = parseFees(String(form.get("platformPercent")), String(form.get("processingPercent")));
  const reference = String(form.get("agreement") ?? "").trim();
  if (!/^[a-z0-9][a-z0-9._ /-]{0,79}$/i.test(reference)) throw Error("Check the agreement reference.");
  await db.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({
    sub: personId("auth:coordinator"), session_id: personId("session:coordinator"), role: "authenticated", is_anonymous: false,
  })]);
  await db.exec("set local role authenticated");
  async function mutate(action: string, input: object) {
    const { rows } = await db.query<{ result: { campaign_id: string; board_id: string; version: number } }>(
      "select public.boss_fundraising_mutate($1::jsonb) as result",
      [JSON.stringify({ action, request_id: randomUUID(), input })]);
    return rows[0].result;
  }
  const campaign = await mutate("campaign.create", {
    organization_id: sponsor, name: intake.name, description: intake.why, currency: "USD", goal_minor: intake.goalCents,
    starts_at: now, ends_at: new Date(Date.parse(intake.endsOn) + 86400000).toISOString(),
    scope: "organization", channels: ["money_board"], allow_anonymous: true,
  });
  const campaignId = campaign.campaign_id;
  const board = await mutate("board.create", {
    campaign_id: campaignId, title: intake.name, goal_minor: intake.goalCents, start_minor: intake.startCents,
    increment_minor: intake.incrementCents, tile_count: intake.tileCount, reservation_seconds: intake.holdSeconds,
    visibility: "public",
  });
  const ids = { campaign_id: campaignId, board_id: board.board_id };
  const generated = await mutate("board.generate", { ...ids, expected_version: board.version });
  await mutate("board.publish", { ...ids, expected_version: generated.version });
  await mutate("campaign.publish", { campaign_id: campaignId, expected_version: campaign.version });
  await db.exec("reset role");
  await db.query(`insert into boss_private.mission_review
    (campaign_id, board_id, intake, agreement, platform_bps, processing_bps) values ($1,$2,$3,$4,$5,$6)`,
  [campaignId, board.board_id, JSON.stringify(intake), reference, fees.platformBps, fees.processingBps]);
  return campaignId;
}

export async function missionList(db: Db) {
  return (await db.query<{ id: string; name: string }>(`
    select c.id, c.name from boss_private.mission_review r join public.fundraising_campaigns c on c.id=r.campaign_id
    where c.organization_id=$1 and c.created_by=$2 order by c.created_at desc`, [sponsor, personId("coordinator")])).rows;
}

export async function review(db: Db, id: string, write = false) {
  const { rows } = await db.query<Review>(`
    select c.id, b.id as "boardId", b.public_path as path, r.intake, r.accepted_at is not null as accepted,
      jsonb_build_object('campaignId',c.id,'organizationId',c.organization_id,'reference',r.agreement,
        'platformBps',r.platform_bps,'processingBps',r.processing_bps) as terms
    from boss_private.mission_review r
    join public.fundraising_campaigns c on c.id=r.campaign_id
    join public.money_boards b on b.id=r.board_id and b.campaign_id=c.id
    where c.id=$1 and c.organization_id=$2 and c.created_by=$3` + (write ? " for update of r" : ""),
  [id, sponsor, personId("coordinator")]);
  return rows[0] ?? null;
}

export async function acceptTerms(db: Db, board: Review, actor: string) {
  if (actor !== personId("platform-admin") || board.accepted) throw Error("Check the campaign agreement.");
  const updated = await db.query(`update boss_private.mission_review set accepted_by=$2, accepted_at=clock_timestamp()
    where campaign_id=$1 and accepted_by is null returning campaign_id`, [board.id, actor]);
  if (!updated.rows.length) throw Error("Agreement already accepted.");
}

// One source per verified checkout. Reconcile the payment amount against
// both the reserved group and permanent tile claims. Refunds remain separate.
export async function receipts(db: Db, board: Review) {
  const { rows } = await db.query<Receipt>(`
    select e.id as "evidenceId", i.campaign_id as "campaignId", c.organization_id as "organizationId",
      e.amount_minor::int as "grossCents", claims.refunds::int as "refundCents",
      e.source_system='boss_money_board_test' and e.source_reference='fixture:'||i.id::text
        and e.currency='USD' and exists(select 1 from boss_private.mission_fixture_events f
          where f.intent_id=i.id and f.campaign_id=c.id and f.outcome='captured') as verified,
      e.settled_at <= clock_timestamp() as settled,
      e.amount_minor=i.amount_minor and i.amount_minor=g.amount_minor and g.amount_minor=claims.amount
        and claims.in_scope and claims.tiles=(select count(*) from public.money_board_group_items where group_id=g.id)
        as reconciled
    from public.fundraising_success_evidence e
    join public.fundraising_intents i on i.id=e.intent_id
    join public.fundraising_campaigns c on c.id=i.campaign_id
    join public.money_board_checkout_preparations p on p.intent_id=e.intent_id
    join public.money_board_groups g on g.id=p.group_id
    join public.money_board_carts x on x.id=g.cart_id and x.campaign_id=c.id
    cross join lateral (
      select count(*) as tiles, sum(k.amount_minor) as amount,
        bool_and(k.group_id=g.id and t.board_id=x.board_id and k.amount_minor=t.amount_minor) as in_scope,
        coalesce(sum((select sum(amount_minor) from public.money_board_tile_corrections where tile_id=k.tile_id)),0) as refunds
      from public.money_board_tile_claims k join public.money_board_tiles t on t.id=k.tile_id
      where k.evidence_id=e.id
    ) claims
    where c.id=$1 and x.board_id=$2 and c.organization_id=$3
      and not exists(select 1 from boss_private.mission_run_sources where evidence_id=e.id)
    order by e.id`, [board.id, board.boardId, sponsor]);
  return rows;
}

export async function runs(db: Db, id: string) {
  return (await db.query<Run>(`select id, calculation, approved_by as approver, result from boss_private.mission_runs
    where campaign_id=$1 order by calculated_at desc`, [id])).rows;
}

// Caller takes the same campaign lock used by fixture ingestion. Only a
// platform reviewer can approve, and only that approved calculation can run.
export async function payoutStep(db: Db, board: Review, actor: string, step: string, runId: string) {
  if (!board.accepted) throw Error("Accept the TEST agreement first.");
  const open = (await runs(db, board.id)).find(row => !row.result);
  const sources = await receipts(db, board);
  if (step === "calculate") {
    if (actor !== personId("coordinator")) throw Error("Coordinator access required.");
    const calculation = calculate(board.terms, sources);
    // A recalculation invalidates the previous approval and its review link.
    if (open) await db.query("delete from boss_private.mission_runs where id=$1 and ran_at is null", [open.id]);
    await db.query(`insert into boss_private.mission_runs (campaign_id,calculated_by,calculation) values($1,$2,$3)`,
      [board.id, actor, JSON.stringify(calculation)]);
    return;
  }
  if (actor !== personId("platform-admin") || !open || open.id !== runId) throw Error("Refresh the current calculation.");
  if (step === "approve" && !open.approver) {
    runPayout(board.terms, sources, open.calculation, actor);
    await db.query("update boss_private.mission_runs set approved_by=$2, approved_at=clock_timestamp() where id=$1", [runId, actor]);
    return;
  }
  if (step !== "run" || open.approver !== actor) throw Error("Review and approve this calculation first.");
  const result = runPayout(board.terms, sources, open.calculation, open.approver);
  await db.query(`insert into boss_private.mission_run_sources (evidence_id,run_id)
    select unnest($1::uuid[]),$2`, [sources.map(row => row.evidenceId), runId]);
  await db.query("update boss_private.mission_runs set result=$2, ran_at=clock_timestamp() where id=$1", [runId, JSON.stringify(result)]);
}

export async function recordFixture(db: Db, board: Review, actor: string, intentId: string, outcome: FixtureOutcome) {
  if (actor !== personId("platform-admin") || !board.accepted) throw Error("TEST reviewer access required.");
  const verified = await verifyFixture(db, board.boardId, intentId, outcome);
  await db.query(`insert into boss_private.mission_fixture_events (campaign_id,intent_id,outcome,recorded_by)
    values ($1,$2,$3,$4)`, [board.id, intentId, verified, actor]);
}
