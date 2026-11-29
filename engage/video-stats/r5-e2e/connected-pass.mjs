import { once } from 'node:events'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const [checkout, output] = process.argv.slice(2).map(path => resolve(path))
const pipeline = name => pathToFileURL(resolve(checkout, 'engage/video-stats', name))
const read = async name => JSON.parse(await readFile(resolve(output, name + '.json'), 'utf8'))
const { createLocalReviewHost } = await import(pipeline('review-host.mjs'))
const run = await read('run')
const draftBoxScore = await read('draft-box-score')
const source = run.game.sources.find(source => source.sourceId === run.game.statsSourceId)
const { server } = await createLocalReviewHost({
  run,
  draftBoxScore,
  mediaPath: resolve(output, 'synthetic-game.mp4'),
  principals: [{
    username: 'synthetic-reviewer',
    password: 'synthetic-preview',
    actor: { id: 'synthetic-reviewer', grants: [{
      organizationId: run.game.organizationId,
      teamId: source.ownerTeamId,
      permissions: ['scorekeep', 'read-certified'],
    }] },
  }],
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const runner = fileURLToPath(new URL('../r4-e2e/review-browser.mjs', import.meta.url))
  const execute = promisify(execFile)
  const { stdout, stderr } = await execute(process.execPath, [
    runner, 'http://127.0.0.1:' + server.address().port, checkout, output,
  ], { env: { ...process.env, BOSS_CONNECTED_REVIEW: '1' } })
  process.stdout.write(stdout)
  process.stderr.write(stderr)
} finally {
  server.close()
}
