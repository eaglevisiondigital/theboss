import { envelope } from './contracts.mjs'

export function syntheticShots(game, source, runId) {
  const { startMs, endMs } = source.segment
  const samples = [
    ['home', game.rosters.home.players[0]?.playerId, 2, 'made'],
    ['away', game.rosters.away.players[0]?.playerId, 3, 'missed'],
    ['away', game.rosters.away.players[0]?.playerId, 1, 'made'],
    ['home', null, 2, 'made'],
  ]
  return samples.map(([side, playerId, value, outcome], index) => ({
    ...envelope(game), runId, eventId: 'shot-' + (index + 1), eventRevision: 1,
    sourceId: source.sourceId, mediaMs: startMs + Math.floor((endMs - startMs) * (index + 1) / 5),
    period: null, clockRemainingMs: null, side, playerId: playerId ?? null, value, outcome,
    status: 'pending', origin: 'model',
    confidence: { detection: 1, player: playerId ? 1 : 0, value: 1, outcome: 1 },
    anchorRefs: [], flags: index === 3 ? ['ambiguous_jersey'] : [],
  }))
}
