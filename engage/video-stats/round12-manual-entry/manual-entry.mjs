import { envelope, requireCondition } from '../contracts.mjs'

export const MANUAL_ENTRY = 'MANUAL ENTRY'
export const SIDES = ['home', 'away']
export const SHOT_COUNTS = ['FGM', 'FGA', '3PM', '3PA', 'FTM', 'FTA']
export const STAT_FIELDS = [...SHOT_COUNTS, 'points', 'fouls']
const MANUAL_ROLES = ['administrator', 'coach']
const isId = value => typeof value === 'string' && value.trim().length > 0
const isCount = value => Number.isSafeInteger(value) && value >= 0
export const gameKey = scope => JSON.stringify([scope.organizationId, scope.gameId])
const lineKey = line => JSON.stringify([line.teamId, line.playerId])

function binding(game) {
  return {
    gameRevision: game.gameRevision, ownerTeamId: game.ownerTeamId,
    teams: SIDES.map(side => [game[side + 'TeamId'], game.rosters[side].revision]),
  }
}

function checkHistoryBinding(game, history) {
  if (history.length === 0) return
  requireCondition(JSON.stringify(history[0].binding) === JSON.stringify(binding(game)), 'STALE_GAME_BINDING')
}

export function checkedCounts(input) {
  requireCondition(input && SHOT_COUNTS.every(field => isCount(input[field])) &&
    (!Object.hasOwn(input, 'fouls') || isCount(input.fouls)), 'INVALID_STAT_COUNTS')
  const { FGM, FGA, '3PM': threesMade, '3PA': threesAttempted, FTM, FTA } = input
  const points = 2 * FGM + threesMade + FTM
  requireCondition(threesMade <= threesAttempted && threesMade <= FGM && threesAttempted <= FGA &&
    FGM - threesMade <= FGA - threesAttempted && FTM <= FTA && isCount(points), 'INCONSISTENT_STAT_COUNTS')
  return {
    FGM, FGA, '3PM': threesMade, '3PA': threesAttempted, FTM, FTA, points,
    ...(Object.hasOwn(input, 'fouls') ? { fouls: input.fouls } : {}),
  }
}

export function sumCounts(rows) {
  const totals = Object.fromEntries(SHOT_COUNTS.map(field => [field, 0]))
  for (const row of rows) {
    for (const field of STAT_FIELDS) {
      if (Object.hasOwn(row, field) && field !== 'points') totals[field] = (totals[field] ?? 0) + row[field]
    }
  }
  return checkedCounts(totals)
}

function authorize(principalId, scope, lookupGame, roleAssignments) {
  requireCondition(isId(principalId), 'AUTHENTICATION_REQUIRED')
  const game = lookupGame(scope)
  requireCondition(game && game.schemaVersion === scope.schemaVersion &&
    game.organizationId === scope.organizationId && game.gameId === scope.gameId, 'FORBIDDEN_GAME_SCOPE')
  const actorRoles = roleAssignments(principalId)
  const scoped = actorRoles.filter(grant => grant.organizationId === game.organizationId &&
    grant.teamId === game.ownerTeamId)
  const role = MANUAL_ROLES.find(allowed => scoped.some(grant => grant.role === allowed))
  if (!role) {
    const hasOtherTeamRole = actorRoles.some(grant => MANUAL_ROLES.includes(grant.role))
    requireCondition(false, hasOtherTeamRole && !scoped.length ? 'FORBIDDEN_TEAM_SCOPE' : 'FORBIDDEN_ROLE')
  }
  requireCondition(game.sport === 'basketball' && isCount(game.gameRevision) &&
    isId(game.homeTeamId) && isId(game.awayTeamId) && game.homeTeamId !== game.awayTeamId &&
    SIDES.some(side => game[side + 'TeamId'] === game.ownerTeamId) &&
    SIDES.every(side => {
      const roster = game.rosters?.[side]
      return isCount(roster?.revision) && Array.isArray(roster.players) &&
        roster.players.every(player => isId(player.playerId) && typeof player.jerseyNumber === 'string') &&
        new Set(roster.players.map(player => player.playerId)).size === roster.players.length
    }), 'INVALID_GAME_BINDING')
  requireCondition(game.video?.status === 'NO_VIDEO' && game.video?.basis === 'NO_RECORDING' &&
    game.statsSourceId === null && Array.isArray(game.sources) && game.sources.length === 0, 'NO_VIDEO_REQUIRED')
  return { game, role }
}

function rosterLine(game, input) {
  requireCondition(SIDES.includes(input?.side) && isId(input.jerseyNumber), 'JERSEY_NUMBER_UNRESOLVED')
  const { side, jerseyNumber, counts } = input
  const roster = game.rosters[side]
  const matches = roster.players.filter(player => player.jerseyNumber === jerseyNumber)
  requireCondition(matches.length === 1, 'JERSEY_NUMBER_UNRESOLVED')
  requireCondition(counts && Object.keys(counts).every(field => SHOT_COUNTS.includes(field) || field === 'fouls'),
    'INVALID_STAT_FIELDS')
  return {
    kind: 'player', side, teamId: game[side + 'TeamId'], playerId: matches[0].playerId,
    jerseyNumber, rosterRevision: roster.revision, ...checkedCounts(counts),
  }
}

