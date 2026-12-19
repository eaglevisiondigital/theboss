import { requireCondition } from './contracts.mjs'

export function requireSeparateWatchSource(game, source) {
  const shared = game.sources.some(watch => watch.purpose === 'watch' &&
    ((watch.digest && source.digest && watch.digest === source.digest) ||
      (watch.provider === source.provider && watch.locatorRef === source.locatorRef)))
  requireCondition(!shared, 'WATCH_STATS_SOURCE_COLLISION')
}
