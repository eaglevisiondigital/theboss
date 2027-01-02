import { canManageTeam } from "../portal/access";
import { familyFunds, merchantDesign, payFromBucks, postedAllocations, teamFunds, type BucksLedger } from "../portal/bucks";
import type { Context } from "./model";

export const offlineMethods = ["Check", "Cash", "Cash App", "Venmo", "Other"] as const;

type Registration = {
  id: string;
  title: string;
  organizationId: string;
  householdId: string;
  kidId: string;
  teamId: string;
  fundraiserId: string;
  amountCents: number;
  offline?: {
    method: typeof offlineMethods[number];
    note: string;
    recordedBy: string;
    recordedAt: string;
  };
};

// A registration is paid by either its offline record or its matching journal
// entry. There is no separate paid flag or mutable balance to keep in sync.
export type Books = { ledger: BucksLedger; registrations: Registration[] };

export function initialBooks(): Books {
  const family = { organizationId: "district", householdId: "family" };
  const owls = { ...family, kidId: "mia", teamId: "owls", fundraiserId: "fall" };
  const hawks = { ...family, kidId: "mia", teamId: "hawks", fundraiserId: "winter" };
  const bears = { ...family, kidId: "leo", teamId: "bears", fundraiserId: "spring" };
  const avery = { ...owls, kidId: "avery", householdId: "king" };
  // These are independent synthetic family postings. Neither campaign sales
  // nor a calculated payout can issue spendable credits.
  return {
    ledger: {
      mode: "synthetic",
      targets: [],
      allocations: [
        { ...owls, id: "fall-mia", status: "posted", amountCents: 12000 },
        { ...avery, id: "fall-avery", status: "posted", amountCents: 3500 },
        { ...hawks, id: "fall-soccer", fundraiserId: "fall", status: "posted", amountCents: 2500 },
        { ...owls, id: "winter-basketball", fundraiserId: "winter", status: "posted", amountCents: 1500 },
        { ...hawks, id: "winter-soccer", status: "posted", amountCents: 8500 },
        { ...bears, id: "spring-baseball", status: "posted", amountCents: 8000 },
        { ...bears, id: "spring-pending", status: "pending", amountCents: 1500 },
      ],
      transfers: [{
        ...owls, feeId: "clinic", personId: "parent", teamCreditCents: 2500,
        debits: [{ allocationId: "fall-mia", amountCents: 2500 }],
      }],
    },
    registrations: [
      { ...owls, id: "basketball", title: "Basketball season", amountCents: 4500 },
      { ...avery, id: "camp", title: "Shooting camp", amountCents: 3000 },
      { ...owls, id: "clinic", title: "Skills clinic", amountCents: 2500 },
      { ...hawks, id: "soccer", title: "Soccer season", amountCents: 6000 },
      { ...bears, id: "baseball", title: "Baseball season", amountCents: 8100 },
    ],
  };
}

function isFamily(ctx: Context) {
  return ctx.page === "family" && ctx.role === "parent" && !ctx.actor.minor &&
    ctx.actor.sections.includes("My Funds");
}

function isStaff(ctx: Context) {
  return ctx.page === "books" && ["coach", "coordinator", "team-admin"].includes(ctx.role) &&
    canManageTeam(ctx.actor, ctx.teamId, "funds");
}

function canMark(ctx: Context) {
  return isStaff(ctx) && ctx.role !== "coach" && canManageTeam(ctx.actor, ctx.teamId, "offline");
}

function validNote(note: string) {
  return note.trim().length > 0 && note.length <= 400 && !/[\p{Cc}\p{Cf}\u2014]/u.test(note);
}

