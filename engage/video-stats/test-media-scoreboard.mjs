import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { envelope, validateGame } from './contracts.mjs'
import { game as fixtureGame } from './fixture.mjs'

const run = promisify(execFile)
export const SCOREBOARD_REGIONS = {
  period: { x: 0, y: 0, width: 90, height: 70 },
  clock: { x: 90, y: 0, width: 210, height: 70 },
  homeScore: { x: 300, y: 0, width: 100, height: 70 },
  awayScore: { x: 400, y: 0, width: 100, height: 70 },
}

export function syntheticScoreboardTruth(game = fixtureGame) {
  const source = validateGame(game)
  const samples = []
  for (let index = 0; index <= 10; index++) {
    samples.push({ ...envelope(game), anchorId: `truth-${index}`, sourceId: source.sourceId,
      mediaMs: 1000 + index * 1000, period: 1, clockRemainingMs: 452000 - index * 1000,
      homeScore: index >= 8 ? 4 : index >= 2 ? 2 : 0, awayScore: index >= 6 ? 1 : 0,
      provenance: 'manual', confidence: 1 })
  }
  return samples
}

export async function renderSyntheticScoreboard(videoPath, { inputVideoPath } = {}) {
  const filters = ['drawbox=x=0:y=0:w=500:h=70:c=white:t=fill']
  const samples = syntheticScoreboardTruth()
  const xPositions = [29, 130, 334, 434]
  for (const sample of samples) {
    const seconds = sample.clockRemainingMs / 1000
    const clock = `${Math.floor(seconds / 60)}\\:${String(seconds % 60).padStart(2, '0')}`
    const values = [sample.period, clock, sample.homeScore, sample.awayScore]
    for (const [index, value] of values.entries()) {
      filters.push(`drawtext=font=DejaVu Sans:fontsize=48:fontcolor=black:x=${xPositions[index]}:y=12:` +
        `text='${value}':enable='gte(t,${sample.mediaMs / 1000})*lt(t,${sample.mediaMs / 1000 + 1})'`)
    }
  }
  const input = inputVideoPath ? ['-i', inputVideoPath] : ['-f', 'lavfi', '-i', 'color=black:s=640x360:r=25:d=12']
  await run('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...input, '-map', '0:v:0',
    '-vf', filters.join(','), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-threads', '1', videoPath])
}
