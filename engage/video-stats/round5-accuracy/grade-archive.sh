#!/usr/bin/env bash
set -euo pipefail

pipeline=$(realpath "$1")
harness=$(realpath "$2")
artifacts=$(realpath "$3")
archived="$pipeline/engage/video-stats/r4-e2e/records"
builder="$harness/engage/video-stats/r5-e2e/readiness/build-grade-input.mjs"
grader="$pipeline/engage/video-stats/accuracy.mjs"

for book in synthetic synthetic-scheduled; do
  args=()
  if [[ "$book" == synthetic-scheduled ]]; then
    args+=("$archived/truth.json")
  fi
  archived_input="$artifacts/archive-$book-input.json"
  grade_input="$artifacts/archive-$book-grade-input.json"
  grade_output="$artifacts/archive-$book-grade.json"
  node "$builder" "$book" "$archived" "$archived_input" "${args[@]}"
  jq --slurpfile archive "$archived_input" '.reference = $archive[0].reference' \
    "$artifacts/$book-input.json" > "$grade_input"
  node "$grader" --post-game "$grade_input" |
    jq --arg book "$book" \
      '{evidence: "SYNTHETIC", referenceBook: $book, referenceArchive: "4821675f2ae790d37f8b9529b69bd5310990885f", report: .}' > "$grade_output"
  jq -c '{evidence, referenceBook, activeReviewMs: .report.activeReviewMs, references: (.report.reference |
    {attempts, makes, scoreSync, shooterAttribution, exactAfterReview})}' "$grade_output"
done

periods='map(select(.status == "confirmed" and .outcome == "made")) | group_by(.period)
  | map({period: .[0].period, home: (map(select(.side == "home") | .value) | add // 0),
    away: (map(select(.side == "away") | .value) | add // 0)})'
jq --slurpfile archive "$artifacts/archive-synthetic-input.json" --slurpfile candidate "$artifacts/reviewed-events.json" \
  -nc "{evidence: \"SYNTHETIC\", reference: (\$archive[0].reference.humanEvents | $periods),
    certified: (\$candidate[0] | $periods)}"
