import { envelope } from './contracts.mjs'

function row(kind, side, playerId = null) {
  return { kind, side, playerId, FGM: 0, FGA: 0, '3PM': 0, '3PA': 0, FTM: 0, FTA: 0, points: 0 }
}

function count(row, event) {
  const made = event.outcome === 'made' ? 1 : 0
  if (event.value === 1) {
    row.FTA++
    row.FTM += made
  } else {
    row.FGA++
    row.FGM += made
    if (event.value === 3) {
      row['3PA']++
      row['3PM'] += made
    }
  }
  row.points += made * event.value
}

export function completeShot(event) {
  return event.side !== null && event.value !== 'unknown' && event.outcome !== 'unknown' &&
    (event.playerId !== null || event.flags.includes('team_only'))
}

export function deriveBoxScore(game, run, certification = null) {
  const teams = Object.fromEntries(['home', 'away'].map(side => [side, row('team', side)]))
  const attribution = new Map()
  let reviewNeeded = false
  for (const event of run.events.values()) {
    if (event.status === 'excluded') continue
    reviewNeeded ||= event.status !== 'confirmed' || !completeShot(event)
    if (event.side === null || event.value === 'unknown' || event.outcome === 'unknown') continue
    count(teams[event.side], event)
    if (event.playerId === null && !event.flags.includes('team_only')) continue
    const key = JSON.stringify([event.side, event.playerId])
    if (!attribution.has(key)) {
      attribution.set(key, row(event.playerId === null ? 'unattributed' : 'player', event.side, event.playerId))
    }
    count(attribution.get(key), event)
  }
  return {
    ...envelope(game), runId: run.runId, revision: run.revision,
    state: certification ? 'official' : 'draft', rows: [...Object.values(teams), ...attribution.values()],
    reviewNeeded, certifiedAt: certification?.at ?? null, certifiedBy: certification?.actorId ?? null,
  }
}

export function highlight(event, segment) {
  const { eventId, eventRevision, playerId, sourceId } = event
  return { eventId, eventRevision, playerId, sourceId,
    startMs: Math.max(segment.startMs, event.mediaMs - 3000),
    endMs: Math.min(segment.endMs, event.mediaMs + 2000) }
}
