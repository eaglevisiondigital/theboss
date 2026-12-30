import { isDeepStrictEqual } from "node:util";

export type FeeTerms = { platformBps: number; processingBps: number };
export type Agreement = FeeTerms & { campaignId: string; organizationId: string; reference: string };
export type Receipt = {
  evidenceId: string;
  campaignId: string;
  organizationId: string;
  grossCents: number;
  refundCents: number;
  verified: boolean;
  settled: boolean;
  reconciled: boolean;
};

const basis = 10_000n;

function checkFees({ platformBps, processingBps }: FeeTerms) {
  if (![platformBps, processingBps].every(bps => Number.isSafeInteger(bps) && bps >= 0) ||
      platformBps + processingBps > Number(basis)) {
    throw Error("Campaign fees must total at most 100%.");
  }
}

function basisPoints(percent: string) {
  const parts = typeof percent === "string" && /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(percent.trim());
  if (!parts) throw Error("Enter both percentages with up to two decimal places.");
  return Number(parts[1]) * 100 + Number((parts[2] ?? "").padEnd(2, "0"));
}

export function parseFees(platformPercent: string, processingPercent: string): FeeTerms {
  const terms = { platformBps: basisPoints(platformPercent), processingBps: basisPoints(processingPercent) };
  checkFees(terms);
  return terms;
}

function validId(value: string) {
  return typeof value === "string" && value.length > 0 && value.trim() === value &&
    !/[\p{Cc}\p{Cf}\u2014]/u.test(value);
}

// Hamilton allocation on each verified receipt after confirmed refunds. Follow
// fundraising_cash_split's tie order: organization, processing cost, platform.
function split(cents: number, terms: FeeTerms) {
  const platform = BigInt(terms.platformBps);
  const processing = BigInt(terms.processingBps);
  const weights = [basis - platform - processing, processing, platform];
  const shares = weights.map((weight, index) => {
    const numerator = BigInt(cents) * weight;
    return { index, amount: numerator / basis, remainder: Number(numerator % basis) };
  });
  const left = Number(BigInt(cents) - shares.reduce((sum, share) => sum + share.amount, 0n));
  const ranked = shares.toSorted((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < left; i++) ranked[i].amount += 1n;
  const [organizationCents, processingCents, platformCents] = shares.map(share => Number(share.amount));
  return { organizationCents, processingCents, platformCents };
}

export function calculate(agreement: Agreement, receipts: readonly Receipt[]) {
  if (!agreement || ![agreement.campaignId, agreement.organizationId, agreement.reference].every(validId)) {
    throw Error("A recorded campaign agreement is required.");
  }
  checkFees(agreement);
  if (!Array.isArray(receipts) || !receipts.length) throw Error("No receipts to calculate.");
  const { campaignId, organizationId, reference, platformBps, processingBps } = agreement;
  const snapshot = Object.freeze({ campaignId, organizationId, reference, platformBps, processingBps });
  const seen = new Set<string>();
  const totals = { grossCents: 0, refundCents: 0, platformCents: 0, processingCents: 0, organizationCents: 0 };
  const lines: Readonly<Pick<Receipt, "evidenceId" | "grossCents" | "refundCents"> & ReturnType<typeof split>>[] = [];
  for (const row of receipts) {
    if (!row || row.campaignId !== campaignId || row.organizationId !== organizationId ||
        !validId(row.evidenceId) || seen.has(row.evidenceId)) throw Error("Check the campaign and receipt evidence.");
    if (row.verified !== true || row.settled !== true || row.reconciled !== true) {
      throw Error("Every receipt must be verified, settled and reconciled.");
    }
    const { grossCents, refundCents, evidenceId } = row;
    if (!Number.isSafeInteger(grossCents) || grossCents <= 0 || !Number.isSafeInteger(refundCents) ||
        refundCents < 0 || refundCents > grossCents) throw Error("Check the receipt amount and refunds.");
    seen.add(evidenceId);
    totals.grossCents += grossCents;
    if (!Number.isSafeInteger(totals.grossCents)) throw Error("The campaign total exceeds the supported amount.");
    const line = Object.freeze({ evidenceId, grossCents, refundCents, ...split(grossCents - refundCents, snapshot) });
    totals.refundCents += refundCents;
    totals.organizationCents += line.organizationCents;
    totals.processingCents += line.processingCents;
    totals.platformCents += line.platformCents;
    lines.push(line);
  }
  const varianceCents = totals.grossCents - totals.refundCents - totals.organizationCents -
    totals.processingCents - totals.platformCents;
  if (varianceCents !== 0) throw Error("The campaign calculation does not balance.");
  lines.sort((a, b) => a.evidenceId < b.evidenceId ? -1 : a.evidenceId > b.evidenceId ? 1 : 0);
  return Object.freeze({ ...totals, varianceCents, agreement: snapshot, lines: Object.freeze(lines) });
}

export type Calculation = ReturnType<typeof calculate>;

// Approval and actor authority come from the server. Rebuild the entire
// snapshot, including source IDs and amounts, before a TEST run. JSONB may
// return object keys in a different order from the original calculation.
export function runPayout(agreement: Agreement, receipts: readonly Receipt[], approvedCalculation: unknown, approver: string) {
  const current = calculate(agreement, receipts);
  if (!validId(approver) || !isDeepStrictEqual(current, approvedCalculation)) {
    throw Error("Approve the current campaign calculation before a TEST run.");
  }
  if (!current.organizationCents) throw Error("No organization proceeds are available.");
  return Object.freeze({
    ...current, mode: "TEST" as const, approver, payeeOrganizationId: current.agreement.organizationId,
    personalCents: 0 as const,
  });
}