function projection(scope, game, history) {
  if (history.length === 0) return null
  const active = new Map()
  for (const entry of history) {
    for (const line of entry.lines) {
      active.set(lineKey(line), { ...line, entryId: entry.entryId, provenance: MANUAL_ENTRY })
    }
  }
  const lines = [...active.values()]
  const teamRows = SIDES.map(side => {
    const teamLines = lines.filter(line => line.side === side)
    return {
      kind: 'team', side, teamId: game[side + 'TeamId'], playerId: null,
      provenance: MANUAL_ENTRY, ...sumCounts(teamLines),
      foulLinesReported: teamLines.filter(line => Object.hasOwn(line, 'fouls')).length,
      foulLinesTotal: teamLines.length,
    }
  })
  return {
    ...scope, state: 'official', provenance: MANUAL_ENTRY, noVideo: { ...game.video },
    ownerTeamId: game.ownerTeamId, homeTeamId: game.homeTeamId, awayTeamId: game.awayTeamId,
    revision: history.length, rows: [...teamRows, ...lines],
    history: history.map(({ commandFingerprint, ...entry }) => entry),
  }
}

export function createMemoryJournal() {
  const games = new Map()
  return {
    read(key) { return structuredClone(games.get(key) ?? []) },
    append(key, expectedRevision, entry) {
      const previous = games.get(key) ?? []
      requireCondition(previous.length === expectedRevision, 'STALE_MANUAL_ENTRY_REVISION')
      games.set(key, [...previous, structuredClone(entry)])
    },
  }
}

export function createManualEntry({ lookupGame, roleAssignments, journal = createMemoryJournal(),
  now = () => new Date().toISOString() }) {
  function readState(scope, game, history) {
    return {
      ...scope, provenance: MANUAL_ENTRY, noVideo: { ...game.video }, gameRevision: game.gameRevision,
      teams: SIDES.map(side => ({
        side, teamId: game[side + 'TeamId'], name: game.teamNames?.[side] ?? game[side + 'TeamId'],
        players: structuredClone(game.rosters[side].players),
      })),
      record: projection(scope, game, history),
    }
  }

  function read(principalId, requestedScope) {
    const scope = envelope(requestedScope)
    const { game } = authorize(principalId, scope, lookupGame, roleAssignments)
    const history = journal.read(gameKey(scope))
    checkHistoryBinding(game, history)
    return readState(scope, game, history)
  }

  function write(principalId, requestedScope, command) {
    const scope = envelope(requestedScope)
    const { game, role } = authorize(principalId, scope, lookupGame, roleAssignments)
    const key = gameKey(scope)
    const history = journal.read(key)
    checkHistoryBinding(game, history)
    requireCondition(isId(command?.commandId) && ['submit', 'correct'].includes(command.type) &&
      Array.isArray(command.lines), 'INVALID_MANUAL_COMMAND')
    const fingerprint = JSON.stringify(command)
    const retry = history.find(entry => entry.commandId === command.commandId)
    if (retry) {
      requireCondition(retry.actorId === principalId && retry.commandFingerprint === fingerprint,
        'MANUAL_COMMAND_ID_REUSED')
      return readState(scope, game, history)
    }
    requireCondition(command.expectedRevision === history.length, 'STALE_MANUAL_ENTRY_REVISION')
    requireCondition(command.expectedGameRevision === game.gameRevision, 'STALE_GAME_BINDING')
    const lines = command.lines.map(line => rosterLine(game, line))
    requireCondition(new Set(lines.map(lineKey)).size === lines.length, 'DUPLICATE_PLAYER_LINE')
    let correction = {}
    if (command.type === 'submit') {
      requireCondition(history.length === 0 && command.targetEntryId === undefined, 'CORRECTION_REQUIRED')
      requireCondition(SIDES.every(side => lines.some(line => line.side === side)), 'BOTH_TEAM_STAT_LINES_REQUIRED')
    } else {
      requireCondition(history.length > 0 && lines.length === 1 && isId(command.targetEntryId) &&
        isId(command.reason), 'INVALID_MANUAL_CORRECTION')
      const active = projection(scope, game, history).rows.find(row =>
        row.kind === 'player' && lineKey(row) === lineKey(lines[0]))
      requireCondition(active?.entryId === command.targetEntryId, 'CORRECTION_TARGET_NOT_ACTIVE')
      correction = { correctsEntryId: active.entryId, reason: command.reason.trim() }
    }
    const recordedAt = now()
    requireCondition(typeof recordedAt === 'string' && Number.isFinite(Date.parse(recordedAt)), 'INVALID_RECORDED_TIME')
    const entry = {
      ...scope, provenance: MANUAL_ENTRY, noVideo: { ...game.video }, binding: binding(game),
      entryId: 'manual-' + (history.length + 1), type: command.type, commandId: command.commandId,
      commandFingerprint: fingerprint, actorId: principalId, actorRole: role, ownerTeamId: game.ownerTeamId,
      recordedAt, lines, ...correction,
    }
    // Validate the full next result and all team sums before appending.
    const next = readState(scope, game, [...history, entry])
    journal.append(key, history.length, entry)
    return next
  }

  return { read, write }
}
