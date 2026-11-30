const categories = ['FGM', 'FGA', '3PM', '3PA', 'FTM', 'FTA', 'fouls']
const entry = document.querySelector('#entry')
const correction = document.querySelector('#correction')
const targets = document.querySelector('#target')
const status = document.querySelector('#status')
const reason = document.querySelector('#reason')
const endpoint = '/state' + location.search
const sideName = side => side === 'home' ? 'Home' : 'Guest'
let state

function element(tag, text, attributes = {}) {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
  return node
}

function statTable(lines, caption) {
  const wrap = element('div', undefined, { class: 'table-wrap', tabindex: '0', 'aria-label': caption })
  const table = element('table', undefined, { 'aria-label': caption })
  const columns = element('tr')
  for (const word of ['Player', ...categories.slice(0, -1), 'Fouls (optional)']) {
    columns.append(element('th', word, { scope: 'col' }))
  }
  const head = element('thead')
  head.append(columns)
  const body = element('tbody')
  for (const line of lines) {
    const row = element('tr', undefined, { 'data-side': line.side, 'data-jersey': line.jerseyNumber })
    row.append(element('th', '#' + line.jerseyNumber + ' ' + line.name, { scope: 'row' }))
    for (const field of categories) {
      const input = element('input', undefined, {
        type: 'number', min: 0, step: 1, name: field,
        'aria-label': sideName(line.side) + ' jersey ' + line.jerseyNumber + ' ' + field,
      })
      if (field !== 'fouls') input.required = true
      input.value = line[field] ?? (field === 'fouls' ? '' : 0)
      const cell = element('td')
      cell.append(input)
      row.append(cell)
    }
    body.append(row)
  }
  table.append(head, body)
  wrap.append(table)
  return wrap
}

function readLines(form) {
  return [...form.querySelectorAll('[data-jersey]')].map(row => ({
    side: row.dataset.side,
    jerseyNumber: row.dataset.jersey,
    counts: Object.fromEntries([...row.querySelectorAll('input')]
      .filter(input => input.value !== '')
      .map(input => [input.name, input.valueAsNumber])),
  }))
}

async function request(options = {}) {
  const response = await fetch(endpoint, options)
  const body = await response.json()
  if (!response.ok) throw new Error(body.error)
  return body
}

function renderCorrection() {
  const rows = state.record.rows.filter(row => row.kind === 'player')
  const line = rows[Number(targets.value)]
  const name = state.teams.find(team => team.side === line.side).players
    .find(player => player.playerId === line.playerId).name
  document.querySelector('#correction-fields').replaceChildren(statTable([{ ...line, name }], 'Correction stats'))
  return line
}

function render() {
  const record = state.record
  document.querySelector('#scoreboard').replaceChildren(...state.teams.map(team => {
    const block = element('div')
    block.append(element('span', team.name), element('small', sideName(team.side)),
      element('strong', record?.rows.find(row => row.kind === 'team' && row.side === team.side)?.points ?? '–'))
    return block
  }))
  entry.hidden = Boolean(record)
  correction.hidden = !record
  document.querySelector('#history-panel').hidden = !record
  document.querySelector('#season-panel').hidden = !record
  if (!record) {
    document.querySelector('#line-fields').replaceChildren(...state.teams.map(team => {
      const block = element('div')
      const uniqueJerseys = team.players.filter(player => player.jerseyNumber &&
        team.players.filter(rosterPlayer => rosterPlayer.jerseyNumber === player.jerseyNumber).length === 1)
      block.append(element('h3', team.name + ' · ' + sideName(team.side)),
        statTable(uniqueJerseys.map(player => ({ ...player, side: team.side })), team.name + ' stats'))
      if (uniqueJerseys.length !== team.players.length) {
        block.append(element('p', 'Roster numbers must be filled and unique within a team.', { class: 'muted' }))
      }
      return block
    }))
    return
  }
  const lines = record.rows.filter(row => row.kind === 'player')
  targets.replaceChildren(...lines.map((row, index) =>
    element('option', sideName(row.side) + ' #' + row.jerseyNumber, { value: index })))
  reason.value = ''
  renderCorrection()
  document.querySelector('#history').replaceChildren(...record.history.map(audit => {
    const text = audit.type === 'correct'
      ? audit.entryId + ' corrected ' + audit.correctsEntryId + ' · ' + audit.reason
      : audit.entryId + ' recorded the official result'
    return element('li', text + ' · ' + audit.actorRole + ' · ' + audit.provenance)
  }))
  document.querySelector('#season').replaceChildren(...state.season.teams.map(team => {
    const block = element('div')
    const name = state.teams.find(roster => roster.teamId === team.teamId)?.name ?? team.teamId
    block.append(element('strong', name + ' · ' + team.totals.points + ' points'))
    const games = element('ul')
    games.append(...team.byGame.map(game =>
      element('li', game.gameId + ' · ' + game.points + ' points · ' + game.provenance)))
    block.append(games)
    return block
  }))
}

async function write(form, command) {
  const button = form.querySelector('button[type="submit"]')
  button.disabled = true
  try {
    state = await request({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...command, commandId: crypto.randomUUID(), expectedRevision: state.record?.revision ?? 0,
        expectedGameRevision: state.gameRevision, lines: readLines(form),
      }),
    })
    render()
    status.textContent = 'Official result saved · MANUAL ENTRY'
  } catch (error) {
    const messages = {
      INCONSISTENT_STAT_COUNTS: 'Check that makes do not exceed attempts for each shot type.',
      BOTH_TEAM_STAT_LINES_REQUIRED: 'Both teams need at least one valid roster line.',
      STALE_MANUAL_ENTRY_REVISION: 'The record changed. Reload Game Center before editing.',
      STALE_GAME_BINDING: 'The game or roster changed. Reload Game Center before editing.',
    }
    status.textContent = messages[error.message] ?? 'Unable to save the official result. ' + error.message
  } finally {
    button.disabled = false
  }
}

entry.addEventListener('submit', event => {
  event.preventDefault()
  write(entry, { type: 'submit' })
})
targets.addEventListener('change', renderCorrection)
correction.addEventListener('submit', event => {
  event.preventDefault()
  const line = state.record.rows.filter(row => row.kind === 'player')[Number(targets.value)]
  write(correction, { type: 'correct', targetEntryId: line.entryId, reason: reason.value })
})

try {
  state = await request()
  render()
} catch (error) {
  status.textContent = 'Manual entry unavailable. ' + error.message
}
