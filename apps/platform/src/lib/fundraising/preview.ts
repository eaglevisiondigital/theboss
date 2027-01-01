import { statUuid } from "../stat-intelligence/input";
import { emptyFundraising, sharePath, type Board, type FundraisingData } from "./contracts";

export const previewCampaignLimit = 30;
export const previewTileLimit = 50;

export function previewTileOffset(value: unknown) {
  if (value === undefined) return 0;
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,9})$/.test(value)) return null;
  const offset = Number(value);
  return offset % previewTileLimit === 0 && offset < 2_147_483_647 ? offset : null;
}

export function previewFundraisingPage(data: FundraisingData, query: Record<string, unknown>, now: number): { data: FundraisingData; next?: string } {
  const family = query.mode === "family";
  const mode: FundraisingData["mode"] = family ? "family" : "organization";
  const denied = { data: { ...emptyFundraising, mode, restricted: true }, next: undefined };
  if (data.unavailable || data.restricted) {
    return { data: { ...emptyFundraising, mode, unavailable: data.unavailable, restricted: data.restricted }, next: undefined };
  }
  if (data.mode !== mode || (!family && (!statUuid(query.organization_id) || query.child_id))) return denied;
  const matches = (requested: unknown, id: string) => requested === undefined || (statUuid(requested) && requested.toLowerCase() === id);
  if (data.campaigns.some(c => !matches(query.organization_id, c.organization_id) || !matches(query.campaign_id, c.id))) return denied;

  const boardAccess = !family && data.can_view_money_boards === true && data.money_board_available === true;
  const rows = data.campaigns.slice(0, previewCampaignLimit);
  const campaigns = rows.map(c => {
    // A published campaign may stay scheduled after its start. Follow the
    // start-inclusive, end-exclusive window in boss_private.fundraising_active.
    const active = (c.status === "active" || c.status === "scheduled") &&
      Date.parse(c.starts_at) <= now && now < Date.parse(c.ends_at);
    const board = (b: Board) => ({
      ...b, raised_minor: b.progress_v2?.net_raised_minor ?? b.raised_minor,
      public_path: boardAccess && active && b.status === "published" && b.visibility === "public" &&
        sharePath(b.public_path) ? b.public_path : undefined,
    });
    const fundraisers = c.fundraisers
      .filter(f => !family || (f.can_accept === true && matches(query.child_id, f.person_id)))
      .map(f => ({
        ...f,
        can_share: active && f.status === "active" && f.can_share === true,
        path: active && f.status === "active" && f.can_share === true && sharePath(f.path) ? f.path : null,
        board: (family || boardAccess) && f.board ? board(f.board) : null,
      }));
    return {
      ...c, fundraisers, boards: boardAccess ? c.boards.map(board) : [],
      can_manage_boards: boardAccess && c.can_manage_boards === true,
      can_manage: !family && c.can_manage === true, can_publish: !family && c.can_publish === true,
      public_path: !family && active && sharePath(c.public_path) ? c.public_path : null,
    };
  }).filter(c => !family || c.fundraisers.length > 0);
  return {
    data: { ...data, campaigns, can_view_money_boards: boardAccess, can_create: !family && data.can_create },
    next: data.campaigns.length > previewCampaignLimit ? rows.at(-1)?.id : undefined,
  };
}
