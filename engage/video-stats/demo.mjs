import assert from 'node:assert/strict'
import { join } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { envelope, validateGame } from './contracts.mjs'
import { family, scorekeeper } from './fixture.mjs'
import { createPostGamePreviewHost, processPostGame } from './post-game.mjs'
import { renderSyntheticScoreboard, SCOREBOARD_REGIONS, syntheticScoreboardTruth } from './test-media-scoreboard.mjs'
import { gradePostGame, syntheticStatBook } from './accuracy.mjs'
import { createReviewService } from './review.mjs'
import { renderSyntheticShotVideo, syntheticShotVideoOptions } from './shot-preview-fixture.mjs'

function reviewDemo(game, runId, draftEvents, anchors, humanEvents) {
  const expectedFinalScore = { home: 4, away: 1 }
  const service = createReviewService({
    canScorekeep: actor => actor.id === scorekeeper.id,
    canReadCertified: actor => actor.id === family.id,
    now: () => '2026-01-01T00:00:00.000Z',
  })
  let { revision } = service.startRun(scorekeeper, game, runId, expectedFinalScore, anchors, draftEvents)
  const scope = envelope(game)
  const draft = service.readEventPage(scorekeeper, scope, runId).events
  assert.deepEqual(draft, draftEvents, 'Review must load the actual detector output')
  const audit = []
  function command(action, fields = {}) {
    const result = service.command(scorekeeper, {
      ...scope, commandId: 'preview-command-' + revision, runId,
      expectedRunRevision: revision, action, ...fields,
    })
    revision = result.revision
    audit.push({ action, ...fields, revision })
    return result.event
  }
  function update(action, event, fields) {
    return command(action, { eventId: event.eventId, expectedEventRevision: event.eventRevision, ...fields })
  }

  assert.equal(draft.length, humanEvents.length)
  for (const [index, event] of draft.entries()) {
    const human = humanEvents[index]
    assert(Math.abs(event.mediaMs - human.mediaMs) <= 1000, 'Reviewer must be able to locate the shot')
    const patch = { side: human.side, playerId: human.playerId, value: human.value, outcome: human.outcome }
    if (index === 1) {
      update('exclude', event, { reason: 'Exercise exclusion and manual replacement in the preview' })
      const replacement = command('add', {
        eventId: 'reviewer-replacement',
        patch: { ...patch, mediaMs: human.mediaMs, period: event.period,
          clockRemainingMs: event.clockRemainingMs, anchorRefs: event.anchorRefs },
      })
      update('confirm', replacement)
      continue
    }
    if (human.playerId === null) patch.teamOnly = true
    const correctionNeeded = Object.entries(patch).some(([key, value]) => event[key] !== value)
    const reviewed = correctionNeeded || index === 0
      ? update('correct', event, { patch, reason: 'Verified attribution against the synthetic stat book' })
      : event
    update('confirm', reviewed)
  }
  const before = service.readDraft(scorekeeper, scope, runId).boxScore
  assert.equal(service.readOfficial(family, scope), null)
  command('certify', { patch: { coverageReviewed: true } })
  const official = service.readOfficial(family, scope)
  assert.deepEqual(
    Object.fromEntries(official.boxScore.rows.filter(row => row.kind === 'team').map(row => [row.side, row.points])),
    expectedFinalScore,
  )
  const reviewedEvents = service.readEventPage(scorekeeper, scope, runId).events
  return { audit, beforeCertification: before, official, reviewedEvents }
}

async function writeJson(directory, filename, value) {
  await writeFile(join(directory, filename), JSON.stringify(value, null, 2) + '\n')
}

export async function runPreview(output) {
  const book = syntheticStatBook()
  const mediaDirectory = join(output, 'media')
  await mkdir(mediaDirectory, { recursive: true })
  const video = join(mediaDirectory, 'game.mp4')
  const courtVideo = join(mediaDirectory, 'court.mp4')
  await renderSyntheticShotVideo(book.game, courtVideo)
  await renderSyntheticScoreboard(video, { inputVideoPath: courtVideo })
  const { game: fixtureGame } = book
  const host = createPostGamePreviewHost({
    game: { ...fixtureGame, statsSourceId: null,
      sources: fixtureGame.sources.filter(source => source.purpose === 'watch') },
    uploadDirectory: join(output, 'uploads'),
  })
  const run = await processPostGame({
    ...host, actor: scorekeeper, runId: 'lane9-synthetic-preview',
    request: { ...envelope(fixtureGame), expectedGameRevision: fixtureGame.gameRevision,
      ownerTeamId: fixtureGame.homeTeamId, sourceId: fixtureGame.statsSourceId,
      upload: { bytes: await readFile(video), mimeType: 'video/mp4' },
      segment: validateGame(fixtureGame).segment, qualifiedFixedView: true },
    expectedFinalScore: { home: 4, away: 1 }, ocr: { regions: SCOREBOARD_REGIONS },
    shots: syntheticShotVideoOptions(fixtureGame),
  })
  const { game, runId, expectedFinalScore, anchors, draftEvents } = run
  assert(anchors.length > 0, 'OCR must read the attached video')
  const comparison = { game, draftEvents, draftAnchors: anchors,
    humanEvents: book.humanEvents, humanAnchors: syntheticScoreboardTruth(game) }
  const startedReview = performance.now()
  const review = reviewDemo(game, runId, draftEvents, anchors, book.humanEvents)
  const activeReviewMs = performance.now() - startedReview
  const gradingInput = { run, official: review.official, reviewedEvents: review.reviewedEvents,
    activeReviewMs, reference: { basis: 'synthetic_fixture', humanEvents: comparison.humanEvents,
      humanAnchors: comparison.humanAnchors } }
  const grading = gradePostGame(gradingInput)
  const accuracy = grading.reference
  const record = { evidence: 'rendered synthetic basketball video', game, runId, expectedFinalScore,
    anchors, draftEvents, ...review, grading, timingBasis: 'scripted synthetic review',
    accuracy, realFilm: 'Accuracy awaits Calvary game film and stat book.' }
  await writeJson(output, 'review-run.json', run)
  await writeJson(output, 'comparison.json', comparison)
  await writeJson(output, 'accuracy.json', accuracy)
  await writeJson(output, 'graded-review-input.json', gradingInput)
  await writeJson(output, 'graded-review.json', grading)
  await writeJson(output, 'demo-run.json', record)
  console.log(JSON.stringify({ runId, gameId: game.gameId, gameRevision: game.gameRevision,
    anchors: anchors.length, draftEvents: draftEvents.length, reviewActions: review.audit.map(entry => entry.action),
    official: review.official.boxScore.rows.filter(row => row.kind === 'team'), accuracy }, null, 2))
}

await runPreview(process.argv[2])
