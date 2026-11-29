#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: bash engage/video-stats/run-preview.sh <new-output-directory>" >&2
  exit 2
fi

repo=$(git rev-parse --show-toplevel)
output=$1
mkdir -- "$output"
output=$(cd "$output" && pwd)
src="$repo/engage/video-stats"

git -C "$repo" rev-parse HEAD > "$output/integration-commit.txt"
node --test "$src"/*.test.mjs "$src"/review-preview/*.test.mjs | tee "$output/tests.txt"
node "$src/demo.mjs" "$output"

ui="$output/engage/video-stats"
mkdir -p "$ui"
cp -R "$src/review-preview" "$ui/"
for file in contracts box-score review synthetic fixture imported-events stats-source; do
  cp "$src/$file.mjs" "$ui/"
done
cp "$src/ui-fixture.v1.json" "$ui/"
