import { minor, validReference } from "../commerce/estimates";
import { isUuid } from "./contracts";
import { estimateFamily, type FamilyLink, type FamilyTerms } from "./estimates";

type Scope = Pick<FamilyTerms, "organizationId" | "campaignId" | "agreementId" | "currency">;
type Checkout = Parameters<typeof estimateFamily>[0];
type Observation =
  | { state: "pending"; checkoutId: string; snapshotId: string }
  | ({ state: "confirmed"; link: FamilyLink } & Parameters<typeof estimateFamily>[2]);

// Item 12 supplies no executable defaults for these three decisions. Each
// rehearsal uses one frozen campaign agreement and optional fixture rules.
export type FamilyScenario = Scope & {
  mode: "synthetic";
  postingTrigger: string | null;
  reversalActorId: string | null;
  fanView: "campaign_net" | "hidden" | null;
};
type Instruction = Scope & {
  id: string; checkoutId: string; snapshotId: string; householdId: string;
  actorId: string; verified: boolean;
} & ({ kind: "credit"; trigger: string } | { kind: "reversal"; creditId: string });
type Account = Scope & { householdId: string; verified: boolean; eligible: boolean };
type Entry = Readonly<Scope & {
  id: string; checkoutId: string; snapshotId: string; householdId: string;
  actorId: string; kind: Instruction["kind"]; creditId: string;
  amountMinor: number; executed: false;
}>;

// Use one spelling for every key, including actor IDs and idempotency keys.
const canonical = (id: unknown) => isUuid(id) && id === id.toLowerCase();

