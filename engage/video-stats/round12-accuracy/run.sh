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
export PLAYWRIGHT_MODULE=${PLAYWRIGHT_MODULE:-/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs}

test_status=0
(
  printf '%s\n' 'SYNTHETIC integrated suite and accuracy inventory'
  set -x
  cd "$pipeline"
  node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
) 2>&1 | tee "$records/tests.txt" || test_status=$?
printf 'Integrated test command exit status %s\n' "$test_status" | tee -a "$records/tests.txt"

(
  set -x
  git -C "$pipeline" rev-parse HEAD
  git -C "$harness" rev-parse HEAD
  git -C "$renderer" rev-parse HEAD
  test -z "$(git -C "$pipeline" status --porcelain)"
  test "$(git -C "$harness" rev-parse HEAD)" = aee5b772bdb780616edf9667f46665ae9377a134
  test "$(git -C "$renderer" rev-parse HEAD)" = 801ba28d769585baf8fa7e861cad9b3d9b1cbc58
  test -z "$(git -C "$harness" status --porcelain)"
  test -z "$(git -C "$renderer" status --porcelain)"
  node --version
  ffmpeg -version | sed -n '1p'
  ffprobe -version | sed -n '1p'
  tesseract --version | sed -n '1p'
  chromium --version
  mkdir "$run"
  printf '%s\n' 'SYNTHETIC byte-identical fixture regeneration, draft, and browser review'
  BOSS_RUN_ID=r12-accuracy-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$run" "$renderer"
  sha256sum "$run/synthetic-game.mp4"
  echo "deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd  $run/synthetic-game.mp4" | sha256sum --check
  stat -c '%s bytes' "$run/synthetic-game.mp4"
  node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$run"
  node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$run" > "$run/summary.json"
) 2>&1 | tee "$records/replay.txt"

(
  set -x
  printf '%s  %s\n' afc56bac701c61c109025072b34ff7e2cd76866835b00ae64691e80898f258f6 "$reference/truth.json" | sha256sum --check
  sha256sum "$reference/truth.json" "$reference/reviewed-events.json" \
    "$reference/confirmed-box-score.json" "$run/truth.json"
  for mode in synthetic synthetic-scheduled synthetic-authored; do
    schedule=()
    if [[ "$mode" == synthetic-scheduled ]]; then
      schedule+=("$reference/truth.json")
    fi
    if [[ "$mode" == synthetic-authored ]]; then
      jq '{reference: (. + {basis: "synthetic_fixture"})}' \
        "$reference/truth.json" > "$run/reference-$mode.json"
    else
      node "$builder" "$mode" "$reference" "$run/reference-$mode.json" "${schedule[@]}"
    fi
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

(
  set -x
  jq -n --slurpfile reference "$run/reference-synthetic-authored.json" \
    --slurpfile reviewed "$run/reviewed-events.json" '
    def period_totals:
      map(select(.status == "confirmed" and .outcome == "made")) | group_by(.period)
      | map({period: .[0].period,
             home: (map(select(.side == "home") | .value) | add // 0),
             away: (map(select(.side == "away") | .value) | add // 0)});
    {evidence: "SYNTHETIC",
     authoredBook: ($reference[0].reference.humanEvents | period_totals),
     certified: ($reviewed[0] | period_totals)}
    | . + {exact: (.authoredBook == .certified)}'
) 2>&1 | tee "$records/periods.txt"

exit "$test_status"
