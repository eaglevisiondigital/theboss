#!/usr/bin/env bash
set -euo pipefail

# Usage: bash closing-run.sh <pinned pipeline checkout> <new output directory> <R2 renderer checkout>
pipeline=$(realpath "$1")
output=$(realpath -m "$2")
renderer=$(realpath "$3")
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
mkdir "$output"
git -C "$pipeline" rev-parse HEAD
git -C "$renderer" rev-parse HEAD
node --version
ffmpeg -version | sed -n '1p'
ffprobe -version | sed -n '1p'
tesseract --version | sed -n '1p'
"${CHROMIUM_PATH:-/usr/bin/chromium}" --version
printf '%s\n' 'SYNTHETIC media and draft'
BOSS_RUN_ID=r5-full-synthetic node "$here/../r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
node "$here/connected-pass.mjs" "$pipeline" "$output"
node "$here/summarize.mjs" "$output" > "$output/summary.json"
for book in synthetic synthetic-scheduled; do
  args=()
  if [[ "$book" == synthetic-scheduled ]]; then
    args+=("$output/truth.json")
  fi
  gradeInput="$output/$book-input.json"
  node "$here/readiness/build-grade-input.mjs" "$book" "$output" "$gradeInput" "${args[@]}"
  node "$pipeline/engage/video-stats/accuracy.mjs" --post-game "$gradeInput" |
    jq --arg mode "$book" '{evidence:"SYNTHETIC-VS-SYNTHETIC",book:$mode,report:.}' > "$output/$book-grade.json"
done
jq '{evidence,scores,coverage,ocr,unattributedCount:(.unattributed|length),activeReviewMs,draftOnly,certifiedOnly,equivalentReplacements}' "$output/summary.json"
for book in synthetic synthetic-scheduled; do
  jq -c '{evidence,book,attempts:.report.reference.attempts,makes:.report.reference.makes,scoreSync:.report.reference.scoreSync,shooterAttribution:.report.reference.shooterAttribution,exactAfterReview:.report.reference.exactAfterReview}' "$output/$book-grade.json"
done
