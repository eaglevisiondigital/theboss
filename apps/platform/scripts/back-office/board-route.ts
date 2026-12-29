// Loaded by the local --local-board server only. Form fields can select an
// existing tile or TEST outcome. No client amount or settlement is accepted.
import { createHmac } from "node:crypto";
import { createElement, type ReactNode } from "react";
import { MissionIntake, MissionPage } from "../../src/components/back-office/missions";
import { BoardIndex, BoardManager } from "../../src/components/back-office/board-manager";
import { SupportBoard } from "../../src/components/back-office/support-board";
import { cart, pending, readBoard } from "../../src/lib/back-office/board-checkout";
import { statUuid } from "../../src/lib/stat-intelligence/input";
import type { Accounts } from "./accounts";
import { acceptTerms, createMission, missionList, payoutStep, receipts, recordFixture, review, runs } from "./mission-data";

type RequestState = {
  name: string; actor: string; role?: string; csrf: string; session: string; path: string; form: FormData | null;
};
type Reply = { status: number; view: ReactNode } | { location: string } | { status: number };
const deny = { status: 403 };

export async function boardRoute(engine: Accounts, input: RequestState): Promise<Reply> {
  const { name, actor, role, csrf, session, path, form } = input;
  const admin = role === "platform-admin";
  const coordinator = role === "coordinator";
  const manager = admin || coordinator;
  const common = { name, csrf };
  const action = String(form?.get("action") ?? "").slice("mission-".length);
  const allowed = (...keys: string[]) => form && [...form.entries()].every(([key, value]) =>
    typeof value === "string" && ["csrf", "campaignId", "action", ...keys].includes(key));
  if (path === "/missions" || action === "create") {
    if (!manager || (form && !coordinator)) return deny;
    if (form) {
      try {
        const id = await engine.transaction(db => createMission(db, form, actor));
        return { location: "/missions/" + id };
      } catch (e) {
        const error = e instanceof Error && e.constructor === Error ? e.message :
          "Check your entries and use a new agreement reference.";
        return { status: 422, view: createElement(MissionIntake, { ...common, items: await missionList(engine), error }) };
      }
    }
    const items = await missionList(engine);
    return { status: 200, view: admin ? createElement(BoardIndex, { ...common, items }) :
      createElement(MissionIntake, { ...common, items }) };
  }
  const id = form ? form.get("campaignId") : path.split("/")[2];
  if (!statUuid(id)) return deny;
  const give = "/give/" + id;
  const manage = "/missions/" + id;
  const checkout = form ? ["add", "remove", "reserve", "prepare", "cancel"].includes(action) : path === give;
  if (!checkout && !manager) return deny;

  try {
    return await engine.transaction(async (db): Promise<Reply> => {
      const board = await review(db, id, !!form);
      if (!board) return { status: 404 };
      if (checkout) {
        if (!board.accepted) return deny;
        const cap = createHmac("sha256", session).update(id).digest("hex");
        if (!form) {
          const selection = await cart(db, board.path, cap, "open");
          const data = await readBoard(db, board.path);
          return { status: 200, view: createElement(MissionPage, { ...common, mission: board.intake,
            verified: { gross: data.progress.verified_gross_minor, refunds: data.progress.confirmed_corrections_minor },
            children: createElement(SupportBoard, { csrf, id, data, selection }) }) };
        }
        if (action === "add" || action === "remove") {
          const tile = form.get("tileId");
          if (!allowed("tileId") || !statUuid(tile)) return deny;
          await cart(db, board.path, cap, action, tile);
        } else if (allowed() && (action === "reserve" || action === "prepare" || action === "cancel")) {
          await cart(db, board.path, cap, action);
        } else return deny;
        return { location: give + "#mission-board" };
      }
      if (!form) {
        const events = admin ? (await db.query<{ outcome: string; intentId: string }>(
          `select outcome, intent_id as "intentId" from boss_private.mission_fixture_events
             where campaign_id=$1 order by id desc`, [id])).rows : [];
        const queue = admin ? await pending(db, board.boardId) : [];
        return { status: 200, view: createElement(BoardManager, { ...common, board, admin,
          queue, events, runs: await runs(db, id), unpaid: (await receipts(db, board)).length }) };
      }
      if (action === "accept" && admin && allowed()) {
        await acceptTerms(db, board, actor);
      } else if (action === "fixture" && admin && allowed("intentId", "outcome")) {
        const intent = form.get("intentId");
        const outcome = form.get("outcome");
        if (!statUuid(intent) || (outcome !== "authorized" && outcome !== "declined" && outcome !== "captured")) return deny;
        await recordFixture(db, board, actor, intent, outcome);
      } else if (action === "calculate" && coordinator && allowed()) {
        await payoutStep(db, board, actor, action, "");
      } else if ((action === "approve" || action === "run") && admin && allowed("runId")) {
        const run = form.get("runId");
        if (!statUuid(run)) return deny;
        await payoutStep(db, board, actor, action, run);
      } else return deny;
      return { location: manage };
    });
  } catch {
    // Discard the entire operation if availability or approval changed.
    return { status: 409 };
  }
}
