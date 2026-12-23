import { readAutonomyReviewPage } from '../autonomy-review.mjs'
import { completeShot } from '../box-score.mjs'
import { envelope, requireCondition, validateGame } from '../contracts.mjs'
import { game as fixtureGame, setup } from '../fixture.mjs'
import { createReviewService } from '../review.mjs'
import { isStoredRecording } from '../stats-source.mjs'
import { connectReview } from './connected-review.mjs'

const byId = id => document.getElementById(id)
const form = byId('edit')
const confirmButton = byId('confirm')
const field = name => form.elements.namedItem(name)
const video = byId('video')
const tableValues = ['FGM', 'FGA', '3PM', '3PA', 'FTM', 'FTA', 'points']
const initial = setup()
const previewActor = { id: 'preview-reviewer' }
const errorMessages = {
  ATTRIBUTION_REVIEW_REQUIRED: 'Provide the team, shot value, outcome, and player or team-only attribution.',
  STATS_MEDIA_NOT_READY: 'Open the attached stats video before certifying.',
  COVERAGE_REVIEW_REQUIRED: 'Review the full video segment before certifying.',
  INVALID_CONTRACT: 'Check the event fields or review run JSON and try again.',
  REVIEW_REQUIRED: 'Confirm or delete all events before certifying.',
  SCORE_MISMATCH: 'Confirmed shots must match the expected final score.',
  STALE_EVENT: 'This event has changed. Review the current event before editing.',
  STATS_MEDIA_DIGEST_MISMATCH: 'Choose the stats video attached to this game.',
  STALE_RUN: 'This run has changed. Review the current draft before editing.',
  TEAM_NOTE_REQUIRED: 'Explain the team-only attribution in the review note.',
}
let run
let events = []
let selectedId = null
let adding = false
let uploadUrl = null
let youtube = null
let youtubeReady = false
let youtubeScript
let youtubeTime = 0
let mediaGeneration = 0
let pendingSeek = null
let mediaReady = false

function makeRun(game, runId, expectedFinalScore, anchors, draftEvents, autonomy) {
  const source = validateGame(game)
  const scope = envelope(game)
  const service = createReviewService({
    canScorekeep: actor => actor === previewActor,
    canReadCertified: actor => actor === previewActor,
  })
  service.startRun(previewActor, game, runId, expectedFinalScore, anchors, draftEvents)
  return { game, scope, runId, source, expectedFinalScore,
    draft: () => service.readDraft(previewActor, scope, runId),
    events: () => readEvents(service, scope, runId, autonomy),
    official: () => service.readOfficial(previewActor, scope),
    command: command => service.command(previewActor, command),
  }
}

function showError(error, target = byId('message')) {
  target.textContent = errorMessages[error.code] ?? error.message
}

async function showCommandError(error, target) {
  showError(error, target)
  if (!run.reload || !['STALE_RUN', 'STALE_EVENT'].includes(error.code)) return
  try {
    await run.reload()
    byId('coverage').checked = false
    refresh()
  } catch (reloadError) {
    showError(reloadError, target)
  }
}

function draft() {
  return run.draft()
}

function readEvents(service, scope, runId, autonomy) {
  const result = []
  let after = null
  do {
    const page = readAutonomyReviewPage({ review: service, actor: previewActor, scope, runId, draft: autonomy,
      page: { limit: 100, after } })
    result.push(...page.events)
    after = page.next
  } while (after)
  return result
}

function clock(mediaMs) {
  const minutes = Math.floor(mediaMs / 60_000)
  const seconds = ((mediaMs % 60_000) / 1000).toFixed(3).padStart(6, '0')
  return minutes + ':' + seconds
}

function displaySide(side) {
  return { home: 'Home', away: 'Away' }[side] ?? 'Unknown team'
}

function playerName(side, playerId) {
  const player = run.game.rosters[side]?.players.find(item => item.playerId === playerId)
  return player ? '#' + player.jerseyNumber + ' ' + player.name : 'Unattributed'
}

function refresh() {
  events = run.events()
  byId('scope').textContent = run.scope.gameId + ' · ' + run.scope.organizationId
  byId('game-score').textContent = 'Expected final • Home ' + run.expectedFinalScore.home +
    ' · Away ' + run.expectedFinalScore.away
  renderEvents()
  renderEditor()
  renderScore()
}

