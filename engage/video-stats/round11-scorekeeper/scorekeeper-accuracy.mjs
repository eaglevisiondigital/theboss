import { requireCondition } from '../contracts.mjs'

export function gradeScorekeeperLabels({ labels, reconciliation }) {
  const latest = new Map()
  for (const label of labels) {
    if (label.scoreEventId) latest.set(label.scoreEventId, label)
  }
  const confirmed = [...latest.values()].filter(label =>
    label.source === 'scorekeeper-confirmed' && label.currentValue > 0 && label.playerId !== null)
  const confirmedIds = new Set(confirmed.map(label => label.scoreEventId))
  const pairs = reconciliation.filter(item => item.score && item.draft && confirmedIds.has(item.score.eventId))
  let valueCorrect = 0
  let attributionCorrect = 0
  for (const { score, draft } of pairs) {
    const label = latest.get(score.eventId)
    requireCondition(label.currentValue === score.value && label.playerId === score.playerId,
      'SCOREKEEPER_LABEL_MISMATCH')
    valueCorrect += Number(label.currentValue === draft.value)
    attributionCorrect += Number(label.playerId === draft.playerId && label.side === draft.side)
  }
  return {
    basis: 'scorekeeper-confirmed',
    labelCount: labels.length,
    confirmedScores: confirmed.length,
    pairedConfirmedScores: pairs.length,
    unpairedConfirmedScores: confirmed.length - pairs.length,
    shotValue: { correct: valueCorrect, compared: pairs.length },
    shooterAttribution: { correct: attributionCorrect, compared: pairs.length },
  }
}
