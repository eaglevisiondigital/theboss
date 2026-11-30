const setupForm = document.querySelector('#setup')
const status = document.querySelector('#status')
const mediaTime = document.querySelector('#media-time')
const columns = document.querySelector('#teams')
const template = document.querySelector('#team-template')
const differences = document.querySelector('#differences')
let state
let busy = false

async function api(request) {
  const response = await fetch('state', request)
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

const option = (label, value) => new Option(label, value)

function setControlsBusy(value) {
  busy = value
  for (const button of document.querySelectorAll('button')) button.disabled = value || button.dataset.disabled === 'true'
}

async function send(action) {
  if (busy) return
  const active = document.activeElement
  const scoreButton = active.dataset.score
  const teamPanel = active.closest('.team')?.id
  setControlsBusy(true)
  try {
    state = await api({
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope: state.scope, action, commandId: crypto.randomUUID() }),
    })
    render()
    status.textContent = action.type === 'setup' ? 'Team setup saved.' : 'Scorekeeper entry recorded.'
  } catch (error) {
    status.textContent = error.message.replaceAll('_', ' ')
  } finally {
    setControlsBusy(false)
    if (teamPanel && scoreButton) {
      document.getElementById(teamPanel)?.querySelector('[data-score="' + scoreButton + '"]')?.focus()
    }
  }
}

function sendTimed(action) {
  if (!mediaTime.reportValidity()) return
  send({ ...action, mediaMs: mediaTime.valueAsNumber })
}

function teamColumn(team, designation) {
  const panel = template.content.firstElementChild.cloneNode(true)
  panel.id = 'team-' + designation.toLowerCase()
  panel.setAttribute('aria-label', designation + ' scoring')
  panel.querySelector('[data-field="designation"]').textContent = designation
  panel.querySelector('[data-field="team-name"]').textContent = team.name
  panel.querySelector('[data-field="color"]').textContent = team.color
  panel.querySelector('[data-field="swatch"]').style.backgroundColor = team.color
  panel.querySelector('[data-field="points"]').value = state.totals[team.side]
  const { roster } = state.teams.find(entry => entry.teamId === team.teamId)
  const shooter = panel.querySelector('[name="shooter"]')
  const knownNumbers = roster.players.filter(player => player.jerseyNumber &&
    roster.players.filter(candidate => candidate.jerseyNumber === player.jerseyNumber).length === 1)
  shooter.replaceChildren(option('Unconfirmed', ''), ...knownNumbers.map(player =>
    option('#' + player.jerseyNumber + ' · ' + player.name, player.jerseyNumber)))
  const target = panel.querySelector('[name="target"]')
  const scores = state.effectiveScores.filter(score => score.teamId === team.teamId).toReversed()
  target.replaceChildren(...scores.map(score => option(score.mediaMs + ' ms · ' + score.value + ' pts · ' +
    (score.jerseyNumber === null ? 'Unconfirmed' : '#' + score.jerseyNumber), score.eventId)))
  const teamId = team.teamId
  for (const button of panel.querySelectorAll('[data-score]')) {
    button.addEventListener('click', () => sendTimed({
      type: 'score', teamId, value: Number(button.dataset.score), jerseyNumber: shooter.value,
    }))
  }
  for (const button of panel.querySelectorAll('[data-correction]')) {
    button.dataset.disabled = String(scores.length === 0)
    button.addEventListener('click', () => sendTimed({
      type: 'correction', targetEventId: target.value, direction: button.dataset.correction,
      value: Number(panel.querySelector('[name="value"]').value),
    }))
  }
  const confirm = panel.querySelector('[data-confirm]')
  const updateConfirm = () => {
    confirm.dataset.disabled = String(!shooter.value || !scores.some(score => score.eventId === target.value && score.value > 0))
    confirm.disabled = busy || confirm.dataset.disabled === 'true'
  }
  shooter.addEventListener('change', updateConfirm)
  target.addEventListener('change', updateConfirm)
  confirm.addEventListener('click', () => sendTimed({
    type: 'confirm-shooter', targetEventId: target.value, jerseyNumber: shooter.value,
  }))
  updateConfirm()
  return panel
}

function sideText(record, kind) {
  if (!record) return ''
  if (record.physicalOutcome === 'made' && record.outcome === 'WAVED OFF') {
    return 'Made basket · waved off · 0 draft points'
  }
  const team = state.teams.find(team => team.side === record.side)
  const player = team?.roster.players.find(player => player.playerId === record.playerId)
  return [kind, team?.name ?? 'Unknown team', player ? '#' + player.jerseyNumber : 'Unconfirmed shooter',
    record.value === 'INDETERMINATE' ? 'Indeterminate value' : record.value + ' pts'].join(' · ')
}

function renderDifferences() {
  const open = state.reconciliation.filter(item => item.state !== 'MATCHED')
  differences.replaceChildren(...open.map(({ state, score, draft, reason }) => {
    const row = document.createElement('li')
    const badge = document.createElement('span')
    badge.className = 'event-status'
    badge.dataset.status = 'pending'
    badge.textContent = state
    const detail = document.createElement('span')
    detail.textContent = [sideText(score, 'Scorekeeper'), sideText(draft, 'AI'), reason].filter(Boolean).join(' / ')
    row.append(badge, detail)
    return row
  }))
  document.querySelector('#reconciliation').hidden = !state.setup || open.length === 0
}

function render() {
  const { setup, effectiveScores, segment } = state
  const scoring = document.querySelector('#scoring')
  setupForm.hidden = effectiveScores.length > 0
  mediaTime.min = segment.startMs
  if (segment.endMs !== null) mediaTime.max = segment.endMs
  if (mediaTime.valueAsNumber < segment.startMs) mediaTime.value = segment.startMs
  scoring.hidden = !setup
  document.querySelector('#setup-summary').textContent = setup ?
    'Home · ' + setup.home.name + ' / Guest · ' + setup.guest.name : ''
  if (!setup) return

  columns.replaceChildren(teamColumn(setup.home, 'Home'), teamColumn(setup.guest, 'Guest'))
  renderDifferences()
}

async function refresh() {
  const previous = state
  try {
    if (!busy) {
      const next = await api()
      if (!busy && state === previous) {
        state = next
        if (next.stream.length !== previous.stream.length) {
          render()
          setControlsBusy(false)
        } else if (JSON.stringify(next.reconciliation) !== JSON.stringify(previous.reconciliation)) {
          renderDifferences()
        }
      }
    }
  } catch {
    // Continue displaying the last acknowledged state while the local host reconnects.
  } finally {
    setTimeout(refresh, 1000)
  }
}

setupForm.addEventListener('submit', event => {
  event.preventDefault()
  const form = new FormData(setupForm)
  const choice = side => ({ teamId: form.get(side + 'Team'), color: form.get(side + 'Color') })
  send({ type: 'setup', home: choice('home'), guest: choice('guest') })
})
setupForm.hidden = true
try {
  state = await api()
  for (const [name, side] of [['homeTeam', 'home'], ['guestTeam', 'away']]) {
    const select = setupForm.elements[name]
    select.replaceChildren(...state.teams.map(team => option(team.name, team.teamId)))
    select.value = state.teams.find(team => team.side === side).teamId
  }
  render()
  setControlsBusy(false)
  setTimeout(refresh, 1000)
} catch (error) {
  status.textContent = error.message.replaceAll('_', ' ')
}
