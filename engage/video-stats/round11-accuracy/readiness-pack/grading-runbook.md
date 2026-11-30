# Boss Stats Round 6 Calvary grading runbook

Boss Stats is a basketball post-game development preview inside Boss Engage.
[Intake checklist for David](intake-for-david.md).

Use trusted local paths for all Calvary inputs and outputs. Keep the film,
human stat book, credentials, browser exports, and grading outputs out of
Git. Run Node.js 22.13 or newer with FFmpeg, FFprobe, Tesseract with English
recognition data, `curl`, `jq`, and a local browser. Pin and record the verified
pipeline commit. This directory can be opened from the readiness checkout.

```sh
export BOSS_PIPELINE=/absolute/path/to/final-pipeline-checkout
export BOSS_READINESS=/absolute/path/to/readiness-checkout/engage/video-stats/r6-readiness
export BOSS_CASE=/absolute/path/to/private-calvary-case
set -o pipefail
umask 077
mkdir -p "$BOSS_CASE"
git -C "$BOSS_PIPELINE" rev-parse HEAD > "$BOSS_CASE/pipeline-head.txt"
git -C "$BOSS_PIPELINE" status --porcelain
node --version
ffmpeg -version | sed -n '1p'
ffprobe -version | sed -n '1p'
tesseract --list-langs
```

If the working tree contains changes, use a clean checkout at the
remote-verified commit before preparing the draft. Keep the head receipt in
the case directory. Confirm the English language pack appears in the
Tesseract output.

## 1. Attach film and create the original draft

Designate the qualified stats recording and retain the Engage watch source.
Save `operator-config.mjs` in the case directory. Its default export has
these fields.

| Field | Operator input |
| --- | --- |
| `game` | The v1 basketball Engage game record, with scoped identifiers, current revision, teams, division, ruleset, rosters and separate watch source. Use `statsSourceId: null` for an initial attachment. |
| `actor` | A trusted principal with `id` and a `grants` entry scoped to the organization and owning team with permission `scorekeep`. |
| `databasePath`, `uploadDirectory` | Absolute private paths, with the database parent directory created. The game record is seeded only when absent. |
| `request` | `expectedGameRevision`, `ownerTeamId`, a new `sourceId`, `qualifiedFixedView: true`, and `segment: {startMs, endMs}`. Add `upload: {path, mimeType}` for local files or `youtubeUrl` for a completed connected-channel recording. |
| `connectedYouTubeChannel`, `resolveYouTubeMedia` | For YouTube only, the organization's channel ID and an authorized resolver `(videoId, scope) => absoluteLocalPath` for the exact recording. Set `YOUTUBE_DATA_API_KEY` in the trusted process environment for public metadata, or supply `getYouTubeAccessToken(scope)` for an authorized connection. |
| `runId`, `expectedFinalScore` | A unique run ID and official final `{home, away}` scores from the human book. |
| `ocr` | `regions: {period, clock, homeScore, awayScore}` for the four scoreboard crops, calibrated in source-frame pixels as `{x, y, width, height}`, plus optional `sampleMs` and `minConfidence`. Confirm the resolved decoder uses the same sample schedule as the manual anchor transcription. |
| `shots` | One court calibration per basket in detector pixels. Each includes `hoop: {x, y, width}`, nine row-major `floorProjection` coefficients, `releaseOffsetY`, `cornerDepth`, `cornerThree`, `arcThree`, `atRim`, and `halfWidth`. Use consistent court units and the calibrated decoder width, height and frame rate. Use footage-derived observations if available in the pinned pipeline. Never substitute the synthetic fixture's clip-specific observations or infer a player's identity from the book. |

Check alignment against both baskets and inspect the beginning, end, and each
period transition before review. To opt into the pinned pipeline's
footage-derived player observations, use `shots.playerCalibration` with the
court's top pixel row, each team's RGB uniform color, color tolerance,
player component width/height bounds and exact jersey masks. The shape and
pixel scales are specified in `calibrated-players.mjs` and exercised in
`shot-draft.test.mjs`. Verify that Calvary's uniform colors and jersey
masks are usable at the calibrated resolution before enabling the observer.
If they are unusable, record that limitation and let the model abstain.

```sh
node "$BOSS_READINESS/prepare-draft.mjs" "$BOSS_PIPELINE" \
  "$BOSS_CASE/operator-config.mjs" "$BOSS_CASE/run.json" | tee "$BOSS_CASE/prepare.log"
```

