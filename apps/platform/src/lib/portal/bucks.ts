import type { PortalAccess } from "./access";

// Synthetic preview only. Nothing here calls a payment, Wallet or merchant service.
export function merchantDesign(organizationId: string) {
  if (!organizationId.trim()) return null;
  return {
    partner: "Eagle Vision",
    gateway: "NMI",
    merchantOrganizationId: organizationId,
    settlementOrganizationId: organizationId,
    connected: false,
    paymentsEnabled: false,
  } as const;
}

export type DiscountGrant = Readonly<{
  personId: string;
  tag: "Bucks";
  source: "purchase" | "support";
  start: string;
  expiry: string;
}>;

function positiveCents(amount: number) {
  return Number.isSafeInteger(amount) && amount > 0;
}

function utcTime(iso: string) {
  if (typeof iso !== "string") return NaN;
  const ms = Date.parse(iso);
  // Reject invalid calendar dates that Date.parse would silently roll forward.
  return Number.isFinite(ms) && new Date(ms).toISOString() === iso.replace(/:([0-9]{2})Z$/, ":$1.000Z")
    ? ms : NaN;
}

function anniversary(start: string) {
  const date = new Date(utcTime(start));
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  if (!Number.isFinite(date.getTime())) return null;
  if (date.getUTCMonth() !== month) date.setUTCDate(0); // Feb 29 to Feb 28.
  return date.toISOString();
}

/** Only for a completed synthetic membership purchase or confirmed support for kids. */
export function discountGrant(
  personId: string, source: DiscountGrant["source"], amountCents: number, start: string,
): DiscountGrant | null {
  if (!personId.trim() || !positiveCents(amountCents)) return null;
  if (source !== "purchase" && !(source === "support" && amountCents >= 2500)) return null;
  const expiry = anniversary(start);
  return expiry ? { personId, tag: "Bucks", source, start, expiry } : null;
}

export function activeDiscount(
  personId: string, grants: readonly DiscountGrant[], now: string,
): DiscountGrant | null {
  const time = utcTime(now);
  if (!personId.trim() || !Number.isFinite(time)) return null;
  let latest: DiscountGrant | null = null;
  for (const grant of grants) {
    if (grant.tag !== "Bucks" || grant.personId !== personId || (grant.source !== "purchase" && grant.source !== "support")) continue;
    const expiry = utcTime(grant.expiry);
    const expected = anniversary(grant.start);
    if (expected && expiry === utcTime(expected) && utcTime(grant.start) <= time && time < expiry &&
        (!latest || expiry > utcTime(latest.expiry))) latest = grant;
  }
  return latest;
}

type Scope = Readonly<{
  organizationId: string; householdId: string; kidId: string; teamId: string; fundraiserId: string;
}>;
type FamilyAllocation = Scope & Readonly<{
  id: string;
  // Optional exception frozen with this allocation by its fundraiser. It can
  // authorize just one named fee, never another fundraiser, family or organization.
  transferTo?: Readonly<{ feeId: string; kidId: string; teamId: string }>;
  amountCents: number;
  status: "pending" | "posted";
}>;

// One immutable entry contains both the family debits and the matching team credit.
// Each debit retains the original allocation's kid, team and fundraiser via its ID.
type Transfer = Scope & Readonly<{
  feeId: string;
  personId: string;
  debits: readonly Readonly<{ allocationId: string; amountCents: number }>[];
  teamCreditCents: number;
}>;

export type BucksLedger = Readonly<{
  mode: "synthetic";
  allocations: readonly FamilyAllocation[];
  transfers: readonly Transfer[];
  targets: readonly Readonly<{ kidId: string; householdId: string; goalCents: number }>[];
}>;

// Supplied by the registration store, never from submitted amount or status fields.
export type RegistrationFee = Readonly<{
  id: string;
  kidId: string;
  teamId: string;
  fundraiserId: string;
  amountCents: number;
  status: string;
}>;

type Amounts = { raisedCents: number; spentCents: number; balanceCents: number };
type Fund = Amounts & { id: string; kidId: string; teamId: string; fundraiserId: string };
const zero = (): Amounts => ({ raisedCents: 0, spentCents: 0, balanceCents: 0 });

function add(total: Amounts, fund: Fund) {
  total.raisedCents += fund.raisedCents;
  total.spentCents += fund.spentCents;
  total.balanceCents += fund.balanceCents;
  return total;
}

function group(funds: readonly Fund[], key: "kidId" | "teamId" | "fundraiserId") {
  const groups = new Map<string, Amounts>();
  for (const fund of funds) {
    const id = fund[key];
    groups.set(id, add(groups.get(id) ?? zero(), fund));
  }
  return Array.from(groups, ([id, amounts]) => ({ id, ...amounts }));
}

function canDebit(fund: FamilyAllocation, entry: Scope & { feeId: string }) {
  if (fund.householdId !== entry.householdId || fund.organizationId !== entry.organizationId ||
      fund.fundraiserId !== entry.fundraiserId) return false;
  if (fund.kidId === entry.kidId && fund.teamId === entry.teamId) return true;
  return fund.transferTo?.feeId === entry.feeId && fund.transferTo.kidId === entry.kidId &&
    fund.transferTo.teamId === entry.teamId;
}