// Reconcile both sides of every transfer against the original registration
// before allowing reads or writes, including on a stale or restored snapshot.
function journal({ ledger, registrations }: Books) {
  const rows = postedAllocations(ledger);
  const fees = new Map(registrations.map(f => [f.id, f]));
  if (!rows || fees.size !== registrations.length) return null;
  for (const fee of registrations) {
    if (![fee.id, fee.householdId, fee.organizationId, fee.kidId, fee.teamId, fee.fundraiserId].every(id => id?.trim()) ||
        !Number.isSafeInteger(fee.amountCents) || fee.amountCents <= 0) return null;
    const mark = fee.offline;
    if (mark && (!offlineMethods.includes(mark.method) || !validNote(mark.note) ||
        !mark.recordedBy.trim() || !Number.isFinite(Date.parse(mark.recordedAt)))) return null;
  }
  for (const entry of ledger.transfers) {
    const fee = fees.get(entry.feeId);
    if (!fee || fee.offline || fee.amountCents !== entry.teamCreditCents ||
        fee.organizationId !== entry.organizationId || fee.householdId !== entry.householdId ||
        fee.kidId !== entry.kidId || fee.teamId !== entry.teamId || fee.fundraiserId !== entry.fundraiserId) return null;
  }
  return rows;
}

function describe(ctx: Context, row: { kidId: string; teamId: string; fundraiserId: string }) {
  const team = ctx.actor.teams.find(t => t.id === row.teamId);
  const drive = ctx.state.campaigns.find(c => c.id === row.fundraiserId &&
    c.organizationId === team?.organizationId && c.teamIds.includes(row.teamId));
  const kid = isFamily(ctx) ? ctx.actor.kids.find(k => k.id === row.kidId && k.teamIds.includes(row.teamId)) :
    drive?.participants.find(p => p.kidId === row.kidId && p.teamId === row.teamId);
  if (!team || !drive || !kid) return null;
  return { kid: kid.name, team: team.name, fundraiser: drive.name };
}

function visibleFee(ctx: Context, fee: Registration) {
  if (!ctx.actor.teams.some(t => t.id === fee.teamId && t.organizationId === fee.organizationId)) return null;
  const owns = isFamily(ctx) && ctx.actor.kids.some(k => k.id === fee.kidId &&
    k.teamIds.includes(fee.teamId) && k.householdId === fee.householdId);
  if (!owns && !(isStaff(ctx) && ctx.teamId === fee.teamId)) return null;
  return describe(ctx, fee);
}

function paid(books: Books, fee: Registration) {
  return fee.offline?.method ?? (books.ledger.transfers.some(e => e.feeId === fee.id) ? "Boss Bucks" : null);
}

function feeRows(ctx: Context) {
  const books = ctx.state.books;
  return books.registrations.flatMap(fee => {
    const labels = visibleFee(ctx, fee);
    if (!labels) return [];
    const method = paid(books, fee);
    return [{
      ...labels, id: fee.id, title: fee.title, method,
      owedCents: method ? 0 : fee.amountCents,
      paidCents: method ? fee.amountCents : 0,
      note: canMark(ctx) ? fee.offline?.note : undefined,
      canMark: !method && canMark(ctx),
      canPay: !method && isFamily(ctx) && !!payFromBucks(ctx.actor, books.ledger, { ...fee, status: "unpaid" }),
    }];
  });
}

function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" && form.getAll(key).length === 1 ? value.trim() : "";
}

export function updateBooks(ctx: Context, form: FormData): void {
  const books = ctx.state.books;
  const action = field(form, "action");
  const id = field(form, "feeId");
  const fee = books.registrations.find(f => f.id === id);
  if (!fee || !visibleFee(ctx, fee) || !journal(books) || paid(books, fee)) {
    throw new Error("This registration fee is unavailable.");
  }
  if (action === "bucks" && isFamily(ctx)) {
    const ledger = payFromBucks(ctx.actor, books.ledger, { ...fee, status: "unpaid" });
    if (!ledger) throw new Error("There are not enough eligible Boss Bucks for this fee.");
    books.ledger = ledger;
    return;
  }
  if (action === "offline" && canMark(ctx)) {
    const note = field(form, "note");
    const selected = field(form, "method");
    const method = offlineMethods.find(m => m === selected);
    if (!method || !validNote(note)) {
      throw new Error("Choose a payment method and enter a short note.");
    }
    fee.offline = { method, note, recordedBy: ctx.actor.personId, recordedAt: new Date().toISOString() };
    return;
  }
  throw new Error("You cannot record this payment.");
}