Keep `run.json` immutable. The command also exports `run.json.draft.json`
and `run.json.media.json`. The review host verifies the stored upload's
SHA-256 against the run. If the pipeline fails after committing an
attachment, check the current game revision before trying again. Use a new
source ID for any new attachment.

## 2. Record the independent reference

Save `human-stat-book.json` with `basis: "human_stat_book"`,
`humanEvents`, and `humanAnchors`. Transcribe from the independent stat book
aligned to the film. The transcription can use the game's IDs and planned
sampling times. Freeze its content before opening the model draft or review
output.

- Use the attached run's v1 `schemaVersion`, `organizationId`, `gameId`,
  and `sourceId` on every event and anchor. Use absolute recording
  `mediaMs` within the attached segment. Keep identifiers unique within
  each list.
- Each book shot needs `eventId`, a book-specific `runId`,
  `eventRevision: 1`, `mediaMs`, `period`, `clockRemainingMs`, `side`
  (`home` or `away`), `playerId`, `value`, `outcome`,
  `status: "confirmed"`, `origin: "reviewer"`, and
  `confidence: {detection: 1, player: 1, value: 1, outcome: 1}`, with
  `anchorRefs: []` and `flags: []`. Set `playerId: null`,
  `confidence.player: 0`, and `flags: ["team_only"]` for a team-only row.
  Use null for an unobservable clock or period.
- Use the planned OCR sampling schedule for the score-sync reference. Each
  anchor needs `anchorId`, `mediaMs`, positive `period`,
  `clockRemainingMs`, cumulative `homeScore`, cumulative `awayScore`,
  `provenance: "manual"`, and `confidence: 1`. Log unreadable samples and
  document reference coverage. Preserve the source period and final totals
  for manual reconciliation.
- Cross-check the independent ledger by period, then by team, player,
  team-only row and shot category against the stat book totals. Resolve any
  discrepancy in the source material before freezing the reference.

## 3. Review and export

Create a private `review-host.json` in the case directory. Set
`runPath: "run.json"`, `draftBoxScorePath: "run.json.draft.json"`,
and, for uploads, the `mediaPath` value from `run.json.media.json`. Set `principals`
to an array of entries with `username`, `password`, and `actor`. Grant the
reviewer `scorekeep` and `read-certified` for the source's owning team and
organization. The host runs on the local loopback address and keeps the
review in memory.

```sh
node "$BOSS_PIPELINE/engage/video-stats/review-host.mjs" "$BOSS_CASE/review-host.json"
```

Open `http://127.0.0.1:8765/` and authenticate as the owning-team scorekeeper.
In the browser network panel, preserve a local audit of the command request
bodies and results at `/commands`. Keep credentials out of the audit.
Finish the entire media segment, correct values and attribution where the
film supports them, exclude false rows, add misses or makes the draft omitted, and confirm
each retained event. Use team-only for verified team attribution if the
shooter remains ambiguous. Check full-segment coverage and certify only when
the result exactly reconciles with the final score.

Record elapsed **active human review milliseconds** across active sessions,
including film watch time and review actions. Stop the timer for breaks,
technical setup, or interruptions. Sum the active intervals for this game.
Keep the timing evidence and audit trail for the grader. Export the
snapshot and event list before stopping the in-memory host. In another
terminal, from the same case environment, run the following. Supply the
reviewer's username for `BOSS_REVIEW_USER`. Curl prompts for the password.

```sh
BOSS_REVIEW_PATH=$(jq -r '"/api/review/" + (.game.organizationId | @uri)
  + "/" + (.game.gameId | @uri)' "$BOSS_CASE/run.json")
curl --fail --silent --show-error --user "$BOSS_REVIEW_USER" \
  "http://127.0.0.1:8765$BOSS_REVIEW_PATH" > "$BOSS_CASE/certified-state.json"
jq -e '.official | select(.boxScore.state == "official")' \
  "$BOSS_CASE/certified-state.json" > "$BOSS_CASE/confirmed-box-score.json"
jq -e '.events | arrays' "$BOSS_CASE/certified-state.json" \
  > "$BOSS_CASE/reviewed-events.json"
```

Save the audit entries as a JSON array in `reviewer-commands.json`. The
observed active interval total is `BOSS_ACTIVE_REVIEW_MS` in the command
below. Record the interval log used to obtain that total with the case.

```sh
jq -n --argjson ms "$BOSS_ACTIVE_REVIEW_MS" \
  --slurpfile commands "$BOSS_CASE/reviewer-commands.json" \
  '{activeReviewMs: $ms, timingBasis: "active_human_review", commands: $commands[0]}' \
  > "$BOSS_CASE/reviewer-action-log.json"
```