// Fail closed on ambiguous source IDs, duplicate fees, overdraw or unbalanced history.
export function postedAllocations(ledger: BucksLedger) {
  if (ledger.mode !== "synthetic") return null;
  const funds = new Map<string, FamilyAllocation & Amounts>();
  const ids = new Set<string>();
  let raised = 0;
  for (const row of ledger.allocations) {
    if (![row.id, row.organizationId, row.householdId, row.kidId, row.teamId, row.fundraiserId]
      .every(id => id?.trim()) || ids.has(row.id) || !positiveCents(row.amountCents)) return null;
    ids.add(row.id);
    if (row.status === "pending") continue;
    raised += row.amountCents;
    if (row.status !== "posted" || !Number.isSafeInteger(raised)) return null;
    funds.set(row.id, { ...row, raisedCents: row.amountCents, spentCents: 0, balanceCents: row.amountCents });
  }

  const fees = new Set<string>();
  for (const entry of ledger.transfers) {
    if (!entry.feeId.trim() || fees.has(entry.feeId) || !positiveCents(entry.teamCreditCents) ||
        !entry.personId.trim() || !entry.teamId.trim() || !entry.kidId.trim()) return null;
    fees.add(entry.feeId);
    let debited = 0;
    for (const debit of entry.debits) {
      const fund = funds.get(debit.allocationId);
      if (!fund || !canDebit(fund, entry) ||
          !positiveCents(debit.amountCents) || debit.amountCents > fund.balanceCents) return null;
      fund.spentCents += debit.amountCents;
      fund.balanceCents -= debit.amountCents;
      debited += debit.amountCents;
    }
    if (debited !== entry.teamCreditCents) return null;
  }
  return [...funds.values()];
}

function visibleFunds(actor: PortalAccess | null, ledger: BucksLedger) {
  if (!actor || actor.minor !== false || !actor.sections.includes("My Funds") || !actor.kids.length) return null;
  const posted = postedAllocations(ledger);
  if (!posted) return null;
  return posted.filter(fund =>
    actor.kids.some(kid => kid.id === fund.kidId && kid.householdId === fund.householdId &&
      kid.teamIds.includes(fund.teamId)) &&
    actor.teams.some(team => team.id === fund.teamId && team.organizationId === fund.organizationId));
}

export function familyFunds(actor: PortalAccess | null, ledger: BucksLedger) {
  const rows = visibleFunds(actor, ledger);
  if (!actor || !rows) return null;
  const funds = rows.map(({ id, kidId, teamId, fundraiserId, raisedCents, spentCents, balanceCents }) =>
    ({ id, kidId, teamId, fundraiserId, raisedCents, spentCents, balanceCents }));
  const belongsToFamily = (row: { kidId: string; householdId: string }) =>
    actor.kids.some(kid => kid.id === row.kidId && kid.householdId === row.householdId);
  const payments = ledger.transfers.filter(row => belongsToFamily(row) &&
    actor.teams.some(team => team.id === row.teamId && team.organizationId === row.organizationId) &&
    row.debits.every(debit => funds.some(fund => fund.id === debit.allocationId))
  ).map(({ kidId, teamId, teamCreditCents }) => ({ kidId, teamId, amountCents: teamCreditCents }));
  // Each view partitions the same posted rows. Never sum the three views together.
  return {
    total: funds.reduce(add, zero()),
    byKid: group(funds, "kidId"),
    byTeam: group(funds, "teamId"),
    byFundraiser: group(funds, "fundraiserId"),
    funds,
    payments,
    targets: ledger.targets.filter(belongsToFamily).map(({ kidId, goalCents }) => ({ kidId, goalCents })),
  };
}

export function teamFunds(actor: PortalAccess | null, ledger: BucksLedger, teamId: string) {
  const team = actor?.teams.find(row => row.id === teamId);
  if (!actor || actor.minor !== false || !team?.actions.includes("funds") ||
      (team.role !== "coach" && team.role !== "team-admin") || !postedAllocations(ledger)) return null;
  const credits = ledger.transfers.filter(row =>
    row.teamId === teamId && row.organizationId === team.organizationId);
  return {
    balanceCents: credits.reduce((sum, row) => sum + row.teamCreditCents, 0),
    transferCount: credits.length,
  };
}

/** Return a new preview snapshot for the caller to commit with the fee state, or nothing. */
export function payFromBucks(actor: PortalAccess | null, ledger: BucksLedger, fee: RegistrationFee): BucksLedger | null {
  if (!actor || fee.status !== "unpaid" || !fee.id.trim() || !positiveCents(fee.amountCents) ||
      ledger.transfers.some(entry => entry.feeId === fee.id)) return null;
  const kid = actor.kids.find(row => row.id === fee.kidId && row.teamIds.includes(fee.teamId));
  const team = actor.teams.find(row => row.id === fee.teamId);
  if (!kid || !team) return null;
  const funds = visibleFunds(actor, ledger);
  if (!funds) return null;

  const destination = {
    feeId: fee.id, personId: actor.personId, kidId: kid.id, teamId: team.id,
    householdId: kid.householdId, organizationId: team.organizationId, fundraiserId: fee.fundraiserId,
  };
  // Consume eligible posted funds in order. Both sides of an exception must be
  // visible to this guardian. Discard the entire draft on any shortage.
  let remaining = fee.amountCents;
  const debits: { allocationId: string; amountCents: number }[] = [];
  for (const fund of funds) {
    if (!canDebit(fund, destination) || !fund.balanceCents) continue;
    const amountCents = Math.min(remaining, fund.balanceCents);
    debits.push({ allocationId: fund.id, amountCents });
    remaining -= amountCents;
    if (!remaining) break;
  }
  if (remaining) return null;
  const entry: Transfer = {
    ...destination, debits, teamCreditCents: fee.amountCents,
  };
  return { ...ledger, transfers: [...ledger.transfers, entry] };
}
