// Internal, local calculations over already verified evidence. No payment or Wallet adapter.
export type Rate =
  | { basis: "zero" }
  | { basis: "percentage"; ratePpm: number }
  | { basis: "fixed"; fixedMinor: number; partialRefund: "prorate" | "retain" | "forfeit" };

export function minor(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export function validReference(value: string): boolean {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 100;
}

export function inTerm(at: string, starts: string, ends: string): boolean {
  const time = Date.parse(at);
  return [at, starts, ends].every(date => typeof date === "string" && /T.*(Z|[+-]\d\d:\d\d)$/.test(date))
    && Date.parse(starts) <= time && time < Date.parse(ends);
}

function floorRatio(value: number, numerator: number, denominator: number) {
  return Number(BigInt(value) * BigInt(numerator) / BigInt(denominator));
}

// Reprice the cumulative net amount once, so a split refund cannot accumulate rounding drift.
// Null means missing or invalid terms. An explicit zero rate is a separate decision.
export function estimateShare(rate: Rate | null, gross: number, refunded: number) {
  if (!rate || !minor(gross) || !minor(refunded) || refunded > gross) return null;
  const net = gross - refunded;
  let originalMinor: number;
  let retainedMinor: number;
  switch (rate.basis) {
    case "zero":
      originalMinor = retainedMinor = 0;
      break;
    case "percentage":
      if (!minor(rate.ratePpm) || rate.ratePpm > 1_000_000) return null;
      originalMinor = floorRatio(gross, rate.ratePpm, 1_000_000);
      retainedMinor = floorRatio(net, rate.ratePpm, 1_000_000);
      break;
    case "fixed":
      if (!minor(rate.fixedMinor) || !["retain", "forfeit", "prorate"].includes(rate.partialRefund)) return null;
      originalMinor = gross === 0 ? 0 : rate.fixedMinor;
      if (net === 0 || (refunded > 0 && rate.partialRefund === "forfeit")) retainedMinor = 0;
      else if (rate.partialRefund === "prorate") retainedMinor = floorRatio(net, originalMinor, gross);
      else retainedMinor = originalMinor;
      break;
    default:
      return null;
  }
  return { originalMinor, retainedMinor, reversalMinor: originalMinor - retainedMinor };
}

type Projection = {
  kind: "family" | "renewal" | "campaign_cards" | "partner" | "merchant";
  sourceId: string;
  snapshotId: string;
  agreementId: string;
  currency: string;
};

export function unposted<T extends Projection & Record<string, string | number | boolean | null>>(row: T) {
  return Object.freeze({
    ...row,
    status: "unposted" as const,
    executed: false as const,
    walletValueIssuedMinor: 0 as const,
    recognitionIssued: false as const,
  });
}

// In-memory review history only. Snapshots replace each other for review, never add as balances.
export class EstimateBook {
  readonly #rows = new Map<string, ReturnType<typeof unposted>>();

  record(row: ReturnType<typeof unposted>) {
    if (row.status !== "unposted" || row.executed !== false || !Object.isFrozen(row)) {
      throw new Error("Only unposted estimates can be recorded.");
    }
    const key = JSON.stringify([row.kind, row.sourceId.toLowerCase(), row.snapshotId.toLowerCase()]);
    const prior = this.#rows.get(key);
    if (prior && JSON.stringify(prior) !== JSON.stringify(row)) throw new Error("Conflicting estimate snapshot.");
    if (!prior) this.#rows.set(key, row);
    return prior ?? row;
  }

  history() {
    return Array.from(this.#rows.values());
  }
}
