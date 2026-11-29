#!/usr/bin/env bash
set -euo pipefail
pipeline=$(realpath "$1")
harness=$(realpath "$2")
renderer=$(realpath "$3")
records=$(realpath "$4")
reference=$(realpath "$5")
run=$(realpath -m "$6")
builder="$harness/engage/video-stats/r5-e2e/readiness/build-grade-input.mjs"
grader="$pipeline/engage/video-stats/accuracy.mjs"
export PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright/index.mjs

(
  set -x
  cd "$pipeline"
  node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
) 2>&1 | tee "$records/tests.txt"

(
  set -x
  git -C "$pipeline" rev-parse HEAD
  git -C "$harness" rev-parse HEAD
  git -C "$renderer" rev-parse HEAD
  git -C "$pipeline" status --short --untracked-files=no
  mkdir "$run"
  BOSS_RUN_ID=r6-accuracy-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$run" "$renderer"
  sha256sum "$run/synthetic-game.mp4"
  stat -c '%s bytes' "$run/synthetic-game.mp4"
  node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$run"
  node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$run" > "$run/summary.json"
) 2>&1 | tee "$records/replay.txt"

(
  set -x
  for mode in synthetic synthetic-scheduled; do
    schedule=()
    if [[ "$mode" == synthetic-scheduled ]]; then
      schedule+=("$reference/truth.json")
    fi
    node "$builder" "$mode" "$reference" "$run/reference-$mode.json" "${schedule[@]}"
    jq --slurpfile comparison "$run/reference-$mode.json" --slurpfile official "$run/confirmed-box-score.json" \
      --slurpfile reviewed "$run/reviewed-events.json" --slurpfile timing "$run/reviewer-action-log.json" \
      '{run:., official:$official[0], reviewedEvents:$reviewed[0], activeReviewMs:$timing[0].activeReviewMs,
        reference:$comparison[0].reference}' "$run/run.json" > "$run/$mode-input.json"
    node "$grader" --post-game "$run/$mode-input.json" |
      jq --arg book "$mode" '{evidence:"SYNTHETIC", book:$book, report:.}' > "$records/$mode-grade.json"
    jq -c '{evidence,book,activeReviewMs:.report.activeReviewMs,reference:(.report.reference |
      {attempts,makes,scoreSync,shooterAttribution,exactAfterReview})}' "$records/$mode-grade.json"
  done
  jq -c '{evidence:"SYNTHETIC", activeReviewMs, timingBasis, fullPlaybackMs, commands:(.commands|length)}' "$run/reviewer-action-log.json"
  jq -c '{evidence,scores,coverage,ocr,activeReviewMs}' "$run/summary.json"
) 2>&1 | tee "$records/grading.txt"
