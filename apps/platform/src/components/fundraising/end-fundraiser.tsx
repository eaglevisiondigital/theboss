import type { Campaign, Fundraiser } from "@/lib/fundraising/contracts";

export function EndFundraiser({ campaign, fundraiser, family, busy, onEnd }: {
  campaign: Pick<Campaign, "id" | "status" | "can_manage">;
  fundraiser: Pick<Fundraiser, "id" | "name" | "status">;
  family: boolean;
  busy: boolean;
  onEnd: (input: { campaign_id: string; fundraiser_id: string }) => Promise<void>;
}) {
  if (family || !campaign.can_manage || ["completed", "canceled", "archived"].includes(campaign.status) ||
      !["pending", "active"].includes(fundraiser.status)) return null;

  return (
    <details>
      <summary>End fundraiser for {fundraiser.name}</summary>
      <p>This ends participation in this campaign and revokes the participant’s share link.</p>
      <button className="button button-outline" type="button" disabled={busy}
        onClick={() => onEnd({ campaign_id: campaign.id, fundraiser_id: fundraiser.id })}>
        Confirm end fundraiser
      </button>
    </details>
  );
}
