/* global URLSearchParams */
import { requireCondition } from './contracts.mjs'

// Always re-authorize through the service, even for a previously rendered download link.
// A newer draft is never an export source. If a new certification supersedes the one
// shown on screen, require the reader to refresh before downloading it.
export function certifiedExport(service, actor, scope, query = new URLSearchParams()) {
  const snapshot = service.readOfficial(actor, scope)
  const score = snapshot?.boxScore
  requireCondition(score?.state === 'official' && score.reviewNeeded === false &&
    score.organizationId === scope.organizationId && score.gameId === scope.gameId &&
    Number.isSafeInteger(score.revision), 'NOT_CERTIFIED')
  if (query.has('runId') || query.has('revision')) {
    requireCondition(query.get('runId') === score.runId &&
      query.get('revision') === String(score.revision), 'STALE_RUN')
  }
  return {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="boss-stats-r' + score.revision + '.json"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
    body: JSON.stringify(snapshot),
  }
}
