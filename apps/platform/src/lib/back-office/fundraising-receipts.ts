import { minorAmount } from "../fundraising/contracts";
import { allocate, canCoordinate, cardPriceCents } from "./agreements";
import { campaignStatus, campaignToday, campaignTotals } from "./campaign";
import type { Context, Sale } from "./model";

export function offlineParticipants(ctx: Context) {
  const { actor, campaign } = ctx;
  if (ctx.page !== "overview" || !canCoordinate(ctx) || campaignStatus(campaign) !== "Active" ||
      (campaign.agreement && !campaign.agreement.reference) || campaign.payout?.approved || campaign.payout?.paid) return [];
  const allowed = new Set(actor.teams.filter(t => t.organizationId === campaign.organizationId &&
    t.role === "team-admin" && t.actions.includes("funds") && t.actions.includes("offline")).map(t => t.id));
  return campaign.participants.filter(p => campaign.teamIds.includes(p.teamId) && allowed.has(p.teamId));
}

const fields = new Set(["action", "csrf", "revision", "receipt", "participantId", "productId",
  "day", "quantity", "amount", "refund"]);

// A synthetic offline receipt is a complete TEST fixture. Only the server sets
// its team, settlement and reconciliation. Money Board requires a verified claim.
export function recordTestSale(ctx: Context, form: FormData) {
  const { campaign, state } = ctx;
  const candidates = offlineParticipants(ctx);
  if (!candidates.length || !state.campaigns.includes(campaign) ||
      state.campaigns.filter(c => c.id === campaign.id).length !== 1) {
    throw new Error("Choose an active fundraiser with permission to record TEST sales.");
  }
  for (const [key, value] of form) {
    if (!fields.has(key) || typeof value !== "string" || form.getAll(key).length !== 1) {
      throw new Error("Check the TEST sale fields.");
    }
  }
  if (form.get("action") !== "record-test-sale") throw new Error("Check the sale action.");
  const participant = candidates.find(p => p.id === form.get("participantId"));
  if (!participant) throw new Error("Choose a participant in this fundraiser.");
  const productId = form.get("productId");
  if (productId !== "direct" && productId !== "card") throw new Error("Choose direct support or discount cards.");

  const receipt = String(form.get("receipt") ?? "").trim();
  if (!/^TEST-[a-zA-Z0-9][a-zA-Z0-9-]{0,58}$/.test(receipt) ||
      state.campaigns.some(c => c.organizationId === campaign.organizationId &&
        c.sales.some(s => s.id.toUpperCase() === receipt.toUpperCase()))) {
    throw new Error("Use a unique receipt beginning with TEST- followed by letters, digits or hyphens.");
  }
  const units = String(form.get("quantity") ?? "");
  const quantity = Number(units);
  const grossCents = minorAmount(String(form.get("amount") ?? ""));
  const refund = String(form.get("refund") ?? "");
  const refundCents = !refund || /^0(?:\.0{1,2})?$/.test(refund) ? 0 : minorAmount(refund);
  if (!/^[1-9]\d*$/.test(units) || !Number.isSafeInteger(quantity) || grossCents === null ||
      grossCents < quantity || refundCents === null || refundCents > grossCents) {
    throw new Error("Enter whole units, a positive gross amount and refunds no higher than the sale.");
  }
  if (productId === "card" && (grossCents !== quantity * cardPriceCents || refundCents % cardPriceCents)) {
    throw new Error("Check the discount card price and refund only whole cards.");
  }
  const sale: Sale = {
    id: receipt, teamId: participant.teamId, participantId: participant.id, productId, quantity,
    day: String(form.get("day") ?? ""), grossCents, refundCents, settled: true, reconciled: true,
  };
  if (sale.day > campaignToday) throw new Error("Choose a sale date on or before " + campaignToday + ".");
  // Validate dates, participant scope and all totals before mutating either the
  // receipt list or a pending calculation. An approved result is never replaced.
  const proposed = { ...campaign, sales: [...campaign.sales, sale] };
  if (proposed.agreement) allocate(proposed);
  else if (campaignTotals(proposed).raisedCents > 1_000_000_000_000) throw new Error("Check the campaign total.");
  campaign.sales.push(sale);
  campaign.payout = null;
}
