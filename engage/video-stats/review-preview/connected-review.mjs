import { envelope, validateGame } from '../contracts.mjs'

export async function connectReview(endpoint) {
  async function request(path, options) {
    const response = await fetch(path, options)
    const data = await response.json()
    if (!response.ok) throw Object.assign(new Error(data.code), { code: data.code })
    return data
  }

  let state = await request(endpoint)
  return {
    game: state.game,
    scope: envelope(state.game),
    source: validateGame(state.game),
    runId: state.runId,
    expectedFinalScore: state.expectedFinalScore,
    media: state.media,
    draft: () => state.draft,
    events: () => state.events,
    official: () => state.official,
    async reload() {
      const current = await request(endpoint)
      if (current.draft.boxScore.revision >= state.draft.boxScore.revision) state = current
    },
    async command(command) {
      const output = await request(endpoint + '/commands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(command),
      })
      // Responses can arrive out of order when two commands are submitted concurrently.
      if (output.state.draft.boxScore.revision >= state.draft.boxScore.revision) state = output.state
      return output.result
    },
  }
}
