/* global structuredClone */
import { requireSeparateWatchSource } from './stats-source.mjs'
import { envelope, requireCondition, validateAnchor, validateCommand, validateEvent,
  validateFinalScore, validateGame } from './contracts.mjs'
import { completeShot, deriveBoxScore, highlight } from './box-score.mjs'
import { syntheticShots } from './synthetic.mjs'
import { validateImportedEvent } from './imported-events.mjs'

const copy = structuredClone
const key = (...parts) => JSON.stringify(parts)
const eventOrder = (a, b) => a.mediaMs - b.mediaMs ||
  (a.eventId < b.eventId ? -1 : Number(a.eventId > b.eventId))
const editable = ['mediaMs', 'period', 'clockRemainingMs', 'side', 'playerId',
  'value', 'outcome', 'anchorRefs']
const compare = value => JSON.stringify(value, (_, item) =>
  item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(k => [k, item[k]])) : item)

// The host supplies authenticated principals and trusted team-policy decisions.
// This synchronous store is for the local preview and has no media or provider access.
export function createReviewService({ canScorekeep, canReadCertified, now = () => new Date().toISOString() }) {
  const games = new Map()
  const gameKey = scope => key(scope.organizationId, scope.gameId)
  function authorize(actor, owner, permission) {
    requireCondition(typeof actor?.id === 'string' && actor.id.length > 0 &&
      permission(actor, owner) === true, 'FORBIDDEN')
  }

  function access(actor, scope, permission) {
    envelope(scope)
    const state = games.get(gameKey(scope))
    requireCondition(state, 'FORBIDDEN')
    authorize(actor, state.owner, permission)
    return state
  }

  function findRun(state, runId) {
    const run = state.runs.get(runId)
    requireCondition(run, 'RUN_NOT_FOUND')
    return run
  }

  function clipList(run) {
    return [...run.events.values()].sort(eventOrder)
      .filter(event => event.status === 'confirmed' && event.outcome === 'made')
      .map(event => highlight(event, run.source.segment))
  }

  function readOfficial(actor, scope, revision = null) {
    const state = access(actor, scope, canReadCertified)
    const pointer = revision ?? state.official
    if (!pointer) return null
    return copy(state.snapshots.get(key(pointer.runId, pointer.revision)) ?? null)
  }

  return {
    startRun(actor, input, runId, expectedFinalScore, anchors = [], draftEvents = undefined) {
      const game = copy(input)
      const source = validateGame(game)
      requireSeparateWatchSource(game, source)
      const owner = Object.freeze({ ...envelope(game), teamId: source.ownerTeamId })
      authorize(actor, owner, canScorekeep)
      validateFinalScore(expectedFinalScore)
      requireCondition(typeof runId === 'string' && runId.length > 0 && Array.isArray(anchors))
      const state = games.get(gameKey(game)) ??
        { owner, runs: new Map(), snapshots: new Map(), official: null, commands: new Map() }
      requireCondition(state.owner.teamId === owner.teamId, 'FORBIDDEN')
      requireCondition(!state.runs.has(runId), 'RUN_EXISTS')
      const anchorList = copy(anchors)
      const anchorIds = new Set()
      for (const anchor of anchorList) {
        validateAnchor(anchor, source)
        requireCondition(gameKey(anchor) === gameKey(game) && !anchorIds.has(anchor.anchorId))
        anchorIds.add(anchor.anchorId)
      }
      const events = draftEvents === undefined ? syntheticShots(game, source, runId) : copy(draftEvents)
      requireCondition(Array.isArray(events))
      const eventMap = new Map()
      for (const event of events) {
        validateImportedEvent(event, game, source)
        requireCondition(gameKey(event) === gameKey(game) && event.runId === runId &&
          event.status === 'pending' && event.origin === 'model' &&
          !event.flags.includes('team_only') &&
          (event.playerId === null || !event.flags.some(flag => /ambiguous.*jersey|jersey.*ambiguous/.test(flag))) &&
          new Set(event.anchorRefs).size === event.anchorRefs.length &&
          event.anchorRefs.every(id => anchorIds.has(id)) && !eventMap.has(event.eventId))
        eventMap.set(event.eventId, event)
      }
      state.runs.set(runId, { game, source, runId, revision: 1,
        expectedFinalScore: copy(expectedFinalScore), lastCertifiedRevision: null,
        anchors: anchorList, anchorIds, audit: [], events: eventMap })
      games.set(gameKey(game), state)
      return { ...envelope(game), runId, revision: 1 }
    },

    readDraft(actor, scope, runId) {
      const state = access(actor, scope, canScorekeep)
      const run = findRun(state, runId)
      return copy({ boxScore: deriveBoxScore(run.game, run), anchors: run.anchors,
        highlights: clipList(run), audit: run.audit, officialPointer: state.official })
    },

    readEventPage(actor, scope, runId, { limit = 50, after = null } = {}) {
      const run = findRun(access(actor, scope, canScorekeep), runId)
      requireCondition(Number.isInteger(limit) && limit > 0 && limit <= 100)
      if (after !== null) {
        requireCondition(after.runRevision === run.revision, 'STALE_RUN')
        requireCondition(Number.isSafeInteger(after.mediaMs) && typeof after.eventId === 'string')
      }
      const ordered = [...run.events.values()].sort(eventOrder)
        .filter(event => after === null || eventOrder(event, after) > 0)
      const events = ordered.slice(0, limit)
      const last = events.at(-1)
      return copy({ ...envelope(run.game), runId, runRevision: run.revision, events,
        next: ordered.length > limit ? { runRevision: run.revision, mediaMs: last.mediaMs, eventId: last.eventId } : null })
    },

    readOfficial,

    readOfficialClip(actor, scope, { eventId, eventRevision, revision = null }) {
      const snapshot = readOfficial(actor, scope, revision)
      return snapshot?.highlights.find(clip => clip.eventId === eventId &&
        clip.eventRevision === eventRevision) ?? null
    },

    command(actor, command) {
      validateCommand(command)
      const state = access(actor, command, canScorekeep)
      const signature = compare(command)
      const prior = state.commands.get(command.commandId)
      if (prior) {
        requireCondition(prior.actorId === actor.id && prior.signature === signature, 'COMMAND_ID_CONFLICT')
        return copy(prior.result)
      }
      const run = findRun(state, command.runId)
      requireCondition(command.expectedRunRevision === run.revision, 'STALE_RUN')
      const existing = run.events.get(command.eventId)
      const patch = command.patch ?? {}
      requireCondition(typeof patch === 'object' && !Array.isArray(patch))
      const revision = run.revision + 1
      const at = now()
      let event = null
      let official = null
      if (command.action === 'certify') {
        requireCondition(command.eventId === undefined && command.expectedEventRevision === undefined &&
          Object.keys(patch).every(field => field === 'coverageReviewed') && patch.coverageReviewed === true,
        'COVERAGE_REVIEW_REQUIRED')
        requireCondition(run.lastCertifiedRevision !== run.revision, 'ALREADY_CERTIFIED')
        const included = [...run.events.values()].filter(event => event.status !== 'excluded')
        requireCondition(included.every(event => event.status === 'confirmed' && completeShot(event)), 'REVIEW_REQUIRED')
        const boxScore = deriveBoxScore(run.game, { ...run, revision }, { at, actorId: actor.id })
        requireCondition(boxScore.rows.filter(row => row.kind === 'team')
          .every(row => row.points === run.expectedFinalScore[row.side]), 'SCORE_MISMATCH')
        official = { boxScore, highlights: clipList(run) }
      } else {
        const isAdd = command.action === 'add'
        requireCondition(isAdd ? !existing && command.expectedEventRevision === undefined :
          existing?.eventRevision === command.expectedEventRevision, 'STALE_EVENT')
        const canPatch = isAdd || command.action === 'correct'
        requireCondition(Object.keys(patch).every(field => canPatch &&
          [...editable, 'teamOnly'].includes(field)))
        requireCondition(patch.teamOnly === undefined || typeof patch.teamOnly === 'boolean')
        const changes = Object.fromEntries(editable.filter(field => Object.hasOwn(patch, field))
          .map(field => [field, copy(patch[field])]))
        const base = existing ?? {
          ...envelope(run.game), eventId: command.eventId, runId: run.runId,
          sourceId: run.source.sourceId, period: null, clockRemainingMs: null, side: null,
          playerId: null, value: 'unknown', outcome: 'unknown', flags: [], anchorRefs: [],
          confidence: { detection: 0, player: 0, value: 0, outcome: 0 },
        }
        const status = { confirm: 'confirmed', correct: 'pending', exclude: 'excluded', add: 'pending' }[command.action]
        event = { ...base, ...changes, eventRevision: (existing?.eventRevision ?? 0) + 1, status,
          origin: canPatch ? 'reviewer' : base.origin }
        if (patch.teamOnly !== undefined || event.playerId !== null) {
          event.flags = event.flags.filter(flag => flag !== 'team_only')
          if (patch.teamOnly) {
            requireCondition(event.playerId === null && typeof command.reason === 'string')
            event.flags.push('team_only')
          }
        }
        validateEvent(event, run.game, run.source)
        requireCondition(event.anchorRefs.every(id => run.anchorIds.has(id)))
        if (status === 'confirmed') requireCondition(completeShot(event), 'ATTRIBUTION_REVIEW_REQUIRED')
      }

      const audit = {
        commandId: command.commandId, runId: run.runId, actorId: actor.id, at,
        reason: command.reason ?? null, action: command.action,
        fromRunRevision: run.revision, toRunRevision: revision, eventId: event?.eventId ?? null,
        fromEventRevision: existing?.eventRevision ?? null, toEventRevision: event?.eventRevision ?? null,
        coverageReviewed: official !== null,
      }
      const result = { ...envelope(run.game), runId: run.runId, revision, event,
        officialPointer: official ? { runId: run.runId, revision } : null }
      // No await or external callbacks between committing the draft, audit, replay and snapshot.
      run.revision = revision
      run.audit.push(audit)
      if (event) run.events.set(event.eventId, event)
      if (official) {
        run.lastCertifiedRevision = revision
        state.snapshots.set(key(run.runId, revision), official)
        state.official = result.officialPointer
      }
      state.commands.set(command.commandId, { actorId: actor.id, signature, result })
      return copy(result)
    },
  }
}
