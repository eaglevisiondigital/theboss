import { envelope, requireCondition } from '../contracts.mjs'

export const MATCH_WINDOW_MS = 500
const VALUES = [1, 2, 3]
const AI_VALUES = [...VALUES, 'INDETERMINATE']
const AI_OUTCOMES = ['COUNTED', 'WAVED OFF', 'UNRESOLVED']
const sides = ['home', 'away']
const jerseyColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
const id = value => typeof value === 'string' && value.length > 0
const natural = value => Number.isSafeInteger(value) && value >= 0

function rosterPlayer(game, side, jerseyNumber) {
  if (typeof jerseyNumber !== 'string' || jerseyNumber.trim() === '') return null
  const matches = game.rosters[side]?.players.filter(player => player.jerseyNumber === jerseyNumber)
  return matches?.length === 1 ? matches[0] : null
}

function phase1Side(game, teamId) {
  return sides.find(side => game[side + 'TeamId'] === teamId) ?? null
}

export function attributePlayer(game, setup, { color, jerseyNumber }) {
  if (!setup || !jerseyColor(color)) return null
  const team = [setup.home, setup.guest].find(entry => entry.color === color.toLowerCase())
  if (!team) return null
  const player = rosterPlayer(game, team.side, jerseyNumber)
  return player ? { teamId: team.teamId, side: team.side, playerId: player.playerId, jerseyNumber } : null
}

function relation(score, draft) {
  if (draft.outcome !== 'COUNTED' || score.side !== draft.side ||
      Math.abs(score.mediaMs - draft.mediaMs) > MATCH_WINDOW_MS ||
      score.playerId === null || draft.playerId === null || draft.value === 'INDETERMINATE') return null
  const sameShooter = score.playerId === draft.playerId
  const sameValue = score.value === draft.value
  if (sameShooter && sameValue) return 'MATCHED'
  if (sameShooter) return 'VALUE CONFLICT'
  if (sameValue) return 'SHOOTER CONFLICT'
  return null
}

function compareEvidence(left, right) {
  return Number(right.state === 'MATCHED') - Number(left.state === 'MATCHED') ||
    left.distanceMs - right.distanceMs ||
    left.score.eventId.localeCompare(right.score.eventId) ||
    left.draft.eventId.localeCompare(right.draft.eventId)
}

function unpairedReason(score, draft) {
  if (draft?.outcome !== undefined && draft.outcome !== 'COUNTED') return draft.outcome
  if ((draft ?? score).side === null || (draft ?? score).playerId === null) return 'UNCONFIRMED ATTRIBUTION'
  if (draft?.value === 'INDETERMINATE') return 'INDETERMINATE VALUE'
  return 'NO ASSIGNED COUNTERPART'
}

export function reconcileScorekeeper(scores, drafts) {
  const candidates = []
  for (const score of scores) {
    for (const draft of drafts) {
      const state = relation(score, draft)
      if (state) candidates.push({ state, score, draft, distanceMs: Math.abs(score.mediaMs - draft.mediaMs) })
    }
  }
  const pairedScores = new Set()
  const pairedDrafts = new Set()
  const reconciled = []
  for (const pair of candidates.sort(compareEvidence)) {
    const { score, draft } = pair
    if (pairedScores.has(score.eventId) || pairedDrafts.has(draft.eventId)) continue
    pairedScores.add(score.eventId)
    pairedDrafts.add(draft.eventId)
    reconciled.push(pair)
  }
  for (const score of scores) {
    if (!pairedScores.has(score.eventId)) {
      reconciled.push({ state: 'SCOREKEEPER ONLY', score, draft: null, reason: unpairedReason(score, null) })
    }
  }
  for (const draft of drafts) {
    if (!pairedDrafts.has(draft.eventId)) {
      reconciled.push({ state: 'AI ONLY', score: null, draft, reason: unpairedReason(null, draft) })
    }
  }
  return reconciled.sort((left, right) => (left.score ?? left.draft).mediaMs - (right.score ?? right.draft).mediaMs)
}