export function familyBooks(ctx: Context) {
  if (!isFamily(ctx) || !journal(ctx.state.books)) return null;
  const account = familyFunds(ctx.actor, ctx.state.books.ledger);
  if (!account) return null;
  const entries = account.funds.map(fund => ({ ...fund, ...describe(ctx, fund) }));
  if (entries.some(row => !row.kid || !row.team || !row.fundraiser)) return null;
  return { account, entries, fees: feeRows(ctx) };
}

export function teamBooks(ctx: Context) {
  if (!isStaff(ctx)) return null;
  const { books, campaigns } = ctx.state;
  const account = teamFunds(ctx.actor, books.ledger, ctx.teamId);
  const team = ctx.actor.teams.find(t => t.id === ctx.teamId);
  const rows = journal(books);
  if (!account || !team || !rows) return null;
  const matches = (row: { teamId: string; organizationId: string }) =>
    row.teamId === team.id && row.organizationId === team.organizationId;
  const entries = rows.filter(matches).map(row => ({
    id: row.id, fundraiserId: row.fundraiserId, ...describe(ctx, row),
    raisedCents: row.raisedCents, spentCents: row.spentCents, balanceCents: row.balanceCents,
  }));
  if (entries.some(row => !row.kid || !row.fundraiser)) return null;
  const drives = campaigns.filter(c => c.organizationId === team.organizationId && c.teamIds.includes(team.id))
    .map(c => {
      const funds = entries.filter(f => f.fundraiserId === c.id);
      const availableCents = books.ledger.transfers.filter(t => matches(t) && t.fundraiserId === c.id)
        .reduce((sum, t) => sum + t.teamCreditCents, 0);
      return {
        id: c.id, name: c.name, funds, availableCents,
        raisedCents: funds.reduce((sum, f) => sum + f.raisedCents, 0),
        spentCents: funds.reduce((sum, f) => sum + f.spentCents, 0),
        balanceCents: funds.reduce((sum, f) => sum + f.balanceCents, 0),
        transferState: !availableCents ? "No fees to transfer" :
          c.status === "ended" ? "Pending transfer · processing off" : "Awaiting fundraiser end",
      };
    });
  return { team: team.name, account, drives, fees: feeRows(ctx) };
}

// Synthetic review references only. No provider or bank access.
type Settlement = {
  id: string; organizationId: string; merchantRef: string; bankRef: string; transactionRef: string;
  amountCents: number; date: string; status: "pending" | "settled" | "failed";
};
type Chargeback = {
  id: string; organizationId: string; merchantRef: string; transactionRef: string;
  amountCents: number; respondBy: string; status: "open" | "won" | "lost";
};

export type SettlementReport = { settlements: Settlement[]; chargebacks: Chargeback[] };

export function settlementBooks(ctx: Context) {
  if (ctx.actor.minor || ctx.page !== "settlement" || ctx.role !== "org-admin") return null;
  return ctx.actor.staff.filter(s => s.role === "org-admin").map(org => {
    const matches = (row: Settlement | Chargeback) => row.organizationId === org.scopeId &&
      row.merchantRef === "TEST-merchant-" + org.scopeId;
    const settlements = ctx.testReport?.settlements.filter(row => matches(row) &&
      row.bankRef === "TEST-bank-" + org.scopeId) ?? [];
    const chargebacks = ctx.testReport?.chargebacks.filter(row => matches(row) &&
      settlements.some(s => s.transactionRef === row.transactionRef)) ?? [];
    return {
      name: org.name, design: merchantDesign(org.scopeId),
      merchantRef: settlements[0]?.merchantRef ?? null,
      bankRef: settlements[0]?.bankRef ?? null,
      settlements, chargebacks,
    };
  });
}
