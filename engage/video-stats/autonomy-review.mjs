const labels = new Map([
  ['COUNTED', 'Made basket · counted'],
  ['WAVED OFF', 'Made basket · waved off'],
  ['UNRESOLVED', 'Made basket · official ruling unresolved'],
])

// Preserve the existing owner/team authorization and page ordering when displaying the sidecar judgments.
export function readAutonomyReviewPage({ review, actor, scope, runId, draft, page }) {
  const result = review.readEventPage(actor, scope, runId, page)
  if (!draft) return result

  const judgments = new Map(draft.events.filter(event => event.organizationId === result.organizationId &&
    event.gameId === result.gameId && event.runId === result.runId).map(event => [event.eventId, event]))
  return { ...result, events: result.events.map(event => {
    const judgment = judgments.get(event.eventId)
    const autonomy = judgment?.sourceId === event.sourceId ? judgment : null
    const autonomyReviewLabel = autonomy?.physicalOutcome === 'made' ? labels.get(autonomy.outcome) ?? null : null
    return { ...event, autonomy, autonomyReviewLabel }
  }) }
}