function renderEvents() {
  const pending = events.filter(event => event.status === 'pending').length
  byId('event-summary').textContent = events.length + ' total · ' + pending + ' pending'
  byId('events').replaceChildren(...events.map(event => {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.eventId = event.eventId
    button.setAttribute('aria-current', String(selectedId === event.eventId))
    const timestamp = document.createElement('span')
    timestamp.className = 'timecode'
    timestamp.textContent = clock(event.mediaMs)

    const label = document.createElement('span')
    label.className = 'event-label'
    const value = event.value === 'unknown' ? 'Unknown value' : event.value + ' pt'
    const draftJudgment = event.status === 'pending' && event.origin === 'model' ? event.autonomyReviewLabel : null
    const outcome = draftJudgment ?? ({ made: 'Made', missed: 'Missed' }[event.outcome] ?? 'Unknown outcome')
    label.textContent = value + ' · ' + outcome

    const attribution = document.createElement('span')
    attribution.className = 'event-meta'
    const shooter = event.flags.includes('team_only') ? 'Team only' : playerName(event.side, event.playerId)
    const zeroDraftPoints = draftJudgment && event.outcome === 'unknown' ? ' · 0 draft points' : ''
    attribution.textContent = displaySide(event.side) + ' · ' + shooter + zeroDraftPoints
    label.append(attribution)

    const status = document.createElement('span')
    status.className = 'event-status'
    status.dataset.status = event.status
    status.textContent = { pending: 'Pending', confirmed: 'Confirmed', excluded: 'Deleted' }[event.status]
    button.append(timestamp, label, status)
    button.title = 'Seek to ' + clock(event.mediaMs)
    button.addEventListener('click', () => {
      selectedId = event.eventId
      adding = false
      seek(event.mediaMs)
      byId('message').textContent = ''
      renderSelection()
      renderEditor()
    })
    item.append(button)
    return item
  }))
  markPlaybackEvent()
}

function renderSelection() {
  for (const button of byId('events').querySelectorAll('button')) {
    button.setAttribute('aria-current', String(button.dataset.eventId === selectedId))
  }
}

function fillPlayers(value = '') {
  const players = run.game.rosters[field('side').value]?.players ?? []
  field('playerId').replaceChildren(new Option('Unattributed', ''),
    ...players.map(player => new Option('#' + player.jerseyNumber + ' ' + player.name, player.playerId)))
  field('playerId').value = value
}

function selectedEvent() {
  return events.find(event => event.eventId === selectedId)
}

function renderEditor() {
  const event = selectedEvent()
  const detail = byId('event-detail')
  form.hidden = !adding && !event
  if (form.hidden) {
    confirmButton.hidden = true
    detail.textContent = 'Select a shot to open its video moment.'
    return
  }
  const mediaMs = event?.mediaMs ?? Math.max(run.source.segment.startMs,
    Math.min(run.source.segment.endMs, playbackMs()))
  field('mediaMs').min = run.source.segment.startMs
  field('mediaMs').max = run.source.segment.endMs
  field('mediaMs').value = mediaMs
  field('period').value = event?.period ?? ''
  field('clockRemainingMs').value = event?.clockRemainingMs ?? ''
  field('side').value = event?.side ?? ''
  fillPlayers(event?.playerId ?? '')
  field('value').value = event?.value ?? 'unknown'
  field('outcome').value = event?.outcome ?? 'unknown'
  field('teamOnly').checked = event?.flags.includes('team_only') ?? false
  field('reason').value = ''
  const anchor = draft().anchors.filter(anchor => anchor.mediaMs <= mediaMs)
    .sort((a, b) => b.mediaMs - a.mediaMs)[0]
  const anchorText = anchor ? ' · Scoreboard ' + anchor.homeScore + '–' + anchor.awayScore +
    ' at ' + clock(anchor.mediaMs) + ' (' + Math.round(anchor.confidence * 100) + '% confidence)' : ''
  const confidenceText = event?.origin === 'model'
    ? ' · Detection ' + Math.round(event.confidence.detection * 100) + '%'
    : ''
  detail.textContent = (event ? clock(event.mediaMs) + confidenceText : 'Add a shot at ' + clock(mediaMs)) + anchorText
  byId('save').textContent = adding ? 'Add event' : 'Save correction'
  confirmButton.hidden = adding
  confirmButton.disabled = event?.status !== 'pending'
  byId('exclude').hidden = adding
  byId('exclude').disabled = event?.status === 'excluded'
}