// Isolated, in-memory proof only. Inputs are private synthetic evidence. There
// is no client route, Wallet adapter, payout, or link to a payment provider.
export function rehearseFamilyLedger(agreement: FamilyTerms, scenario: FamilyScenario | null = null) {
  const terms = { ...agreement, allocation: { ...agreement.allocation } };
  const { organizationId, campaignId, agreementId, currency } = terms;
  const scope = { organizationId, campaignId, agreementId, currency };
  const scoped = [organizationId, campaignId, agreementId].every(canonical) && validReference(terms.ownerApprovalRef)
    && typeof currency === "string" && /^[A-Z]{3}$/.test(currency);
  const matches = (input: Scope) => scoped && input.organizationId === organizationId &&
    input.campaignId === campaignId && input.agreementId === agreementId && input.currency === currency;
  const rules = scenario?.mode === "synthetic" && matches(scenario) ? { ...scenario } : null;

  function summarize(checkout: Checkout, event: Observation) {
    if (!scoped || ![checkout.checkout_id, checkout.participant_id, event.snapshotId].every(canonical)
        || checkout.organization_id !== organizationId || checkout.campaign_id !== campaignId || checkout.currency !== currency
        || checkout.channel !== "money_board" || checkout.checkout_id !== event.checkoutId
        || !minor(checkout.principal_minor) || checkout.principal_minor === 0
        || (checkout.allocation_policy_id !== null && !canonical(checkout.allocation_policy_id))) return null;
    const allocation = event.state === "confirmed" ? estimateFamily(checkout, event.link, event, terms) : null;
    if (event.state !== "pending" && (!allocation || !canonical(allocation.linkId) || !canonical(allocation.householdId))) return null;
    const proceeds = Object.freeze({
      ...scope, checkoutId: event.checkoutId, snapshotId: event.snapshotId, state: event.state,
      participantId: checkout.participant_id, designationPolicyId: checkout.allocation_policy_id,
      principalMinor: checkout.principal_minor, pendingMinor: allocation ? 0 : checkout.principal_minor,
      eligibleMinor: allocation?.eligibleProceedsMinor ?? 0, refundsMinor: allocation?.confirmedRefundsMinor ?? 0,
    });
    return Object.freeze({ proceeds, allocation });
  }

  type Snapshot = NonNullable<ReturnType<typeof summarize>>;
  const snapshots = new Map<string, Snapshot>();
  const latest = new Map<string, Snapshot>();
  const linkSources = new Map<string, string>();
  const journal = new Map<string, Entry>();
  const balances = new Map<string, { creditId: string; amountMinor: number }>();

  function record(checkout: Checkout, event: Observation) {
    const next = summarize(checkout, event);
    if (!next) return null;
    const { proceeds, allocation } = next;
    const replay = snapshots.get(proceeds.snapshotId);
    if (replay) return JSON.stringify(replay) === JSON.stringify(next) ? replay : null;
    // A verified link identifies one transaction. Reusing that evidence on a
    // different checkout cannot justify a second entitlement.
    const linkedCheckout = allocation && linkSources.get(allocation.linkId);
    if (linkedCheckout && linkedCheckout !== proceeds.checkoutId) return null;
    const prior = latest.get(proceeds.checkoutId);
    // A new snapshot can confirm pending proceeds or increase cumulative
    // refunds. It cannot move the source, reprice the original, or rewind it.
    if (prior) {
      if (!allocation || prior.proceeds.participantId !== proceeds.participantId ||
          prior.proceeds.designationPolicyId !== proceeds.designationPolicyId ||
          prior.proceeds.principalMinor !== proceeds.principalMinor) return null;
      if (prior.allocation && (prior.allocation.linkId !== allocation.linkId ||
          prior.allocation.householdId !== allocation.householdId || prior.proceeds.eligibleMinor !== proceeds.eligibleMinor ||
          prior.proceeds.refundsMinor >= proceeds.refundsMinor)) return null;
    }
    if (allocation) linkSources.set(allocation.linkId, proceeds.checkoutId);
    snapshots.set(proceeds.snapshotId, next);
    latest.set(proceeds.checkoutId, next);
    return next;
  }

  function simulate(input: Instruction) {
    if (!rules || input.verified !== true || !matches(input) || !canonical(input.id) || !canonical(input.actorId)) return null;
    const { kind, id, actorId, checkoutId, snapshotId, householdId } = input;
    const allocation = snapshots.get(snapshotId)?.allocation;
    if (!allocation || allocation.sourceId !== checkoutId || allocation.householdId !== householdId) return null;
    const balance = balances.get(checkoutId);
    if (kind === "credit") {
      if (!validReference(input.trigger) || input.trigger !== rules.postingTrigger) return null;
    } else if (kind !== "reversal" || actorId !== rules.reversalActorId || !balance || input.creditId !== balance.creditId) {
      return null;
    }
    const replay = journal.get(id);
    if (replay) return replay.kind === kind && replay.actorId === actorId && replay.snapshotId === snapshotId ? replay : null;
    if (latest.get(checkoutId)?.allocation !== allocation) return null;
    // Derive the delta from the latest cumulative entitlement, never from a
    // caller-supplied amount. Reversals append and preserve the original credit.
    const amountMinor = allocation.retainedAllocationMinor - (balance?.amountMinor ?? 0);
    if (kind === "credit" ? balance || amountMinor <= 0 : amountMinor >= 0) return null;
    const creditId = balance?.creditId ?? id;
    const entry = Object.freeze({ ...scope, id, actorId, kind, checkoutId, snapshotId, householdId, creditId, amountMinor, executed: false as const });
    journal.set(id, entry);
    balances.set(checkoutId, { creditId, amountMinor: allocation.retainedAllocationMinor });
    return entry;
  }

  function account(input: Account) {
    if (!matches(input) || input.verified !== true || input.eligible !== true || !canonical(input.householdId)) return null;
    let simulatedPostedMinor = 0;
    let simulatedAvailableMinor = 0;
    for (const [id, balance] of balances) {
      const row = latest.get(id)?.allocation;
      if (!row || row.householdId !== input.householdId) continue;
      simulatedPostedMinor += balance.amountMinor;
      // A correction awaiting reversal cannot leave excess simulated value available.
      simulatedAvailableMinor += Math.min(balance.amountMinor, row.retainedAllocationMinor);
    }
    if (!minor(simulatedPostedMinor)) return null;
    return { simulatedPostedMinor, simulatedAvailableMinor, availableFamilyValueMinor: 0, walletValueIssuedMinor: 0 };
  }

  function fanPreview(input: Scope) {
    if (!matches(input) || rules?.fanView !== "campaign_net") return null;
    let netEligibleMinor = 0;
    for (const { proceeds } of latest.values()) netEligibleMinor += proceeds.eligibleMinor - proceeds.refundsMinor;
    return minor(netEligibleMinor) ? { currency, netEligibleMinor } : null;
  }

  return { record, simulate, account, fanPreview, history: () => ({
    snapshots: [...snapshots.values()], journal: [...journal.values()],
  }) };
}
