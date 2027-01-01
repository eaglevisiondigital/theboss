export type Scope = { schemaVersion: 1; organizationId: string; gameId: string };
export type Actor = { id: string };
export type Policy = (actor: Actor, owner: Scope & { teamId: string }) => boolean;
export type Shot = { eventId: string; eventRevision: number; mediaMs: number; side: string;
  value: number; outcome: string; status: string; flags: string[]; playerId: string | null };
export type Score = Scope & { revision: number; runId: string; state: string; certifiedAt: string | null; certifiedBy: string | null;
  rows: { kind: string; side: string; points: number; playerId: string | null }[] };
export type Snapshot = { boxScore: Score; highlights: {
  eventId: string; eventRevision: number; startMs: number; endMs: number }[] };
export type Draft = { boxScore: Score; anchors: { mediaMs: number; homeScore: number;
  awayScore: number; provenance: string }[]; audit: { commandId: string; action: string;
  actorId: string; at: string; toRunRevision: number }[]; officialPointer: { revision: number } | null };
export type Service = {
  startRun(actor: Actor, game: Scope, runId: string, final: {home: number; away: number},
    anchors: object[], events: object[]): unknown;
  command(actor: Actor, command: Record<string, unknown>): { revision: number };
  readDraft(actor: Actor, scope: Scope, runId: string): Draft;
  readEventPage(actor: Actor, scope: Scope, runId: string): { events: Shot[] };
  readOfficial(actor: Actor, scope: Scope): Snapshot | null;
};
export function createReviewService(options: {
  canScorekeep: Policy; canReadCertified: Policy; now: () => string
}): Service;
