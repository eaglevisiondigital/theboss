#!/usr/bin/env bash
set -euo pipefail

pipeline=$(realpath "$1")
records=$(realpath "$2")
cd "$pipeline"
set -x
git rev-parse HEAD
test -z "$(git status --porcelain)"
scorekeeper=engage/video-stats/round11-scorekeeper
autonomy=engage/video-stats/round11-autonomy
printf '%s  %s\n' 7ee3a8253751caaa9448da8930c6eb76660de32755f5245563d77609904a59f4 "$scorekeeper/synthetic-game.json" | sha256sum --check
printf '%s  %s\n' c1dc776e041fa66b5196c0bcfd07dd85fa04bd8f241ef033a27f1d4b7c3297ce "$autonomy/synthetic-sequence.json" | sha256sum --check
node "$scorekeeper/proof.mjs" > "$records/scorekeeper-synthetic-proof.json"
node "$autonomy/prove.mjs" > "$records/autonomy-synthetic-proof.json"
cmp "$scorekeeper/proof.json" "$records/scorekeeper-synthetic-proof.json"
cmp "$autonomy/proof.json" "$records/autonomy-synthetic-proof.json"
jq -c '{evidence:.classification, scorekeeperAccuracy}' "$records/scorekeeper-synthetic-proof.json"
jq -c '{evidence:"SYNTHETIC", provenance, grade}' "$records/autonomy-synthetic-proof.json"
