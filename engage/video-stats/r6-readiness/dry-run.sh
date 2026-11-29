#!/usr/bin/env bash
set -euo pipefail

# Usage: bash dry-run.sh <pipeline checkout> <new output dir> <R5 harness checkout> <R2 renderer checkout>
pipeline=$(realpath "$1")
output=$(realpath -m "$2")
harness=$(realpath "$3")
renderer=$(realpath "$4")
readiness=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
harness_dir="$harness/engage/video-stats"
expected_media=deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd

test "$(git -C "$harness" rev-parse HEAD)" = aee5b772bdb780616edf9667f46665ae9377a134
test "$(git -C "$renderer" rev-parse HEAD)" = 801ba28d769585baf8fa7e861cad9b3d9b1cbc58
test -z "$(git -C "$pipeline" status --porcelain)"
umask 077
mkdir "$output"

printf '%s\n' 'SYNTHETIC-VS-SYNTHETIC grading dry run'
set -x
git -C "$pipeline" rev-parse HEAD
git -C "$harness" rev-parse HEAD
git -C "$renderer" rev-parse HEAD
node --version
ffmpeg -version | sed -n '1p'
ffprobe -version | sed -n '1p'
tesseract --version | sed -n '1p'
"${CHROMIUM_PATH:-/usr/bin/chromium}" --version

node "$harness_dir/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
printf '%s  %s\n' "$expected_media" "$output/synthetic-game.mp4" | sha256sum --check
node "$harness_dir/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
for mode in synthetic synthetic-scheduled; do
  book_args=()
  if [[ "$mode" == synthetic-scheduled ]]; then
    book_args+=("$output/truth.json")
  fi
  input="$output/$mode-input.json"
  grade="$output/$mode-grade.json"
  node "$readiness/build-grade-input.mjs" "$mode" "$output" "$input" "${book_args[@]}"
  node "$pipeline/engage/video-stats/accuracy.mjs" --post-game "$input" |
    jq --arg book "$mode" '{evidence:"SYNTHETIC-VS-SYNTHETIC",book:$book,report:.}' > "$grade"
  jq -c '{evidence, book, attempts:.report.reference.attempts,
    makes:.report.reference.makes, scoreSync:.report.reference.scoreSync,
    shooterAttribution:.report.reference.shooterAttribution,
    exactAfterReview:.report.reference.exactAfterReview, activeReviewMs:.report.activeReviewMs}' "$grade"
done