function renderScore() {
  const { boxScore, officialPointer } = draft()
  const snapshot = run.official()
  const isCurrent = officialPointer?.runId === run.runId && officialPointer?.revision === boxScore.revision
  const canDisplayOfficial = isCurrent && snapshot
  const score = canDisplayOfficial ? snapshot.boxScore : boxScore
  let scoreStatus = score.reviewNeeded ? 'Draft · review pending' : 'Draft · ready for certification'
  if (canDisplayOfficial) {
    scoreStatus = 'Official · revision ' + score.revision
  } else if (isCurrent) {
    scoreStatus = 'Draft · certification recorded'
  } else if (snapshot) {
    scoreStatus += ' · last official revision ' + snapshot.boxScore.revision
  }
  byId('box-status').textContent = scoreStatus
  const table = document.createElement('table')
  const header = table.createTHead().insertRow()
  for (const value of ['Team / player', ...tableValues]) {
    const cell = document.createElement('th')
    cell.scope = 'col'
    cell.textContent = value === 'points' ? 'PTS' : value
    header.append(cell)
  }
  const body = table.createTBody()
  for (const row of score.rows) {
    const tr = body.insertRow()
    tr.dataset.kind = row.kind
    const label = document.createElement('th')
    label.scope = 'row'
    label.textContent = row.kind === 'team' ? displaySide(row.side) :
      displaySide(row.side) + ' · ' + playerName(row.side, row.playerId)
    tr.append(label)
    for (const key of tableValues) tr.insertCell().textContent = row[key]
  }
  byId('score-table').replaceChildren(table)
  byId('certify').disabled = Boolean(isCurrent)
}

function send(action, fields = {}) {
  return run.command({
    ...run.scope, runId: run.runId, action, commandId: crypto.randomUUID(),
    expectedRunRevision: draft().boxScore.revision, ...fields,
  })
}

function formPatch() {
  const number = name => field(name).value === '' ? null : Number(field(name).value)
  const value = field('value').value
  return {
    mediaMs: Number(field('mediaMs').value), period: number('period'),
    clockRemainingMs: number('clockRemainingMs'), side: field('side').value || null,
    playerId: field('playerId').value || null, value: value === 'unknown' ? value : Number(value),
    outcome: field('outcome').value, teamOnly: field('teamOnly').checked,
  }
}

async function saveEvent(confirming) {
  const event = selectedEvent()
  const patch = formPatch()
  const reason = field('reason').value.trim()
  if (confirming) {
    requireCondition(event && completeShot(event), 'ATTRIBUTION_REVIEW_REQUIRED')
    const changed = Object.keys(patch).some(key => key === 'teamOnly'
      ? patch[key] !== event.flags.includes('team_only') : patch[key] !== event[key])
    if (changed) throw new Error('Save the correction before confirming.')
    await send('confirm', { eventId: event.eventId, expectedEventRevision: event.eventRevision, ...(reason && { reason }) })
    return 'Event confirmed.'
  }

  requireCondition(!patch.teamOnly || reason, 'TEAM_NOTE_REQUIRED')
  const eventId = event?.eventId ?? crypto.randomUUID()
  await send(adding ? 'add' : 'correct', {
    eventId, ...(event && { expectedEventRevision: event.eventRevision }), patch, ...(reason && { reason }),
  })
  const message = adding ? 'Event added. Confirm when reviewed.' : 'Correction saved. Confirm when reviewed.'
  selectedId = eventId
  adding = false
  return message
}

async function submitReview(confirming) {
  try {
    const message = await saveEvent(confirming)
    refresh()
    if (confirming) byId('events').querySelector('[aria-current="true"]')?.focus({ preventScroll: true })
    byId('message').textContent = message
  } catch (error) {
    await showCommandError(error)
  }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  submitReview(false)
})
confirmButton.addEventListener('click', () => {
  if (form.reportValidity()) submitReview(true)
})

field('side').addEventListener('change', () => fillPlayers())
field('teamOnly').addEventListener('change', () => {
  if (field('teamOnly').checked) field('playerId').value = ''
})
field('playerId').addEventListener('change', () => {
  if (field('playerId').value) field('teamOnly').checked = false
})

