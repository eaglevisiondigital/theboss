const jerseyReadMaxAgeMs = 2000

// Track IDs and the release association come from a trusted fixed-view observation adapter.
// Clear identity when the adapter signals a broken track or reports conflicting evidence.
export function createReleaseTracker(observePlayers) {
  const identities = new Map()
  return frame => {
    const { mediaMs, ball } = frame
    const { players = [], release } = observePlayers(frame) ?? {}
    for (const [id, identity] of identities) {
      if (mediaMs - identity.mediaMs > jerseyReadMaxAgeMs) identities.delete(id)
    }
    const observed = new Set()
    const conflicting = new Set()
    for (const player of players) {
      const { trackId, side, jerseyNumber, confidence } = player
      if (typeof trackId !== 'string' || !trackId) continue
      if (observed.has(trackId)) {
        identities.delete(trackId)
        conflicting.add(trackId)
        continue
      }
      observed.add(trackId)
      const previous = identities.get(trackId)
      if (player.reset || (side && previous && previous.side !== side)) identities.delete(trackId)
      if (['home', 'away'].includes(side) && typeof jerseyNumber === 'string' &&
        Number.isFinite(confidence) && confidence > 0 && confidence <= 1) {
        identities.set(trackId, { side, jerseyNumber, confidence, mediaMs })
      }
    }
    if (!ball || !release) return undefined
    const { trackId, floorX, floorY, freeThrow, side, possession } = release
    const identity = conflicting.has(trackId) ? undefined : identities.get(trackId)
    const match = identity && (!side || side === identity.side) ? identity : undefined
    return { floorX, floorY, freeThrow, side: match?.side ?? side,
      jerseyNumber: match?.jerseyNumber, confidence: match?.confidence ?? 0,
      ...(possession === true ? { possession } : {}) }
  }
}
