#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: bash engage/video-stats/run-preview.sh <new-output-directory>" >&2
  exit 2
fi

repo=$(git rev-parse --show-toplevel)
base=bbd620f4d197cc66040d37e0eb880a02408990d7
output=$1
mkdir -- "$output"
output=$(cd "$output" && pwd)
preview=$(mktemp -d)
trap 'rm -rf -- "$preview"' EXIT
git -C "$repo" archive "$base" | tar -x -C "$preview"

for part in ingest ocr shots review accuracy; do
  branch=codex/engage-ai-stats-phase1-"$part"
  if ! git -C "$repo" rev-parse --verify --quiet "$branch^{commit}" >/dev/null; then
    branch=origin/codex/engage-ai-stats-phase1-"$part"
  fi
  sha=$(git -C "$repo" rev-parse --verify "$branch^{commit}")
  echo "$part $sha" >> "$output/component-commits.txt"
  git -C "$repo" diff --binary "$base" "$sha" | (cd "$preview" && git apply)
done

node --test "$preview"/engage/video-stats/*.test.mjs \
  "$preview"/engage/video-stats/review-preview/*.test.mjs | tee "$output/tests.txt"
node "$preview/engage/video-stats/demo.mjs" "$output"

ui="$output/engage/video-stats"
mkdir -p "$ui"
cp -R "$preview/engage/video-stats/review-preview" "$ui/"
for file in contracts box-score review synthetic fixture; do
  cp "$preview/engage/video-stats/$file.mjs" "$ui/"
done
cp "$preview/engage/video-stats/ui-fixture.v1.json" "$ui/"
