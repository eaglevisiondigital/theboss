import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { minorAmount } from "../fundraising/contracts";
import type { Campaign, Context, Sale } from "./model";
import { campaignTeams, campaignTotals, products } from "./campaign";
import example from "./agreements.fixture.json";

export type Split = { kind: "percent" | "dollars"; value: number }; // basis points or cents
export type ProductTerms = { team: Split; rep: Split; manager: Split };
export type Agreement = {
  reference: string;
  card: {
    method: "progressive" | "retroactive";
    priceCents: number;
    tiers: { from: number; teamCents: number }[];
    repCents: number;
    managerCents: number;
  };
  direct: ProductTerms;
  board: ProductTerms;
};

// Synthetic setup data only. Neither the engine nor a blank agreement supplies rates.
export function sampleAgreement(): Agreement {
  return structuredClone(example) as Agreement;
}

export const cardPriceCents = example.card.priceCents;
export const shares = { team: "Team proceeds", rep: "Sales rep", manager: "Regional manager" };

type Line = {
  teamId: string;
  productId: Sale["productId"];
  teamCents: number;
  repCents: number;
  managerCents: number;
  platformCents: number;
  refundsCents: number;
  recognitionIssued: false;
  walletIssuedCents: 0;
};
type Stamp = { personId: string; at: string };
export type Payout = {
  calculation: ReturnType<typeof allocate>;
  calculated: Stamp;
} & (
  | { approved: null; paid: null }
  | { approved: Stamp; paid: null | (Stamp & { reference: string }) }
);

function validRef(value: string) {
  return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9._ /-]{0,79}$/.test(value);
}

function validAmount(value: number) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000_000;
}

function checkAgreement(agreement: Agreement) {
  const { card, direct, board } = agreement;
  if (!validRef(agreement.reference)) throw new Error("Enter the agreement reference.");
  if (!["progressive", "retroactive"].includes(card.method) ||
      ![card.priceCents, card.repCents, card.managerCents].every(validAmount) ||
      card.priceCents !== cardPriceCents || card.tiers.length !== 5 || card.tiers[0].from !== 1 ||
      card.tiers.some(({ from, teamCents }, i) =>
        !Number.isSafeInteger(from) || (i > 0 && from <= card.tiers[i - 1].from) ||
        !validAmount(teamCents) || teamCents + card.repCents + card.managerCents > card.priceCents)) {
    throw new Error("Start the five tiers at one, increase each threshold and stay within the card price.");
  }
  for (const product of [direct, board]) {
    const splits = [product.team, product.rep, product.manager];
    if (splits.some(s => !["percent", "dollars"].includes(s.kind) || !validAmount(s.value)) ||
        splits.reduce((bps, s) => bps + (s.kind === "percent" ? s.value : 0), 0) > 10_000) {
      throw new Error("Use valid dollars and percentages totaling at most 100% per product.");
    }
  }
}

// Mirrors fundraising_card_team_proceeds, with rates supplied by the campaign.
// Volume is the team's net card count in this campaign, never another team's.
function cardProceeds(card: Agreement["card"], count: number) {
  let amount = 0;
  for (const [i, tier] of card.tiers.entries()) {
    if (tier.from > count) break;
    const last = Math.min(count, (card.tiers[i + 1]?.from ?? count + 1) - 1);
    if (card.method === "progressive") amount += (last - tier.from + 1) * tier.teamCents;
    else amount = count * tier.teamCents;
  }
  return amount;
}

function splitAmount(split: Split, net: number, quantity: number) {
  if (!net) return 0;
  return split.kind === "dollars" ? split.value * quantity : Number(BigInt(net) * BigInt(split.value) / 10_000n);
}