## 4. Grade and apply the pilot gates

Place the official snapshot wrapper in `confirmed-box-score.json`, all
reviewed events including the excluded rows in `reviewed-events.json`,
and the audit and timing metadata in `reviewer-action-log.json`. Preserve
the audit's actual `activeReviewMs` integer and name its `timingBasis`
`active_human_review` after measuring the operator's active intervals.

```sh
node "$BOSS_READINESS/build-grade-input.mjs" real "$BOSS_CASE" \
  "$BOSS_CASE/graded-review-input.json" "$BOSS_CASE/human-stat-book.json"
node "$BOSS_PIPELINE/engage/video-stats/accuracy.mjs" --post-game \
  "$BOSS_CASE/graded-review-input.json" > "$BOSS_CASE/accuracy.json"
jq '{
  attempts: .reference.attempts,
  makes: .reference.makes,
  scoreSync: .reference.scoreSync,
  attribution: .reference.shooterAttribution,
  exactAfterReview: .reference.exactAfterReview,
  activeReviewMs
}' "$BOSS_CASE/accuracy.json"
```

The grader checks that the immutable original run, reviewed event set, and
official snapshot share one game, source and run. It reports event-level
precision, recall and F1 for attempts, makes, and score sync. Pairing is
one-to-one. Attempts and makes match within 500 ms by team side and shot
value, independent of player identity. Score-sync anchors match within
500 ms by period, both cumulative scores, and a 1,000 ms clock tolerance.
When diagnosing a score-sync mismatch, report its period and timecode using
the anchor ledger. The exact check compares aggregate v1 box-score rows for
teams, players, and team-only entries. Calculate certified and independent
book points by period alongside the aggregate comparison.

```sh
jq -n --slurpfile reviewed "$BOSS_CASE/reviewed-events.json" \
  --slurpfile book "$BOSS_CASE/human-stat-book.json" '
  def points_by_side($period):
    [.[] | select(.period == $period and .status == "confirmed" and .outcome == "made")]
    | {home: ([.[] | select(.side == "home") | .value] | add // 0),
       away: ([.[] | select(.side == "away") | .value] | add // 0)};
  $reviewed[0] as $events
  | $book[0].humanEvents as $human
  | [$book[0].humanAnchors[].period,
     (($events[], $human[]) | select(.status == "confirmed" and .outcome == "made") | .period)]
  | unique | map(. as $period
    | {period: $period, certified: ($events | points_by_side($period)),
       independentBook: ($human | points_by_side($period))}
    | . + {equal: (.certified == .independentBook)})' \
  | tee "$BOSS_CASE/period-reconciliation.json"
```

Compare each book subtotal with the source book and its period-end anchors.
Resolve any discrepancy in the book transcription before using the report.
Investigate a null period on a scored event and record any unresolved
timing, score or attribution discrepancy with the evidence.

| Pilot gate | What to measure on arrival | Pass/fail line |
| --- | --- | --- |
| Draft shot-attempt precision and recall | `.reference.attempts` matched count, false positives/negatives, precision and recall | Both precision and recall at least 95% |
| Draft shooter attribution | `.reference.shooterAttribution` identifiable matched count, correct count, accuracy | At least 95% correct on identifiable matched attempts. A missed identity on an identifiable matched attempt counts as incorrect. |
| Exact agreement after review | `.reference.exactAfterReview` and its row differences | Pass if every certified v1 box-score row agrees exactly with the independent book. Report period totals and any discrepancies alongside the row verdict. |
| Median active human review | Per-game `activeReviewMs` and the median over the real pilot cohort | At or below 300,000 ms (5 minutes). State the cohort size. |

A missing denominator or missing human evidence leaves that gate ungraded.
Report raw ratios before rounding and report each game separately. For the
cohort median, pass the paths to all measured real-game `accuracy.json`
files as arguments to this command.

```sh
jq -s 'map(select(.reference.basis == "human_stat_book") | .activeReviewMs)
       | sort | length as $n
       | if $n == 0 then error("No measured human review games")
         else ((.[(($n - 1) / 2 | floor)] + .[($n / 2 | floor)]) / 2) as $ms
         | {games: $n, medianActiveReviewMs: $ms, pass: ($ms <= 300000)}
         end' "$BOSS_CASE/accuracy.json"
```

## Real evidence gate

Real accuracy proof waits on David's Calvary film, independent human stat
book, and timed human review. The [SYNTHETIC-VS-SYNTHETIC dry run](dry-run.md)
exercises the grading path. No other Round 6 handoff waits on these inputs.
