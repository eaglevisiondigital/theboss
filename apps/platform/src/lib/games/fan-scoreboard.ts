import { uuid } from "../communications/input";
import type { Game } from "./contracts";

export type FanPolicy = Readonly<{
  enabled: boolean;
  decisionRef: string | null;
  organizationId: string | null;
  audience: "anonymous" | "signed_fans" | null;
  publisherId: string | null;
  disclosure: "score_only" | "score_and_reviewed_labels" | null;
}>;

export const fanPolicy: FanPolicy = Object.freeze({
  enabled: false, decisionRef: null, organizationId: null, audience: null, publisherId: null, disclosure: null,
});

// A trusted local reader supplies current authorization for each frame. There is no public data route.
export type FanFrame = {
  game: Pick<Game, "id" | "organization_id" | "event_id" | "status" | "visibility" | "publication_state" |
    "primary" | "opponent">;
  calendar: { eventId: string; organizationId: string; visibility: string; published: boolean };
  publicGameCenter: boolean;
  release: {
    decisionRef: string;
    gameId: string;
    organizationId: string;
    publisherId: string;
    current: boolean;
    labels?: { primary: string; opponent: string };
  } | null;
  signedFan?: { gameId: string; organizationId: string; current: boolean };
};

function reviewedLabel(label?: string): label is string {
  return typeof label === "string" && !!label.trim() && label.length <= 80;
}

export function fanScores(frame: FanFrame, policy: FanPolicy = fanPolicy) {
  if (policy.enabled !== true || !policy.decisionRef?.trim() || !uuid(policy.organizationId)
    || !uuid(policy.publisherId) || (policy.audience !== "anonymous" && policy.audience !== "signed_fans")
    || (policy.disclosure !== "score_only" && policy.disclosure !== "score_and_reviewed_labels")) return null;

  const { game, calendar, release, signedFan } = frame;
  if (frame.publicGameCenter !== true || game.organization_id !== policy.organizationId || !uuid(game.id)
    || !uuid(game.event_id) || calendar.eventId !== game.event_id || calendar.organizationId !== policy.organizationId
    || calendar.published !== true || game.publication_state !== "published"
    || !["live", "paused", "final"].includes(game.status)) return null;
  if (!release || release.current !== true || release.gameId !== game.id || release.organizationId !== policy.organizationId
    || release.publisherId !== policy.publisherId || release.decisionRef !== policy.decisionRef) return null;

  const signed = policy.audience === "signed_fans";
  if (signed && (signedFan?.current !== true || signedFan.gameId !== game.id
    || signedFan.organizationId !== policy.organizationId)) return null;
  const visible = (value: string) => value === "public" || (signed && value === "authenticated");
  if (!visible(calendar.visibility) || !visible(game.visibility)) return null;

  const primary = game.status === "final" ? game.primary.final_score : game.primary.score;
  const opponent = game.status === "final" ? game.opponent.final_score : game.opponent.score;
  if (primary === null || opponent === null || !Number.isSafeInteger(primary) || !Number.isSafeInteger(opponent)
    || primary < 0 || opponent < 0) return null;
  const labels = policy.disclosure === "score_and_reviewed_labels" ? release.labels : { primary: "Side 1", opponent: "Side 2" };
  if (!reviewedLabel(labels?.primary) || !reviewedLabel(labels?.opponent)) return null;
  return [{ label: labels.primary, score: primary }, { label: labels.opponent, score: opponent }];
}
