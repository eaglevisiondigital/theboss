import { validateImportedEvent } from './imported-events.mjs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { envelope, requireCondition, validateAnchor, validateGame } from './contracts.mjs'

const run = promisify(execFile)
const fields = ['period', 'clock', 'homeScore', 'awayScore']
const milliseconds = value => Number.isSafeInteger(value) && value >= 0

function readTsv(tsv, field) {
  const words = tsv.split(/\r?\n/).map(line => line.split('\t'))
    .filter(row => row[0] === '5' && row[11]?.trim())
  if (words.length === 0) return null
  const value = words.map(row => row[11].trim()).join('')
  const confidence = Math.min(...words.map(row => Number(row[10]) / 100))
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) return null

  if (field === 'clock') {
    const countdown = /^(\d{1,2}):([0-5]\d)(?:\.(\d{1,3}))?$/.exec(value)
    const finalSeconds = /^([0-5]?\d)\.(\d{1,3})$/.exec(value)
    if (countdown) {
      const [, minutes, seconds, fraction = ''] = countdown
      return { value: (+minutes * 60 + +seconds) * 1000 + +fraction.padEnd(3, '0'), confidence }
    }
    if (finalSeconds) {
      const [, seconds, fraction] = finalSeconds
      return { value: +seconds * 1000 + +fraction.padEnd(3, '0'), confidence }
    }
    return null
  }

  if (!/^\d{1,3}$/.test(value) || (field === 'period' && +value === 0)) return null
  return { value: +value, confidence }
}

async function readField(frame, field, rectangle) {
  const { x, y, width, height } = rectangle
  const { stdout: image } = await run('ffmpeg', ['-nostdin', '-v', 'error', '-threads', '1',
    '-i', frame, '-vf', `crop=${width}:${height}:${x}:${y},format=gray`,
    '-frames:v', '1', '-c:v', 'pgm', '-f', 'image2pipe', 'pipe:1'], { encoding: 'buffer' })
  const { stdout } = await new Promise((resolve, reject) => {
    const child = execFile('tesseract', ['stdin', 'stdout', '--psm', '7', '-c',
      'tessedit_char_whitelist=0123456789' + (field === 'clock' ? ':.' : ''), 'tsv'],
    { env: { ...process.env, OMP_THREAD_LIMIT: '1' } },
    (error, stdout) => error ? reject(error) : resolve({ stdout }))
    child.stdin.on('error', reject)
    child.stdin.end(image)
  })
  return readTsv(stdout, field)
}

// The ingest host resolves the source to a local media file and supplies its scoreboard layout.
export async function readScoreboardAnchors(game, { videoPath, regions, sampleMs = 1000, minConfidence = 0.2 }) {
  const source = validateGame(game)
  requireCondition(typeof videoPath === 'string' && videoPath.length > 0 &&
    milliseconds(sampleMs) && sampleMs >= 200 && Number.isFinite(minConfidence) &&
    minConfidence >= 0 && minConfidence <= 1,
  'INVALID_OCR_OPTIONS')
  for (const field of fields) {
    const { x, y, width, height } = regions?.[field] ?? {}
    requireCondition([x, y, width, height].every(milliseconds) && width > 0 && height > 0,
      'INVALID_SCOREBOARD_REGION')
  }

  const localPath = resolve(videoPath)
  const dimensions = await run('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file',
    '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', '-i', localPath])
  const stream = JSON.parse(dimensions.stdout).streams[0]
  requireCondition(stream && fields.every(field => {
    const { x, y, width, height } = regions[field]
    return x + width <= stream.width && y + height <= stream.height
  }), 'INVALID_SCOREBOARD_REGION')

  const anchors = []
  const { startMs, endMs } = source.segment
  const directory = await mkdtemp(join(tmpdir(), 'engage-scoreboard-'))
  const frame = join(directory, 'frame.png')
  try {
    for (let targetMs = startMs; targetMs <= endMs; targetMs += sampleMs) {
      const { stderr } = await run('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'info',
        '-copyts', '-start_at_zero', '-ss', String(targetMs / 1000), '-threads', '1',
        '-protocol_whitelist', 'file', '-i', localPath, '-map', '0:v:0', '-vf', 'showinfo', '-frames:v', '1', '-pix_fmt', 'gray', '-threads', '1',
        '-y', frame])
      const timestamp = /\bn:\s*0\s+pts:\s*-?\d+\s+pts_time:\s*([\d.eE+-]+)/.exec(stderr)
      const mediaMs = timestamp ? Math.round(Number(timestamp[1]) * 1000) : NaN
      if (!milliseconds(mediaMs) || mediaMs < targetMs || mediaMs > endMs || anchors.at(-1)?.mediaMs === mediaMs) continue

      const reads = await Promise.all(fields.map(field => readField(frame, field, regions[field])))
      if (reads.some(read => !read)) continue
      const confidence = Math.min(...reads.map(read => read.confidence))
      if (confidence < minConfidence) continue
      const [period, clockRemainingMs, homeScore, awayScore] = reads.map(read => read.value)
      const anchor = { ...envelope(game), anchorId: `ocr-${mediaMs}`, sourceId: source.sourceId,
        mediaMs, period, clockRemainingMs, homeScore, awayScore, provenance: 'ocr', confidence }
      validateAnchor(anchor, source)
      anchors.push(anchor)
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
  return anchors
}

export function syncEventsToScoreboard(game, events, anchors, { maxGapMs = 2500 } = {}) {
  const source = validateGame(game)
  const scope = envelope(game)
  const belongsToGame = item => item.gameId === scope.gameId && item.organizationId === scope.organizationId
  requireCondition(Array.isArray(events) && Array.isArray(anchors) && milliseconds(maxGapMs))
  const anchorIds = new Set()
  for (const anchor of anchors) {
    validateAnchor(anchor, source)
    requireCondition(belongsToGame(anchor) && !anchorIds.has(anchor.anchorId))
    anchorIds.add(anchor.anchorId)
  }
  const ordered = [...anchors].sort((a, b) => a.mediaMs - b.mediaMs || b.confidence - a.confidence)
  return events.map(event => {
    validateImportedEvent(event, game, source)
    requireCondition(belongsToGame(event))
    if (event.status !== 'pending' || event.period !== null || event.clockRemainingMs !== null) return event
    const firstAtOrAfter = ordered.findIndex(anchor => anchor.mediaMs >= event.mediaMs)
    const after = ordered[firstAtOrAfter]
    if (after?.mediaMs === event.mediaMs) {
      return { ...event, period: after.period, clockRemainingMs: after.clockRemainingMs,
        anchorRefs: [...new Set([...event.anchorRefs, after.anchorId])] }
    }
    const before = ordered[firstAtOrAfter - 1]
    if (!before || !after || before.period !== after.period) return event
    const gap = after.mediaMs - before.mediaMs
    const clockDelta = before.clockRemainingMs - after.clockRemainingMs
    // Only infer a clock during a detected pause or a countdown at normal speed.
    if (gap > maxGapMs || clockDelta < 0 || (clockDelta !== 0 && Math.abs(clockDelta - gap) > 250)) return event
    const clockRemainingMs = before.clockRemainingMs -
      Math.round(clockDelta * (event.mediaMs - before.mediaMs) / gap)
    return { ...event, period: before.period, clockRemainingMs,
      anchorRefs: [...new Set([...event.anchorRefs, before.anchorId, after.anchorId])] }
  })
}