byId('add').addEventListener('click', () => {
  adding = true
  selectedId = null
  byId('message').textContent = ''
  renderSelection()
  renderEditor()
  field('mediaMs').focus()
})
byId('exclude').addEventListener('click', async () => {
  const event = selectedEvent()
  const reason = field('reason').value.trim()
  try {
    await send('exclude', { eventId: event.eventId, expectedEventRevision: event.eventRevision, ...(reason && { reason }) })
    refresh()
    byId('message').textContent = 'Event deleted from the box score.'
  } catch (error) {
    await showCommandError(error)
  }
})
byId('certify').addEventListener('click', async () => {
  const target = byId('certification-status')
  try {
    requireCondition(mediaReady, 'STATS_MEDIA_NOT_READY')
    await send('certify', { patch: { coverageReviewed: byId('coverage').checked } })
    refresh()
    target.textContent = 'Official box score certified.'
  } catch (error) {
    await showCommandError(error, target)
  }
})

function markPlaybackEvent() {
  const currentMs = playbackMs()
  // A queued seek does not represent the video's current position.
  if (pendingSeek === null) byId('playhead').textContent = clock(currentMs)
  const active = events.findLast(event => event.mediaMs <= currentMs && event.status !== 'excluded')
  for (const button of byId('events').querySelectorAll('button')) {
    button.classList.toggle('at-playhead', button.dataset.eventId === active?.eventId)
  }
}

function playbackMs() {
  if (pendingSeek !== null) return pendingSeek
  const seconds = (youtubeReady ? youtube.getCurrentTime() : undefined) ?? (video.currentSrc ? video.currentTime : youtubeTime)
  return Math.round(seconds * 1000)
}

function seek(mediaMs) {
  pendingSeek = mediaMs
  const status = byId('playback-status')
  if (youtubeReady) {
    youtube.seekTo(mediaMs / 1000, true)
    youtubeTime = mediaMs / 1000
    pendingSeek = null
  } else if (video.readyState >= 1) {
    if (mediaMs / 1000 > video.duration) {
      status.textContent = 'The selected timestamp is outside this video.'
      return
    }
    video.currentTime = mediaMs / 1000
    pendingSeek = null
  } else {
    status.textContent = 'Open the game video to view the selected timestamp.'
    return
  }
  status.textContent = 'Video time ' + clock(mediaMs)
  markPlaybackEvent()
}

function resetMedia() {
  mediaGeneration++
  mediaReady = false
  byId('coverage').checked = false
  youtube?.destroy()
  youtube = null
  youtubeReady = false
  youtubeTime = 0
  video.removeAttribute('src')
  video.load()
  video.hidden = false
  if (uploadUrl) URL.revokeObjectURL(uploadUrl)
  uploadUrl = null
}

video.addEventListener('loadedmetadata', () => {
  mediaReady = Boolean(uploadUrl) && video.currentSrc === uploadUrl && coversStatsSegment(video.duration)
  seek(pendingSeek ?? run.source.segment.startMs)
})
video.addEventListener('timeupdate', markPlaybackEvent)
video.addEventListener('error', () => {
  mediaReady = false
  byId('coverage').checked = false
  byId('playback-status').textContent = 'This video could not be played. Check its format or URL.'
})
function coversStatsSegment(duration) {
  return Number.isFinite(duration) && Math.round(duration * 1000) >= run.source.segment.endMs
}

async function bindLocalMedia(file, generation) {
  const { digest, provider } = run.source
  requireCondition(isStoredRecording(run.source) && (digest || provider === 'synthetic'),
    'STATS_MEDIA_DIGEST_MISMATCH')
  if (digest) {
    const bytes = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    const actual = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
    requireCondition(actual === digest, 'STATS_MEDIA_DIGEST_MISMATCH')
  }
  if (generation !== mediaGeneration) return
  uploadUrl = URL.createObjectURL(file)
  video.src = uploadUrl
}

byId('media').addEventListener('change', async event => {
  const file = event.target.files[0]
  if (!file) return
  resetMedia()
  const generation = mediaGeneration
  try {
    await bindLocalMedia(file, generation)
  } catch (error) {
    if (generation === mediaGeneration) showError(error, byId('playback-status'))
  }
})

