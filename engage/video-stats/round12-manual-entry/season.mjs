import { envelope, requireCondition, validateGame } from '../contracts.mjs'
import { MANUAL_ENTRY, SIDES, checkedCounts, gameKey, sumCounts } from './manual-entry.mjs'

const VIDEO_PROVENANCES = ['AI-confirmed', 'scorekeeper-confirmed']

export function confirmedVideoResult(game, boxScore, provenance) {
  validateGame(game)
  const scope = envelope(game)
  requireCondition(boxScore?.schemaVersion === scope.schemaVersion && boxScore.state === 'official' &&
    gameKey(boxScore) === gameKey(scope) && boxScore.reviewNeeded === false &&
    typeof boxScore.certifiedAt === 'string' && typeof boxScore.certifiedBy === 'string' &&
    VIDEO_PROVENANCES.includes(provenance), 'OFFICIAL_VIDEO_RESULT_REQUIRED')
  return {
    ...scope, provenance, state: 'official', revision: boxScore.revision, runId: boxScore.runId,
    homeTeamId: game.homeTeamId, awayTeamId: game.awayTeamId,
    rows: boxScore.rows.map(row => ({ ...row, teamId: game[row.side + 'TeamId'] })),
  }
}

export function aggregateSeason({ organizationId, seasonId, results }) {
  requireCondition(typeof seasonId === 'string' && seasonId.length > 0 && Array.isArray(results), 'INVALID_SEASON')
  const byGame = new Map()
  const teams = new Map()
  const players = new Map()

  function contribute(index, key, identity, row, game) {
    if (!index.has(key)) index.set(key, { ...identity, byGame: [] })
    index.get(key).byGame.push({
      ...game, ...checkedCounts(row),
      ...(row.entryId ? { entryId: row.entryId } : {}),
      ...(Object.hasOwn(row, 'foulLinesTotal') ?
        { foulLinesReported: row.foulLinesReported, foulLinesTotal: row.foulLinesTotal } : {}),
    })
  }

  for (const result of results) {
    const scope = envelope(result)
    requireCondition(scope.organizationId === organizationId && result.state === 'official' &&
      [...VIDEO_PROVENANCES, MANUAL_ENTRY].includes(result.provenance) && Array.isArray(result.rows),
    'INVALID_SEASON_RESULT')
    const key = gameKey(scope)
    requireCondition(!byGame.has(key), 'MULTIPLE_OFFICIAL_RESULTS_FOR_GAME')
    const game = {
      gameId: scope.gameId, provenance: result.provenance, revision: result.revision,
      ...(result.runId ? { runId: result.runId } : {}),
      ...(result.provenance === MANUAL_ENTRY ? { entryIds: result.history.map(entry => entry.entryId) } : {}),
    }
    byGame.set(key, game)
    const rowKeys = new Set()
    for (const row of result.rows) {
      requireCondition(SIDES.includes(row.side) && row.teamId === result[row.side + 'TeamId'] &&
        ['team', 'player', 'unattributed'].includes(row.kind) &&
        (row.kind === 'player' ? typeof row.playerId === 'string' && row.playerId.length > 0 : row.playerId === null),
      'INVALID_SEASON_ROW')
      const rowKey = JSON.stringify([row.kind, row.teamId, row.playerId])
      requireCondition(!rowKeys.has(rowKey), 'DUPLICATE_SEASON_ROW')
      rowKeys.add(rowKey)
      requireCondition(checkedCounts(row).points === row.points, 'INCONSISTENT_SEASON_POINTS')
      if (row.kind === 'team') contribute(teams, row.teamId, { teamId: row.teamId }, row, game)
      if (row.kind === 'player') contribute(players, rowKey, { teamId: row.teamId, playerId: row.playerId }, row, game)
    }
    requireCondition(SIDES.every(side => result.rows.some(row => row.side === side && row.kind === 'team')),
      'MISSING_SEASON_TEAM_ROWS')
  }

  function summarize(index) {
    return [...index.values()].map(entry => ({
      ...entry, totals: sumCounts(entry.byGame),
      provenance: [...new Set(entry.byGame.map(game => game.provenance))],
    }))
  }

  return {
    organizationId, seasonId,
    provenance: [...new Set([...byGame.values()].map(game => game.provenance))],
    byGame: [...byGame.values()],
    teams: summarize(teams),
    players: summarize(players),
  }
}
