import { requireCondition } from './contracts.mjs'

export function requireSeparateWatchSource(game, source) {
  const shared = game.sources.some(watch => watch.purpose === 'watch' &&
    ((watch.digest && source.digest && watch.digest === source.digest) ||
      (watch.provider === source.provider && watch.locatorRef === source.locatorRef)))
  requireCondition(!shared, 'WATCH_STATS_SOURCE_COLLISION')
}

// Replay an RTMP capture only when the stored MP4 locator contains its digest.
export function isStoredRecording(source) {
  if (source.kind === 'uploaded_file') return true
  if (source.kind !== 'rtmp_provider' || source.provider !== 'rtmp' || !source.digest) return false
  return /^[a-f0-9]{64}_([a-f0-9]{64})_mp4$/.exec(source.locatorRef)?.[1] === source.digest
}
