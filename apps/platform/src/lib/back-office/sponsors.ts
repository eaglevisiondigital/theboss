import { randomUUID } from "node:crypto";
import { eligibleCampaigns } from "./access";
import { campaignStatus, campaignTeams } from "./campaign";
import { plain } from "./groups";
import type { Campaign, Context } from "./model";

// Listed in recognition order. The tier is selected by staff, never derived
// from a receipt, a payout rule or the amount raised by a participant.
export const sponsorTiers = [
  { id: "platinum", label: "Platinum" },
  { id: "gold", label: "Gold" },
  { id: "silver", label: "Silver" },
  { id: "bronze", label: "Bronze" },
] as const;

export type Sponsor = { id: string; name: string; tier: typeof sponsorTiers[number]["id"] };
export type Recognition = { name: string; tier: string };

function sponsorName(value: string) {
  const name = plain(value.normalize("NFKC").trim(), 90).replace(/ +/g, " ");
  if (!/[\p{L}\p{N}]/u.test(name)) throw Error("Enter a sponsor name.");
  return name;
}

export function orderedSponsors(campaign: Campaign) {
  const sponsors = campaign.sponsors ?? [];
  return sponsorTiers.flatMap(({ id, label }) => sponsors
    .filter(s => s.tier === id)
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
    .map(sponsor => ({ sponsor, label })));
}

// Only a display name and the label from the tier list reach a supporter page.
export function recognition(campaign: Campaign): Recognition[] {
  return orderedSponsors(campaign).map(({ sponsor, label }) => ({ name: sponsor.name, tier: label }));
}

export function organizationSponsors(ctx: Context, organizationId: string) {
  if (ctx.role !== "org-admin" || ctx.page !== "organization" || ctx.actor.minor !== false) return [];
  const scope = ctx.actor.staff.find(s => s.role === "org-admin" && s.scopeId === organizationId);
  if (!scope) return [];
  return ctx.state.campaigns.flatMap(c => {
    if (c.organizationId !== scope.scopeId || !c.teamIds.length ||
        !c.teamIds.every(id => scope.teams.some(team => team.id === id))) return [];
    const sponsors = recognition(c);
    return sponsors.length ? [{ name: c.name, status: campaignStatus(c), sponsors }] : [];
  });
}

export function updateSponsors(ctx: Context, form: FormData) {
  const { state, campaign, actor, role } = ctx;
  if (ctx.page !== "sponsors" || !state.campaigns.includes(campaign) ||
      state.campaigns.filter(c => c.id === campaign.id).length !== 1 ||
      !eligibleCampaigns(actor, role, [campaign]).length) throw Error("Choose a fundraiser you manage.");
  campaignTeams(ctx);
  if (campaignStatus(campaign) === "Ended") throw Error("This fundraiser has ended.");

  const action = form.get("action");
  if (action !== "sponsor-add" && action !== "sponsor-update" && action !== "sponsor-remove") {
    throw Error("Choose a sponsor action.");
  }
  const fields = new Set(["action", "csrf", "revision"]);
  if (action !== "sponsor-add") fields.add("sponsorId");
  if (action !== "sponsor-remove") {
    fields.add("name");
    fields.add("tier");
  }
  for (const [key, value] of form) {
    if (typeof value !== "string" || !fields.delete(key)) throw Error("Check the sponsor details.");
  }

  const rows = campaign.sponsors ?? [];
  const current = rows.filter(s => s.id === form.get("sponsorId"));
  if (action !== "sponsor-add" && current.length !== 1) throw Error("Choose a sponsor on this fundraiser.");
  if (action === "sponsor-remove") {
    campaign.sponsors = rows.filter(s => s !== current[0]);
    return;
  }
  const tier = sponsorTiers.find(t => t.id === form.get("tier"));
  if (!tier) throw Error("Choose a sponsor tier.");
  const name = sponsorName(String(form.get("name") ?? ""));
  if (rows.some(s => s !== current[0] && s.name.toLowerCase() === name.toLowerCase())) {
    throw Error("This sponsor is already listed. Edit the existing sponsor to change their tier.");
  }
  const entry = { id: current[0]?.id ?? randomUUID(), name, tier: tier.id };
  campaign.sponsors = action === "sponsor-add" ? [...rows, entry] : rows.map(s => s === current[0] ? entry : s);
}
