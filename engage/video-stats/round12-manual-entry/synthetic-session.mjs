import { readFileSync } from 'node:fs'
import { envelope } from '../contracts.mjs'
import { createManualEntry } from './manual-entry.mjs'

export const fixture = JSON.parse(readFileSync(new URL('synthetic-games.json', import.meta.url), 'utf8'))
export const previewScope = envelope({ ...fixture.gameTemplate, ...fixture.games[0] })

export function syntheticSession(options = {}) {
  const games = fixture.games.map(overrides => ({ ...fixture.gameTemplate, ...overrides }))
  return createManualEntry({
    lookupGame: scope => games.find(game => game.gameId === scope.gameId && game.organizationId === scope.organizationId),
    roleAssignments: principalId => Object.hasOwn(fixture.roleAssignments, principalId)
      ? fixture.roleAssignments[principalId] : [],
    ...options,
  })
}
