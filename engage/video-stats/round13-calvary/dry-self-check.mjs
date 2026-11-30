import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const packagePath = 'engage/video-stats/round13-calvary'
const stats = new URL('../', import.meta.url)
const repo = fileURLToPath(new URL('../../../', import.meta.url))
const entry = new URL('README.md', import.meta.url)
const readme = await readFile(entry, 'utf8')

function run(command, args, options = {}) {
  const { input, expected = 0 } = options
  const result = spawnSync(command, args, { cwd: repo, encoding: 'utf8', input })
  if (result.error) throw result.error
  assert.equal(result.status, expected, [command, ...args, result.stderr].join(' '))
  return result.stdout.trim() || result.stderr.trim()
}

function git(...args) {
  return run('git', args)
}

function checkAnchor(source, fragment, path) {
  if (!fragment) return
  const headings = source.split('\n')
    .filter(line => /^#+ /.test(line))
    .map(line => line.toLowerCase().replace(/^#+ /, '').replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-'))
  assert(headings.includes(fragment), 'Missing heading ' + path + '#' + fragment)
}

async function checkDocumentLinks() {
  for (const [, target] of readme.matchAll(/\]\(([^)]+)\)/g)) {
    const [path, fragment] = target.split('#')
    if (path.startsWith('https://github.com/eaglevisiondigital/theboss/blob/')) {
      const [head, ...pathname] = path.split('/blob/')[1].split('/')
      checkAnchor(git('show', head + ':' + pathname.join('/')), fragment, path)
      console.log('  pinned', head, pathname.join('/'))
    } else {
      const url = new URL(path, entry)
      await access(url)
      if (fragment) checkAnchor(await readFile(url, 'utf8'), fragment, path)
      console.log('  local ', path)
    }
  }
}

function section(title) {
  assert(readme.includes(title), 'Missing package section ' + title)
  console.log(title)
}

console.log('SYNTHETIC structural package check. No film, human review, or grading.')
section('## Readiness confirmation')
for (const filename of ['intake-for-david.md', 'grading-runbook.md', 'dry-run.md', 'README.md']) {
  const path = 'engage/video-stats/round11-accuracy/readiness-pack/' + filename
  const blob = git('rev-parse', '03f6194797e71a4f968718efd91425a83bfa053a:' + path)
  assert(readme.includes(blob), 'Readiness blob changed for ' + filename)
  assert.equal(git('hash-object', path), blob)
  console.log('  readiness', filename, blob)
}

section('## 1. Film intake')
section('## 2. Independent stat book intake')
const framingPath = 'engage/video-stats/round11-autonomy/framing-amendment.md'
const framing = git('show', 'fc8c12b9876b2e750bf62cef0e0003922cbcf6cf:' + framingPath)
  .split('\n').find(line => line.startsWith('> the stats feed'))
const intake = await readFile(new URL('round11-accuracy/readiness-pack/intake-for-david.md', stats), 'utf8')
assert(framing && intake.includes(framing) && readme.includes(framing))
console.log('  same framing quote in amendment, readiness intake, and entry')
console.log('  ' + framing)
const contracts = [
  'engage/video-stats/contracts.mjs',
  'engage/video-stats/box-score.mjs',
]
for (const path of contracts) {
  const frozen = git('rev-parse', 'bbd620f4d197cc66040d37e0eb880a02408990d7:' + path)
  const current = git('rev-parse', 'HEAD:' + path)
  assert.equal(git('hash-object', path), current)
  console.log('  contract', path, 'frozen', frozen, 'runtime', current)
}

section('## 3. Execute the postgame run')
const pilotHead = readme.match(/^PILOT_SHA=([0-9a-f]{40})$/m)?.[1]
assert(pilotHead, 'Missing exact pipeline pin')
assert(readme.includes('BOSS_PILOT_HEAD=' + pilotHead))
const runtime = [
  'accuracy.mjs', 'attach-game-video.mjs', 'autonomy-draft.mjs', 'autonomy-review.mjs',
  'box-score.mjs', 'calibrated-players.mjs', 'contracts.mjs', 'fixture.mjs',
  'imported-events.mjs', 'ingest-adapters.mjs', 'ingest.mjs', 'motion-shutter.mjs', 'post-game.mjs',
  'review-host.mjs',
  'review-preview/connected-review.mjs', 'review-preview/index.html', 'review-preview/review-screen.mjs',
  'review-preview/review.css', 'review.mjs', 'scoreboard-ocr.mjs', 'shooter-track.mjs', 'shot-draft.mjs',
  'shot-video.mjs',
  'stats-source.mjs', 'synthetic.mjs', 'round11-accuracy/readiness-pack/build-grade-input.mjs',
  'round11-accuracy/readiness-pack/prepare-draft.mjs',
]
for (const filename of runtime) {
  const path = 'engage/video-stats/' + filename
  assert.equal(git('hash-object', path), git('rev-parse', pilotHead + ':' + path),
    'Runtime pin mismatches ' + filename)
  if (filename.endsWith('.mjs')) run(process.execPath, ['--check', path])
}
console.log('  matched', runtime.length, 'runtime files against', pilotHead,
  'and checked', runtime.filter(name => name.endsWith('.mjs')).length, 'Node module syntaxes')
console.log('  ' + run(process.execPath, ['--version']))
await import('node:sqlite').then(({ DatabaseSync }) => assert.equal(typeof DatabaseSync, 'function'))
console.log('  node:sqlite DatabaseSync resolved')
for (const [command, option] of [['ffmpeg', '-version'], ['ffprobe', '-version'],
  ['tesseract', '--list-langs'], ['jq', '--version'], ['curl', '--version'], ['chromium', '--version']]) {
  const output = run(command, [option])
  if (command === 'tesseract') assert(output.split('\n').includes('eng'))
  console.log('  ' + (command === 'tesseract' ? 'Tesseract eng available' : output.split('\n')[0]))
}
for (const command of ['bash', 'git', 'realpath', 'head', 'cut', 'grep', 'tee', 'chmod']) {
  console.log('  ' + run('bash', ['-c', 'command -v "$1"', 'command', command]))
}
const readiness = 'engage/video-stats/round11-accuracy/readiness-pack'
console.log('  $ node engage/video-stats/accuracy.mjs --help')
console.log(run(process.execPath, ['engage/video-stats/accuracy.mjs', '--help']))
for (const filename of ['prepare-draft.mjs', 'build-grade-input.mjs']) {
  console.log('  $ node ' + readiness + '/' + filename + '  (argument usage only)')
  const usage = run(process.execPath, [readiness + '/' + filename], { expected: 1 })
  assert(usage.includes('Error: Usage: node ' + filename))
  console.log(usage.slice(usage.indexOf('Error: Usage:'), usage.indexOf('\n    at ')))
}
const archive = {
  run: ['game', 'runId', 'expectedFinalScore', 'draftEvents', 'anchors'],
  'reviewer-action-log': ['activeReviewMs', 'commands', 'fullPlaybackMs', 'timingBasis'],
  'confirmed-box-score': ['boxScore', 'highlights'],
  truth: ['humanEvents', 'humanAnchors'],
  accuracy: ['attempts', 'shooterAttribution', 'exactAfterReview', 'scoreSync'],
}
for (const [filename, required] of Object.entries(archive)) {
  const existing = JSON.parse(await readFile(new URL('round12-e2e/' + filename + '.json', stats), 'utf8'))
  const keys = Object.keys(filename === 'accuracy' ? existing.reference : existing)
  assert(required.every(key => keys.includes(key)), 'Unexpected archival fixture shape ' + filename)
  console.log('  archived SYNTHETIC fixture shape', filename, keys.join(', '))
}

section('## 4. Apply the pilot gates')
const blocks = [...readme.matchAll(/^\x60\x60\x60(bash|js)\n([\s\S]*?)^\x60\x60\x60$/gm)]
assert(blocks.length > 0, 'Missing documented executable blocks')
let filters = 0
const temporary = await mkdtemp(join(tmpdir(), 'boss-stats-calvary-dry-'))
try {
  for (const [, language, content] of blocks) {
    if (language === 'bash') {
      run('bash', ['-n'], { input: content })
      for (const [, filter] of content.matchAll(/(?:^|\$\(|\|\s)jq\b[^']*'([^']+)'/gm)) {
        const names = [...new Set([...filter.matchAll(/\$([a-z][a-zA-Z0-9_]*)/g)].map(match => match[1]))]
        const args = names.flatMap(name => ['--argjson', name, 'null'])
        run('jq', ['-n', ...args, 'if false then (' + filter + ') else empty end'])
        filters++
      }
    } else {
      const file = join(temporary, 'operator-config.mjs')
      const placeholders = {
        'game.json': { gameRevision: 17 },
        'actor.json': { id: 'structural-only' },
        'calibration.json': { sourceId: 'structural-source', runId: 'structural-run' },
      }
      await Promise.all(Object.entries(placeholders).map(([name, data]) =>
        writeFile(join(temporary, name), JSON.stringify(data))))
      await writeFile(file, content)
      run(process.execPath, ['--check', file])
      const { default: config } = await import(pathToFileURL(file))
      assert.equal(config.game.gameRevision, 17)
      assert.equal(config.request.expectedGameRevision, 17)
      assert.equal(config.actor.id, 'structural-only')
      assert.equal(config.request.sourceId, 'structural-source')
      assert.equal(config.runId, 'structural-run')
      console.log('  operator template loaded from the game, actor, and calibration placeholders alone')
    }
  }
} finally {
  await rm(temporary, { recursive: true })
}
assert.equal(blocks.length, 11)
assert.equal(filters, 11)
console.log('  Bash/Node syntax:', blocks.length, 'blocks')
console.log('  jq compilation only:', filters, 'filters')

section('## 5. Close the run')
section('## 6. Game Center and Stats · REAL report form')
await checkDocumentLinks()
if (process.argv[2]) {
  const presentation = await readFile(process.argv[2])
  const sha = createHash('sha256').update(presentation).digest('hex')
  assert.equal(sha, '016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17')
  assert(presentation.includes('Game Center and Stats') && presentation.includes('Team Totals'))
  console.log('  BOSS_Basketball_Simulation.html', sha)
}
console.log('  entry', packagePath + '/README.md')

const { createLocalReviewHost } = await import(new URL('review-host.mjs', stats))
const { game: original, scorekeeper } = await import(new URL('fixture.mjs', stats))
const { deriveBoxScore } = await import(new URL('box-score.mjs', stats))
const game = structuredClone(original)
game.sources.find(source => source.sourceId === game.statsSourceId).kind = 'external_playback'
const runId = 'structural-loopback-only'
const runFixture = { game, runId, expectedFinalScore: { home: 0, away: 0 }, anchors: [], draftEvents: [] }
const draftBoxScore = deriveBoxScore(game, { runId, revision: 1, events: new Map() })
const username = 'structural-dry'
const password = 'loopback-only'
const authorization = 'Basic ' + Buffer.from(username + ':' + password).toString('base64')
const { server, endpoint, entry: screenPath } = await createLocalReviewHost({
  run: runFixture, draftBoxScore, principals: [{ username, password, actor: scorekeeper }],
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const base = 'http://127.0.0.1:' + server.address().port
  const get = path => fetch(base + path, { headers: { authorization }, redirect: 'manual',
    signal: AbortSignal.timeout(5000) })
  const root = await get('/')
  const screen = await get(root.headers.get('location'))
  const state = await get(endpoint)
  const projection = await get('/engage/video-stats/autonomy-review.mjs')
  const html = await screen.text()
  const payload = await state.json()
  assert.equal(root.status, 302)
  assert.equal(new URL(root.headers.get('location'), base).pathname, screenPath)
  assert.equal(screen.status, 200)
  assert.equal(state.status, 200)
  assert.equal(projection.status, 200)
  await projection.text()
  const controls = ['video', 'coverage', 'certify', 'certification-status']
  assert(controls.every(id => html.includes('id="' + id + '"')))
  const keys = Object.keys(payload)
  assert.deepEqual([...keys].sort(), ['game', 'runId', 'expectedFinalScore', 'draft', 'events', 'official', 'media'].sort())
  assert.deepEqual(payload.events, [])
  assert.equal(payload.official, null)
  console.log(JSON.stringify({ scope: 'SYNTHETIC route shape only', root: root.status, entry: screenPath,
    screen: screen.status, state: state.status, projectionAsset: projection.status, regionControls: controls,
    exportedStateKeys: keys, draftEvents: payload.events.length, official: payload.official }))
} finally {
  server.closeAllConnections()
  await new Promise(resolve => server.close(resolve))
}

console.log('PASS. Package steps and interfaces resolve. REAL report remains blank.')