export function createScorekeeper({ game: input, teamNames, ownerTeamId, canScorekeep, draftEvents = [],
  now = () => new Date().toISOString() }) {
  const game = structuredClone(input)
  const scope = envelope(game)
  requireCondition(game.sport === 'basketball' && natural(game.gameRevision) && id(game.homeTeamId) &&
    id(game.awayTeamId) && game.homeTeamId !== game.awayTeamId, 'INVALID_GAME_BINDING')
  for (const side of sides) {
    const roster = game.rosters?.[side]
    requireCondition(natural(roster?.revision) && Array.isArray(roster.players) &&
      roster.players.every(player => id(player?.playerId) && id(player.name) &&
        typeof player.jerseyNumber === 'string') &&
      new Set(roster.players.map(player => player.playerId)).size === roster.players.length, 'INVALID_GAME_BINDING')
  }
  const stats = game.sources?.find(source => source.sourceId === game.statsSourceId)
  const teamId = stats?.ownerTeamId ?? ownerTeamId
  requireCondition(phase1Side(game, teamId) && (stats === undefined || stats.purpose === 'stats') &&
    (ownerTeamId === undefined || ownerTeamId === teamId), 'INVALID_GAME_OWNER')
  const owner = Object.freeze({ ...scope, teamId })
  const segment = stats?.segment ?? { startMs: 0, endMs: null }
  requireCondition(natural(segment.startMs) && (segment.endMs === null ||
    (natural(segment.endMs) && segment.endMs > segment.startMs)), 'INVALID_MEDIA_TIME')
  const names = Object.freeze({ ...teamNames })
  requireCondition(typeof canScorekeep === 'function' &&
    sides.every(side => typeof names[game[side + 'TeamId']] === 'string' && names[game[side + 'TeamId']].trim() !== ''))
  const journal = []
  const scores = new Map()
  const commands = new Map()
  let setup = null
  let drafts = validDrafts(draftEvents)

  function authorize(actor, requestedScope) {
    requireCondition(requestedScope?.schemaVersion === scope.schemaVersion &&
      requestedScope.organizationId === scope.organizationId && requestedScope.gameId === scope.gameId &&
      typeof actor?.id === 'string' && actor.id.length > 0 && canScorekeep(actor, owner) === true, 'FORBIDDEN')
  }

  function assertMediaTime(mediaMs) {
    requireCondition(natural(mediaMs) && mediaMs >= segment.startMs && (segment.endMs === null || mediaMs <= segment.endMs),
      'INVALID_MEDIA_TIME')
  }

  function validDrafts(input) {
    requireCondition(Array.isArray(input))
    const events = structuredClone(input)
    const ids = new Set()
    for (const event of events) {
      requireCondition(event.organizationId === scope.organizationId && event.gameId === scope.gameId &&
        typeof event.eventId === 'string' && event.eventId.length > 0 && !ids.has(event.eventId) &&
        AI_VALUES.includes(event.value) && AI_OUTCOMES.includes(event.outcome) &&
        (event.side === null || sides.includes(event.side)) &&
        (event.playerId === null || game.rosters[event.side]?.players.some(player => player.playerId === event.playerId)),
      'INVALID_AI_DRAFT')
      assertMediaTime(event.mediaMs)
      ids.add(event.eventId)
    }
    return events
  }

  function append(actor, mediaMs, type, fields, labelFields = {}) {
    const recordedAt = now()
    requireCondition(typeof recordedAt === 'string' && Number.isFinite(Date.parse(recordedAt)), 'INVALID_RECORDED_TIME')
    const event = {
      ...scope, eventFamily: 'scorekeeper', eventId: 'sk-' + (journal.length + 1), type, recordedAt,
      mediaMs, actorId: actor.id, ...fields,
    }
    const label = {
      ...scope, labelId: event.eventId, eventType: type, mediaMs, recordedAt,
      source: 'scorekeeper-entered', ...labelFields,
    }
    journal.push({ event, label })
    return event
  }

  function teamEntry(draft) {
    const side = phase1Side(game, draft?.teamId)
    requireCondition(side && jerseyColor(draft.color), 'INVALID_TEAM_SETUP')
    return {
      teamId: draft.teamId, name: names[draft.teamId], side, color: draft.color.toLowerCase(),
      rosterRevision: game.rosters[side].revision,
    }
  }

  function resolveConfirmation(side, number) {
    if (number === null || number === undefined || number === '') return { playerId: null, jerseyNumber: null }
    const player = rosterPlayer(game, side, number)
    requireCondition(player, 'JERSEY_NUMBER_UNRESOLVED')
    return { playerId: player.playerId, jerseyNumber: player.jerseyNumber }
  }

  function recordSetup(actor, action) {
    requireCondition(scores.size === 0, 'SETUP_LOCKED')
    const home = teamEntry(action.home)
    const guest = teamEntry(action.guest)
    requireCondition(home.teamId !== guest.teamId && home.color !== guest.color, 'INVALID_TEAM_SETUP')
    const nextSetup = { gameRevision: game.gameRevision, home, guest }
    append(actor, null, 'setup', nextSetup, { ...nextSetup, currentValue: null })
    setup = nextSetup
  }

  function recordScore(actor, action) {
    const side = phase1Side(game, action.teamId)
    requireCondition(side && VALUES.includes(action.value), 'INVALID_SCORE')
    const shooter = resolveConfirmation(side, action.jerseyNumber)
    const fields = { teamId: action.teamId, side, value: action.value, ...shooter }
    const event = append(actor, action.mediaMs, 'score', fields, {
      ...fields, source: shooter.playerId ? 'scorekeeper-confirmed' : 'scorekeeper-entered',
      scoreEventId: 'sk-' + (journal.length + 1), shotMediaMs: action.mediaMs, currentValue: action.value,
    })
    scores.set(event.eventId, event)
  }

  function amendScore(actor, action) {
    const previous = scores.get(action.targetEventId)
    requireCondition(previous, 'SCORE_EVENT_NOT_FOUND')
    let value = previous.value
    let shooter = { playerId: previous.playerId, jerseyNumber: previous.jerseyNumber }
    const isConfirmation = action.type === 'confirm-shooter'
    if (isConfirmation) {
      requireCondition(value > 0, 'SCORE_REMOVED')
      shooter = resolveConfirmation(previous.side, action.jerseyNumber)
      requireCondition(shooter.playerId, 'JERSEY_NUMBER_UNRESOLVED')
    } else {
      requireCondition(['add', 'take-away'].includes(action.direction) && VALUES.includes(action.value), 'INVALID_CORRECTION')
      value += action.direction === 'add' ? action.value : -action.value
      requireCondition(value >= 0 && value <= 3, 'CORRECTION_OUT_OF_RANGE')
    }
    const fields = {
      targetEventId: previous.eventId, teamId: previous.teamId, side: previous.side,
      ...shooter, priorValue: previous.value, currentValue: value,
    }
    append(actor, action.mediaMs, action.type,
      isConfirmation ? fields : { ...fields, direction: action.direction, value: action.value }, {
        ...fields, scoreEventId: previous.eventId, shotMediaMs: previous.mediaMs,
        source: shooter.playerId ? 'scorekeeper-confirmed' : 'scorekeeper-entered',
      })
    scores.set(previous.eventId, { ...previous, value, ...shooter })
  }

  function recordFoul(actor, action) {
    const side = phase1Side(game, action.teamId)
    requireCondition(side, 'INVALID_TEAM')
    const shooter = resolveConfirmation(side, action.jerseyNumber)
    requireCondition(shooter.playerId, 'JERSEY_NUMBER_UNRESOLVED')
    const fields = { teamId: action.teamId, side, ...shooter }
    append(actor, action.mediaMs, 'foul', fields, fields)
  }

  function state() {
    const activeScores = [...scores.values()].filter(score => score.value > 0)
    const totals = Object.fromEntries(sides.map(side => [side,
      activeScores.filter(score => score.side === side).reduce((sum, score) => sum + score.value, 0),
    ]))
    return structuredClone({
      scope, setup, teams: sides.map(side => ({
        teamId: game[side + 'TeamId'], side, name: names[game[side + 'TeamId']], roster: game.rosters[side],
      })),
      segment, totals, effectiveScores: [...scores.values()],
      stream: journal.map(entry => entry.event), labels: journal.map(entry => entry.label),
      reconciliation: reconcileScorekeeper(activeScores, drafts),
    })
  }

  return {
    read(actor, requestedScope) {
      authorize(actor, requestedScope)
      return state()
    },

    command(actor, requestedScope, action, commandId) {
      authorize(actor, requestedScope)
      requireCondition(action && ['setup', 'score', 'correction', 'confirm-shooter', 'foul'].includes(action.type))
      requireCondition(commandId === undefined || (id(commandId) && commandId.length <= 100), 'INVALID_COMMAND_ID')
      const key = commandId === undefined ? null : JSON.stringify([actor.id, commandId])
      const signature = key === null ? null : JSON.stringify(action)
      if (commands.has(key)) {
        requireCondition(commands.get(key) === signature, 'COMMAND_ID_REUSED')
        return state()
      }
      if (action.type === 'setup') {
        recordSetup(actor, action)
      } else {
        requireCondition(setup, 'SETUP_REQUIRED')
        assertMediaTime(action.mediaMs)
        if (action.type === 'score') recordScore(actor, action)
        if (action.type === 'foul') recordFoul(actor, action)
        if (action.type === 'correction' || action.type === 'confirm-shooter') amendScore(actor, action)
      }
      if (key !== null) commands.set(key, signature)
      return state()
    },

    // The authenticated host's AI adapter supplies sidecars; this never accepts scorekeeper input.
    replaceDraftEvents(events) {
      drafts = validDrafts(events)
    },
  }
}
