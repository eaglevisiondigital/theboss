import type { PortalAccess } from "./access";
import { merchantDesign } from "./bucks";

// Each preview merchant owns its destinations and settlement history. No bank
// numbers, provider identifiers, rates, or real transactions enter this model.
type Bank = { id: "operating" | "reserve"; name: string; lastFour: string };
type Settlement = {
  fund: string;
  reference: string;
  date: string;
  status: "Settled" | "Pending";
  gross: number;
  fees: number;
};
type Merchant = {
  kind: "org" | "team";
  id: string;
  banks: Bank[];
  settlements: Settlement[];
};

// Fixed examples in cents, separate from the family and team Boss Bucks books.
const merchants: Merchant[] = [
  {
    kind: "org", id: "district",
    banks: [
      { id: "operating", name: "Lakeview Community Bank", lastFour: "4821" },
      { id: "reserve", name: "Pine Valley Credit Union", lastFour: "7164" },
    ],
    settlements: [
      { fund: "Tournament fees", reference: "LD-1222", date: "2026-12-22", status: "Pending", gross: 145000, fees: 4080 },
      { fund: "Athletic scholarships", reference: "LD-1221", date: "2026-12-21", status: "Settled", gross: 375000, fees: 10850 },
      { fund: "Equipment fund", reference: "LD-1218", date: "2026-12-18", status: "Settled", gross: 245000, fees: 7130 },
      { fund: "Tournament fees", reference: "LD-1216", date: "2026-12-16", status: "Settled", gross: 182500, fees: 5325 },
    ],
  },
  {
    kind: "team", id: "owls",
    banks: [
      { id: "operating", name: "North Park Bank", lastFour: "6293" },
      { id: "reserve", name: "Summit Credit Union", lastFour: "3017" },
    ],
    settlements: [
      { fund: "Uniforms", reference: "OW-1221", date: "2026-12-21", status: "Pending", gross: 95000, fees: 2850 },
      { fund: "Travel fund", reference: "OW-1217", date: "2026-12-17", status: "Settled", gross: 175000, fees: 5050 },
    ],
  },
];

export const setupSteps = ["profile", "bank", "review"] as const;
export type SetupStep = typeof setupSteps[number];
type Setup = {
  version: number;
  next: SetupStep | "complete";
  onFile: Bank["id"];
  selected: Bank["id"];
};
export type MerchantPreviews = Record<string, Setup>;

export function merchantLink(owner: string, step?: SetupStep) {
  return "/?" + new URLSearchParams({ view: "merchant", owner, ...(step && { step }) });
}

// Authorization is from the current portal directory only. Neither parent-org
// oversight nor a coach's access to team funds grants access to a team merchant.
export function merchantPage(access: PortalAccess, previews: MerchantPreviews, query: URLSearchParams) {
  if (access.minor || query.get("view") !== "merchant" ||
      [...query.keys()].some(key => !["view", "owner", "step"].includes(key) || query.getAll(key).length !== 1)) return null;
  const owner = query.get("owner");
  const merchant = merchants.find(m => m.kind + "-" + m.id === owner);
  if (!owner || !merchant) return null;
  const scope = merchant.kind === "org"
    ? access.staff.find(s => s.role === "org-admin" && s.scopeId === merchant.id)
    : access.teams.find(t => t.role === "team-admin" && t.id === merchant.id);
  const design = merchantDesign(owner);
  if (!scope || !design) return null;

  const setup: Setup = previews[owner] ?? { version: 0, next: "profile", onFile: "operating", selected: "operating" };
  const bank = merchant.banks.find(b => b.id === setup.onFile);
  const selected = merchant.banks.find(b => b.id === setup.selected);
  if (!bank || !selected) return null;
  const step = setupSteps.find(id => id === query.get("step"));
  // Editing a completed preview starts with a fresh profile confirmation.
  const next = setup.next === "complete" ? "profile" : setup.next;
  if (query.has("step") && (!step || setupSteps.indexOf(step) > setupSteps.indexOf(next))) return null;
  return { ...merchant, owner, name: scope.name, design, setup, step, bank, selected };
}
export type MerchantPage = NonNullable<ReturnType<typeof merchantPage>>;

// A successful final review only updates the disposable walkthrough. Revisions
// protect back-button resubmission in addition to the adapter's concurrent-write check.
export function advanceMerchant(page: MerchantPage, previews: MerchantPreviews, data: FormData) {
  const { setup, owner, step, banks } = page;
  const fields = ["action", "version", step === "bank" ? "bank" : "confirm"];
  if (!step || [...data.keys()].length !== fields.length || !fields.every(k => data.getAll(k).length === 1) ||
      data.get("action") !== "merchant-" + step || data.get("version") !== String(setup.version)) return null;
  const version = setup.version + 1;
  if (step === "bank") {
    const bank = banks.find(b => b.id === data.get("bank"));
    if (!bank) return null;
    previews[owner] = { ...setup, version, selected: bank.id, next: "review" };
    return merchantLink(owner, "review");
  }
  if (data.get("confirm") !== "yes") return null;
  if (step === "profile") {
    previews[owner] = { ...setup, version, next: "bank" };
    return merchantLink(owner, "bank");
  }
  previews[owner] = { ...setup, version, onFile: setup.selected, next: "complete" };
  return merchantLink(owner);
}

export function totals(rows: Settlement[]) {
  const sums = { gross: 0, fees: 0, settled: 0, pending: 0 };
  for (const { gross, fees, status } of rows) {
    sums.gross += gross;
    sums.fees += fees;
    sums[status === "Settled" ? "settled" : "pending"] += gross - fees;
  }
  return sums;
}