// PostgreSQL JSONB can return agreement and receipt keys in a different
// order. Canonicalize objects while preserving all array ordinals.
function orderedFields(_key: string, value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

export function allocate(campaign: Campaign) {
  const { id, organizationId, teamIds, agreement, sales } = campaign;
  if (!agreement) throw new Error("Save the agreement first.");
  checkAgreement(agreement);
  if (!sales.length) throw new Error("No sales to calculate yet.");
  const groups = new Map<string, Line>();
  // Use the same validated sales as earnings and the leaderboard.
  if (!validAmount(campaignTotals(campaign).raisedCents)) throw new Error("Check the sales total.");
  const cards = new Map<string, number>();
  for (const sale of sales) {
    const { productId, teamId, quantity, grossCents, refundCents } = sale;
    if (!sale.id || !grossCents || sale.day < campaign.start || sale.day > campaign.end) {
      throw new Error("Check sale IDs, dates and amounts.");
    }
    if (sale.settled !== true || sale.reconciled !== true) {
      throw new Error("Waiting for settlement and reconciliation of all test sales.");
    }
    const key = teamId + "/" + productId;
    const line: Line = groups.get(key) ?? {
      productId, teamId, teamCents: 0, repCents: 0, managerCents: 0,
      platformCents: 0, refundsCents: 0, recognitionIssued: false, walletIssuedCents: 0,
    };
    line.refundsCents += refundCents;
    const net = grossCents - refundCents;
    if (productId === "card") {
      const { priceCents } = agreement.card;
      if (grossCents !== priceCents * quantity || refundCents % priceCents !== 0) {
        throw new Error("Check the card price and whole-card refunds.");
      }
      cards.set(teamId, (cards.get(teamId) ?? 0) + net / priceCents);
    } else {
      const terms = agreement[productId];
      const team = splitAmount(terms.team, net, quantity);
      const rep = splitAmount(terms.rep, net, quantity);
      const manager = splitAmount(terms.manager, net, quantity);
      if (team + rep + manager > net) throw new Error("A product split exceeds the sale after refunds.");
      line.teamCents += team;
      line.repCents += rep;
      line.managerCents += manager;
      line.platformCents += net - team - rep - manager;
    }
    groups.set(key, line);
  }
  const lines = [...groups.values()];
  for (const line of lines) {
    if (line.productId !== "card") continue;
    const count = cards.get(line.teamId)!;
    const { card } = agreement;
    line.teamCents = cardProceeds(card, count);
    line.repCents = count * card.repCents;
    line.managerCents = count * card.managerCents;
    line.platformCents = count * card.priceCents - line.teamCents - line.repCents - line.managerCents;
  }
  const source = createHash("sha256")
    .update(JSON.stringify({ id, organizationId, teamIds, agreement, sales }, orderedFields)).digest("hex");
  return { campaignId: id, agreementRef: agreement.reference, source, lines };
}

function validStamp(stamp: Stamp) {
  return !!stamp?.personId && Number.isFinite(Date.parse(stamp.at));
}

// Recheck sources and amounts for reads, exports and every transition. A correction
// cannot inherit an approval, even if the dollar amount would be unchanged.
export function currentPayout(campaign: Campaign) {
  const record = campaign.payout;
  if (!record || !campaign.agreement || !validStamp(record.calculated) ||
      (record.approved && !validStamp(record.approved)) ||
      (record.paid && (!record.approved || !validStamp(record.paid) || !validRef(record.paid.reference)))) return null;
  try {
    return isDeepStrictEqual(record.calculation, allocate(campaign)) ? record : null;
  } catch {
    return null;
  }
}

function readAgreement(form: FormData): Agreement {
  function field(key: string) {
    const value = form.get(key);
    if (typeof value !== "string" || form.getAll(key).length !== 1) throw new Error("Complete the agreement.");
    return value.trim();
  }
  function decimal(key: string) {
    const value = field(key);
    if (/^0+(?:\.00?)?$/.test(value)) return 0;
    const amount = minorAmount(value);
    if (amount === null) throw new Error("Use positive amounts or zero, with at most two decimal places.");
    return amount;
  }
  function split(prefix: string): Split {
    const kind = field(prefix + ".kind");
    if (kind !== "percent" && kind !== "dollars") throw new Error("Choose percent or dollars.");
    return { kind, value: decimal(prefix + ".amount") };
  }
  function product(prefix: string) {
    return { team: split(prefix + ".team"), rep: split(prefix + ".rep"), manager: split(prefix + ".manager") };
  }
  const method = field("method");
  if (method !== "progressive" && method !== "retroactive") throw new Error("Choose a tier method.");
  const tiers = Array.from({ length: 5 }, (_, i) => {
    const from = field("from." + i);
    if (!/^\d+$/.test(from)) throw new Error("Enter card counts as whole numbers.");
    return { from: Number(from), teamCents: decimal("tier." + i) };
  });
  return {
    reference: field("reference"),
    card: { method, tiers, priceCents: cardPriceCents, repCents: decimal("rep"), managerCents: decimal("manager") },
    direct: product("direct"), board: product("board"),
  };
}

export function canCoordinate(ctx: Context) {
  return ctx.role === "coordinator" &&
    campaignTeams(ctx).every(team => ctx.actor.teams.some(grant =>
      grant.id === team.id && grant.organizationId === team.organizationId &&
      grant.role === "team-admin" && grant.actions.includes("funds")));
}

export function canEditAgreement(ctx: Context) {
  return ctx.page === "payouts" && canCoordinate(ctx);
}

export function updateAgreement(ctx: Context, form: FormData) {
  if (!canEditAgreement(ctx) || form.getAll("action").length !== 1) {
    throw new Error("Campaign coordinator access required.");
  }
  const { campaign } = ctx;
  const action = form.get("action");
  if (campaign.payout?.paid) throw new Error("Payout history is locked.");
  if (action === "agreement.save" || action === "agreement.calculate") {
    if (campaign.payout?.approved) throw new Error("This agreement is approved.");
    if (action === "agreement.save") {
      const agreement = readAgreement(form);
      checkAgreement(agreement);
      if (campaign.sales.length && campaign.sales.every(s => s.settled && s.reconciled)) {
        allocate({ ...campaign, agreement });
      }
      campaign.agreement = agreement;
      campaign.payout = null;
      return;
    }
    campaign.payout = {
      calculation: allocate(campaign), calculated: stamp(ctx), approved: null, paid: null,
    };
    return;
  }
  const payout = currentPayout(campaign);
  if (!payout) throw new Error("Calculate the current agreement first.");
  if (action === "agreement.approve" && !payout.approved &&
      payout.calculation.lines.some(line => line.teamCents || line.repCents || line.managerCents)) {
    campaign.payout = { ...payout, approved: stamp(ctx), paid: null };
    return;
  }
  const reference = form.get("receipt");
  if (action === "agreement.record" && payout.approved && form.getAll("receipt").length === 1 &&
      typeof reference === "string" && validRef(reference.trim())) {
    campaign.payout = { ...payout, approved: payout.approved, paid: { ...stamp(ctx), reference: reference.trim() } };
    return;
  }
  throw new Error("Check the payout stage and test receipt reference.");
}

function stamp(ctx: Context): Stamp {
  return { personId: ctx.actor.personId, at: new Date().toISOString() };
}

export function payoutRows(ctx: Context): (string | number)[][] {
  const teams = campaignTeams(ctx);
  const payout = currentPayout(ctx.campaign);
  const rows: (string | number)[][] = [[
    "Campaign", "Agreement", "Team", "Product", "Stage", "Recorded at", "Recorded by", "Receipt",
    "Team proceeds (cents)", "Rep commission (cents)", "Regional commission (cents)",
    "Platform before costs (cents)", "Refunds (cents)", "Recognition issued", "Wallet issued (cents)",
  ]];
  if (!payout) return rows;
  for (const line of payout.calculation.lines) {
    const name = teams.find(t => t.id === line.teamId)!.name;
    for (const stage of ["calculated", "approved", "paid"] as const) {
      const event = payout[stage];
      if (!event) continue;
      rows.push([ctx.campaign.name, payout.calculation.agreementRef, name, products[line.productId],
        stage, event.at, event.personId, stage === "paid" ? payout.paid!.reference : "",
        line.teamCents, line.repCents, line.managerCents, ...(stage === "calculated" ?
          [line.platformCents, line.refundsCents, "No", line.walletIssuedCents] : ["", "", "", ""])]);
    }
  }
  return rows;
}
