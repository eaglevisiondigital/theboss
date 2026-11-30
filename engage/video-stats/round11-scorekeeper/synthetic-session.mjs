import { readFileSync } from 'node:fs'
import { envelope } from '../contracts.mjs'
import { createScorekeeper } from './scorekeeper.mjs'

export const fixture = JSON.parse(readFileSync(new URL('synthetic-game.json', import.meta.url), 'utf8'))
export const scope = envelope(fixture.game)
export const actor = { id: 'synthetic-owner-scorekeeper', grants: [
  { organizationId: scope.organizationId, teamId: fixture.game.homeTeamId, permissions: ['scorekeep'] },
] }

export function syntheticSession({ now } = {}) {
  return createScorekeeper({
    game: fixture.game, teamNames: fixture.teamNames, now,
    draftEvents: fixture.draftEvents.map(event => ({ ...scope, ...event })),
    canScorekeep: (actor, owner) => actor.grants?.some(grant =>
      grant.organizationId === owner.organizationId && grant.teamId === owner.teamId &&
      grant.permissions.includes('scorekeep')) === true,
  })
}
