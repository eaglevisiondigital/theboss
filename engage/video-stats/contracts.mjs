// Runtime contracts for the JSON v1 boundary.
export function requireCondition(condition, code = 'INVALID_CONTRACT') {
  if (!condition) throw Object.assign(new Error(code), { code })
}

const id = value => typeof value === 'string' && value.length > 0
const number = value => Number.isSafeInteger(value) && value >= 0
const nullable = (value, check) => value === null || check(value)
const probability = value => typeof value === 'number' && value >= 0 && value <= 1
const side = value => ['home', 'away'].includes(value)
const unique = values => new Set(values).size === values.length
const fields = (object, allowed) => object !== null && typeof object === 'object' &&
  Object.keys(object).every(field => allowed.includes(field))
const scopeFields = ['organizationId', 'gameId', 'schemaVersion']

export function envelope(input) {
  requireCondition(input?.schemaVersion === 1 && id(input.organizationId) && id(input.gameId))
  return { schemaVersion: 1, organizationId: input.organizationId, gameId: input.gameId }
}

export function validateGame(game) {
  envelope(game)
  requireCondition(fields(game, [...scopeFields, 'gameRevision', 'sport', 'divisionId',
    'rulesetVersion', 'homeTeamId', 'awayTeamId', 'rosters', 'sources', 'statsSourceId']) &&
    fields(game.rosters, ['home', 'away']))
  requireCondition(game.sport === 'basketball' && number(game.gameRevision) &&
    id(game.divisionId) && id(game.rulesetVersion) &&
    id(game.homeTeamId) && id(game.awayTeamId) && game.homeTeamId !== game.awayTeamId)
  const owners = [game.homeTeamId, game.awayTeamId]
  for (const key of ['home', 'away']) {
    const roster = game.rosters?.[key]
    requireCondition(fields(roster, ['revision', 'players']) && number(roster.revision) && Array.isArray(roster.players) &&
      roster.players.every(player => fields(player, ['playerId', 'name', 'jerseyNumber']) && id(player.playerId) && id(player.name) &&
        typeof player.jerseyNumber === 'string') && unique(roster.players.map(p => p.playerId)))
  }
  requireCondition(Array.isArray(game.sources) && unique(game.sources.map(s => s?.sourceId)))
  for (const source of game.sources) {
    requireCondition(fields(source, ['sourceId', 'ownerTeamId', 'purpose', 'kind', 'provider',
      'locatorRef', 'digest', 'segment', 'qualifiedFixedView']) &&
      id(source.sourceId) && owners.includes(source.ownerTeamId) &&
      ['watch', 'stats'].includes(source.purpose) &&
      ['external_playback', 'rtmp_provider', 'uploaded_file'].includes(source.kind) &&
      typeof source.provider === 'string' && /^[a-zA-Z0-9_-]+$/.test(source.provider) &&
      typeof source.locatorRef === 'string' && /^[a-zA-Z0-9_-]+$/.test(source.locatorRef) &&
      (source.digest === undefined || id(source.digest)) &&
      (source.qualifiedFixedView === undefined || typeof source.qualifiedFixedView === 'boolean'))
    if (source.purpose === 'stats' || source.segment !== undefined) {
      requireCondition(fields(source.segment, ['startMs', 'endMs']) &&
        number(source.segment.startMs) && number(source.segment.endMs) &&
        source.segment.startMs < source.segment.endMs)
    }
  }
  const source = game.sources.find(s => s.sourceId === game.statsSourceId)
  requireCondition(source?.purpose === 'stats' && source.qualifiedFixedView === true &&
    game.sources.some(s => s.purpose === 'watch'), 'STATS_SOURCE_REQUIRED')
  return source
}

export function validateEvent(event, game, source) {
  envelope(event)
  requireCondition(id(event.eventId) && id(event.runId) && number(event.eventRevision) &&
    event.sourceId === source.sourceId && number(event.mediaMs) &&
    event.mediaMs >= source.segment.startMs && event.mediaMs <= source.segment.endMs &&
    nullable(event.period, p => number(p) && p > 0) && nullable(event.clockRemainingMs, number) &&
    nullable(event.side, side) && nullable(event.playerId, id) &&
    [1, 2, 3, 'unknown'].includes(event.value) &&
    ['made', 'missed', 'unknown'].includes(event.outcome) &&
    ['pending', 'confirmed', 'excluded'].includes(event.status) &&
    ['model', 'reviewer'].includes(event.origin) &&
    ['detection', 'player', 'value', 'outcome'].every(key => probability(event.confidence?.[key])) &&
    Array.isArray(event.anchorRefs) && event.anchorRefs.every(id) &&
    Array.isArray(event.flags) && event.flags.every(id))
  if (event.playerId !== null) {
    requireCondition(game.rosters[event.side]?.players.some(p => p.playerId === event.playerId))
  }
}

export function validateAnchor(anchor, source) {
  envelope(anchor)
  requireCondition(fields(anchor, [...scopeFields, 'anchorId', 'sourceId', 'mediaMs', 'period',
    'clockRemainingMs', 'homeScore', 'awayScore', 'provenance', 'confidence']) &&
    id(anchor.anchorId) && anchor.sourceId === source.sourceId &&
    number(anchor.mediaMs) && anchor.mediaMs >= source.segment.startMs &&
    anchor.mediaMs <= source.segment.endMs && number(anchor.period) && anchor.period > 0 &&
    number(anchor.clockRemainingMs) && number(anchor.homeScore) && number(anchor.awayScore) &&
    ['ocr', 'manual'].includes(anchor.provenance) && probability(anchor.confidence))
}

export function validateCommand(command) {
  envelope(command)
  requireCondition(fields(command, [...scopeFields, 'commandId', 'runId', 'eventId',
    'expectedEventRevision', 'expectedRunRevision', 'action', 'patch', 'reason']) &&
    id(command.commandId) && id(command.runId) && number(command.expectedRunRevision) &&
    ['confirm', 'correct', 'exclude', 'add', 'certify'].includes(command.action) &&
    (command.reason === undefined || id(command.reason)))
  if (['confirm', 'correct', 'exclude'].includes(command.action)) {
    requireCondition(id(command.eventId) && number(command.expectedEventRevision))
  }
  if (command.action === 'add') requireCondition(id(command.eventId))
}

export function validateFinalScore(score) {
  requireCondition(fields(score, ['home', 'away']) && number(score.home) && number(score.away))
}