function sameOriginUrl(path) {
  const url = new URL(path, document.location.href)
  if (url.origin !== document.location.origin) throw new Error('Use a preview URL from this server.')
  return url.href
}

function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (youtubeScript) return youtubeScript
  youtubeScript = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    window.onYouTubeIframeAPIReady = () => resolve(window.YT)
    script.onerror = () => {
      youtubeScript = undefined
      reject(new Error('YouTube could not be loaded.'))
    }
    document.head.append(script)
  })
  return youtubeScript
}

async function attachMedia(media) {
  resetMedia()
  const status = byId('playback-status')
  if (media && run.source.provider.toLowerCase() !== 'youtube') {
    const generation = mediaGeneration
    const response = await fetch(sameOriginUrl(media))
    if (!response.ok) throw new Error('The attached media could not be opened.')
    await bindLocalMedia(await response.blob(), generation)
    return
  }
  if (run.source.provider.toLowerCase() !== 'youtube' || !/^[A-Za-z0-9_-]{11}$/.test(run.source.locatorRef)) {
    status.textContent = 'Open the game video file to review timestamps.'
    return
  }
  status.textContent = 'Loading the attached YouTube video.'
  const generation = mediaGeneration
  const api = await loadYouTube()
  if (generation !== mediaGeneration) return
  video.hidden = true
  const frame = document.createElement('div')
  byId('player').append(frame)
  youtube = new api.Player(frame, {
    videoId: run.source.locatorRef,
    playerVars: { playsinline: 1, origin: document.location.origin },
    events: {
      onReady: () => {
        if (generation !== mediaGeneration) return
        youtubeReady = true
        mediaReady = coversStatsSegment(youtube.getDuration())
        seek(pendingSeek ?? run.source.segment.startMs)
      },
      onStateChange: ({ target }) => {
        if (generation !== mediaGeneration || !youtubeReady) return
        mediaReady = coversStatsSegment(target.getDuration())
        if (!mediaReady) byId('coverage').checked = false
      },
      onError: () => {
        if (generation !== mediaGeneration) return
        youtubeReady = false
        mediaReady = false
        byId('coverage').checked = false
        status.textContent = 'The attached YouTube video could not be played.'
      },
    },
  })
}

window.setInterval(() => {
  if (youtube?.getPlayerState?.() === 1) markPlaybackEvent()
}, 250)

async function openRun(input, media = null) {
  const { game, anchors, expectedFinalScore, autonomy } = input
  const draftEvents = autonomy ? autonomy.reviewEvents : input.draftEvents
  requireCondition(Array.isArray(draftEvents) && Array.isArray(anchors) &&
    (!autonomy || Array.isArray(autonomy.events)))
  const runId = input.runId ?? draftEvents[0]?.runId
  run = makeRun(game, runId, expectedFinalScore, anchors, draftEvents, autonomy)
  selectedId = null
  adding = false
  pendingSeek = null
  byId('coverage').checked = false
  byId('certification-status').textContent = ''
  byId('message').textContent = ''
  refresh()
  await attachMedia(media)
}

byId('run-file').addEventListener('change', async event => {
  const file = event.target.files[0]
  if (!file) return
  try {
    await openRun(JSON.parse(await file.text()))
  } catch (error) {
    showError(error)
  }
})

const params = new URLSearchParams(document.location.search)
const workspace = document.querySelector('.workspace')
workspace.inert = true
if (!params.has('connected')) {
  run = makeRun(fixtureGame, initial.runId, { home: 4, away: 1 }, initial.draft().anchors)
  refresh()
  workspace.inert = false
}
try {
  if (params.has('connected')) {
    byId('run-file').parentElement.hidden = true
    byId('media').parentElement.hidden = true
    run = await connectReview(sameOriginUrl(params.get('connected')))
    refresh()
    workspace.inert = false
    await attachMedia(run.media)
  } else if (params.has('run')) {
    const response = await fetch(sameOriginUrl(params.get('run')))
    if (!response.ok) throw new Error('Review run could not be opened.')
    await openRun(await response.json(), params.get('media'))
  } else {
    await attachMedia(params.get('media'))
  }
} catch (error) {
  showError(error, byId('playback-status'))
}
