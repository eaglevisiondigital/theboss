import { requireCondition, validateEvent } from './contracts.mjs'

const eventFields = ['schemaVersion', 'organizationId', 'gameId', 'eventId', 'runId',
  'eventRevision', 'sourceId', 'mediaMs', 'period', 'clockRemainingMs', 'side', 'playerId',
  'value', 'outcome', 'status', 'origin', 'confidence', 'anchorRefs', 'flags']
const confidenceFields = ['detection', 'player', 'value', 'outcome']

export function validateImportedEvent(event, game, source) {
  validateEvent(event, game, source)
  requireCondition(Object.keys(event).every(field => eventFields.includes(field)) &&
    Object.keys(event.confidence).every(field => confidenceFields.includes(field)))
}
