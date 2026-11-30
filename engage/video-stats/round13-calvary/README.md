# Boss Stats · Calvary postgame acceptance package

**Trigger.** Execute when both a Calvary Christian basketball game film that passes §1 and the independent Calvary stat book for the same game that passes §2 have arrived. **David and Calvary own these inputs** and David provides the owning-team human scorekeeper for the timed review. Game metadata, both rosters and the existing separate watch-source record accompany or are retrieved for the incoming game during intake. Repeat intake per game and grade only the admitted games.

Boss Stats is a basketball development preview and a planned Boss Engage add-on. It ships when ready on its own schedule. This single entry contains the local postgame-upload procedure and report. Accepted inputs can proceed through it immediately, with the timed human review as a run step. Real accuracy remains **0/7, UNPROVEN** pending execution. This package records no real-game measurements.

## Readiness confirmation

The source is `codex/engage-ai-stats-r6-readiness` at `aec8d64a1e8d0775b54094e0b4d671a3f03aae1a`. The R11 reissue is commit `03f6194797e71a4f968718efd91425a83bfa053a` on `codex/engage-ai-stats-r11-accuracy` at `af4f82c6a160ab22b8c652e69eece8d3a370ac02`. R12 reconfirmed it on `codex/engage-ai-stats-r12-accuracy` at `0abf3ef62f64b06db093157f03bf31b8fd472b80`. [R12 confirmation](../round12-accuracy/readiness.md) · [R13-1 establishment](https://github.com/eaglevisiondigital/theboss/blob/35b7849a83f381bfb3419f46cc5ff688c3573549/engage/video-stats/round13-autopsy/README.md#synthetic-accuracy-verdict-and-readiness-as-issued)

| Part | Status on the committed R11 reissue | Pilot thresholds used |
| --- | --- | --- |
| Amended game, film and book intake | **PRESENT AND COMMITTED**, blob `b7c47ffef24fff687223720d427687d3ec25e1b7`. [Intake](../round11-accuracy/readiness-pack/intake-for-david.md) | Attempts precision and recall ≥95%, identifiable matched shooter attribution ≥95%, exact agreement after review. |
| Grading runbook | **PRESENT AND COMMITTED**, blob `170826bade18f082df2a305b6f387debf4c331d4`. [Runbook](../round11-accuracy/readiness-pack/grading-runbook.md) | All four measures below. This entry uses the same graders and takes the certification target from the film independently of the book. |
| Timed review | **PRESENT AND COMMITTED**, timing method in the intake and export in the grading runbook at the two blobs above. [Intake](../round11-accuracy/readiness-pack/intake-for-david.md#timed-human-review) · [Export](../round11-accuracy/readiness-pack/grading-runbook.md#3-review-and-export) | Median active human review ≤300,000 ms. |
| Archived dry run | **PRESENT AND COMMITTED**, blob `ed61293ab9d16442e392ca3bdf63e382f42282e5`. [SYNTHETIC-VS-SYNTHETIC record](../round11-accuracy/readiness-pack/dry-run.md) | Traces all four measures using synthetic data. |
| Inherited pack index | **NOT FINAL**, blob `95002ab0a27e320635c19b21158ddb541fad18f7` omits the four inline gate lines. This entry supplies the replacement index and the gate table. [Historical index](../round11-accuracy/readiness-pack/README.md) | **Attempts precision and recall each ≥95%. Identifiable matched shooter attribution ≥95%. Exact agreement after review. Median active human review ≤5 minutes.** |

This entry adds explicit pass/fail intake, book-blind draft configuration, executable grading with denominators, and a single Game Center report form. The inherited pack is preserved at its verified blobs. Use the commands in this entry for this acceptance run.

## 1. Film intake

Record each result in §6 before starting. Refer to film and any images only by filename and count in the intake and reporting records. Keep originals, working state and exports in the private case directory out of Git. Record observations by elapsed timecode, period and game ID.

| Check | PASS | FAIL and consequence |
| --- | --- | --- |
| Game | A Calvary Christian basketball game, verified against the Engage game record and the book’s game identity. | Stop this game. Resolve the game identity or use the matching game’s materials. |
| Stats-feed view | Fixed, elevated and wide. Both baskets, relevant court lines and all ten players remain in frame throughout play. | Record the exact deviation and spans. A moving, zooming, tracking or broadcast view, or material loss of player/court coverage, fails intake. Use the qualified stats recording. |
| Scorer’s table | The reporting area is in frame and counted/waved-off gestures to the table are readable when visible. | Record which area or scoring signals are outside the framing and when. The framing check fails if the reporting area is excluded or captured scoring gestures are materially unreadable. Absence of a foul report or a readable foul number is an optional observation and leaves the check unaffected. |
| Game identity and configuration | Obtain the existing v1 basketball record with organization ID, game ID, home and guest team IDs, division, ruleset, game revision, and the separate family watch-source record already configured for that game. Identify the owning team and resolve its authorized scorekeeper. | Stop for missing or mismatched game metadata, a missing watch-source record, a colliding watch/stats source or no owning-team scorekeeper. Record which field/access is missing. |
| Game span and readable scores | Confirm a continuous opening-tip-to-final-horn segment, including overtime, inside the decoded recording. Record start/end in whole milliseconds and the film’s final Home and Guest scores with their observation time. Check the scoreboard crops for period, clock, Home and Guest against the covered periods. | Stop for a missing game span, unreadable final score, or unsupported scoreboard framing. Name the exact gaps or fields. The certified-review contract requires a concrete final score. |
| Roster identity | Both teams’ Engage rosters have player ID, name and jersey string. Record declared jersey colors, duplicate numbers, apparent jersey changes and unresolved identities. Preserve distinct `0` and `00`. | Stop if either roster is absent or the team/jersey mapping needed for book intake is unavailable. Log ambiguous individual observations as team-only when the team is established. |
| Local postgame delivery | One unmodified local MP4, WebM, or QuickTime MOV, with a supported video track, probeable duration and playback from the same bytes in the selected local browser. | Record unplayable or inaccessible delivery as an intake failure. Obtain a playable copy from the delivery owner. A URL alone is insufficient for this postgame upload path. |

**David-supplied framing amendment.**

> the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.

[Committed framing amendment](https://github.com/eaglevisiondigital/theboss/blob/fc8c12b9876b2e750bf62cef0e0003922cbcf6cf/engage/video-stats/round11-autonomy/framing-amendment.md) · [Incorporated intake](../round11-accuracy/readiness-pack/intake-for-david.md#game-and-film)

## 2. Independent stat book intake

1. Establish that the bookkeeper kept Calvary’s own basketball book for the same game independently of Boss Stats and the video run. Record the bookkeeper’s format in words and, for files, filename and count. If the origin, independence or game match cannot be established, intake is **FAIL**. Mandatory book coverage must be established before anyone grading it sees the draft. Keep the book away from draft configuration and the human reviewer through certification.
2. Inventory the columns and rows in the received book using §6. Required shooting coverage is the complete set of official attempts and outcomes for both teams, with value (free throw, two, three), team and identifiable player or explicit team-only designation. Check Home, Guest, player and team-only rows for FGM/FGA, 3PM/3PA, FTM/FTA and points, and record team period and final totals. Separate threes from overall field goals by subtraction for any reported two-point subtotals. Record valid zero rows as zeros. A source-supported arithmetic derivation is allowed and its source columns and formula must be listed. Blank and unknown fields require their own inventory entry.
3. Prepare a timestamped ledger from the independent attempt record and totals. Use film only to align each already-recorded attempt to an absolute release time and fill independently observed time/score anchors. Keep timecode alignment and anchor provenance separate from facts in the book. A scoring-only book or aggregates alone cannot establish event matching. Never reconstruct missing attempts or grading truth from the draft or its corrections. Intake is **FAIL** if a required shooting category, book shot facts, time alignment, reported period/final totals or independent ledger cannot be established. List the unavailable measurement and which gate it would prevent. Record team-only attempts without a player. If every eligible match lacks identifiable reference players, attribution remains unmeasured as specified below.
4. Name every unavailable category in the pre-run inventory and the gate or optional diagnostic it affects. A missing required shooting category fails intake. Record the optional categories excluded before running. Fouls are always outside every gate and may only be recorded as an optional observation. Exclude minutes, rebounds, assists, steals, blocks and other non-v1 categories from gate comparisons even if the book records them. Log score/clock anchor gaps and sample counts; sparse OCR reference coverage limits the reported OCR diagnostic only. The scorer’s final book score is a separate source from the film’s final scoreboard line. Each stays as received. Disagreements are preserved and adjudicated in §6.
5. Transcribe and freeze `human-stat-book.json` and the source inventory before draft exposure. The JSON shape is `{ "basis": "human_stat_book", "humanEvents": [...], "humanAnchors": [...] }`. Reserve the planned `sourceId` during intake and reuse it in the §3.2 operator config. Include `schemaVersion: 1`, `organizationId`, `gameId`, and the reserved `sourceId` on every event and anchor. Their organization, game and source must equal the attached draft run's scope. Enter `mediaMs` in whole milliseconds relative to the start of the original file, within the approved segment, and unique `eventId` or `anchorId` values.

| Ledger row | Remaining fields |
| --- | --- |
| `humanEvents` | Book-specific `runId`, `eventRevision: 1`, `period` (positive integer or null), `clockRemainingMs` (whole nonnegative milliseconds or null), `side` (`home` or `away`), roster `playerId`, `value` (1, 2, 3), `outcome` (`made` or `missed`), `status: "confirmed"`, `origin: "reviewer"`, `confidence: {"detection":1,"player":1,"value":1,"outcome":1}`, `anchorRefs: []`, `flags: []`. For a team-only attempt set `playerId: null`, `confidence.player: 0`, `flags: ["team_only"]`. Waved-off plays that the independent book treats as no official attempt remain outside the attempt ledger. |
| `humanAnchors` | Positive integer `period`, whole nonnegative `clockRemainingMs`, cumulative nonnegative integer `homeScore` and `awayScore`, `provenance: "manual"`, `confidence: 1`. Enter independently read anchors at the configured sample times when readable, and mark coverage and period-end observations. At least one complete independent scoreboard anchor is required for the postgame grading-input command. If no anchor can be established, record a book-intake failure and name the missing fields. |

Recompute the ledger’s Home, Guest, player and team-only shooting rows and period totals, then compare them to the frozen source book. Repair transcription errors against the original before grading and log each repair. Preserve any contradiction between the source book and the film as an explicit input discrepancy. Mark book intake PASS when the required checks, scoped ledger, and exclusion inventory are complete. For a failed check, record its named input owner and the evidence needed to clear it.

## 3. Execute the postgame run

### 3.1 Pin the development checkout and set up the case

**Input** · Passed intake, approved local paths, and the verified Round 14 runtime. **Action** · Fetch the component consolidation branch and use a clean worktree pinned to the commit below. It includes the independently exercised Round 13 postgame pipeline and the Round 14 inherited Review update. **Output** · Private per-game working directory and recorded pipeline head. Use Bash and Node.js ≥22.13 with `node:sqlite`, Git, FFmpeg, FFprobe, Tesseract `eng`, jq, curl and a local video-capable browser.

From the authorized `eaglevisiondigital/theboss` checkout, fetch and verify the ref, then create a detached worktree outside the current checkout. Choose its absolute path for `BOSS_PIPELINE` below.

```bash
GIT_REF=refs/heads/codex/engage-ai-stats-r14-consolidation
PILOT_SHA=9b879a370123075bacd40c2adcd46976015151a8
git fetch --no-tags origin "$GIT_REF" &&
  test "$(git rev-parse FETCH_HEAD)" = "$PILOT_SHA" &&
  git worktree add --detach /absolute/path/to/clean-round14-consolidation-checkout "$PILOT_SHA"
```

```bash
set -euo pipefail
umask 077
export BOSS_PIPELINE=/absolute/path/to/clean-round14-consolidation-checkout
export BOSS_CASE=/absolute/path/to/private-calvary-game-directory
export BOSS_FILM=/absolute/path/to/incoming-local-film
export BOSS_STATS="$BOSS_PIPELINE/engage/video-stats"
export BOSS_READINESS="$BOSS_STATS/round11-accuracy/readiness-pack"
export BOSS_PILOT_REF=refs/heads/codex/engage-ai-stats-r14-consolidation
export BOSS_PILOT_HEAD=9b879a370123075bacd40c2adcd46976015151a8
mkdir -p "$BOSS_CASE/uploads"
case "$(realpath "$BOSS_CASE")/" in
  "$(realpath "$BOSS_PIPELINE")/"*) exit 1 ;;
esac
pipeline_head=$(git -C "$BOSS_PIPELINE" rev-parse HEAD)
remote_head=$(git -C "$BOSS_PIPELINE" ls-remote --exit-code origin "$BOSS_PILOT_REF" | cut -f1)
test "$remote_head" = "$BOSS_PILOT_HEAD"
test "$pipeline_head" = "$BOSS_PILOT_HEAD"
test -z "$(git -C "$BOSS_PIPELINE" status --porcelain)"
printf '%s\n' "$pipeline_head" > "$BOSS_CASE/pipeline-head.txt"
node --version
ffmpeg -version | head -1
ffprobe -version | head -1
tesseract --list-langs | grep -Fx eng
jq --version
curl --version | head -1
ffprobe -v error -protocol_whitelist file -select_streams v:0 \
  -show_entries stream=width,height,codec_name,duration:format=duration -of json -i "$BOSS_FILM"
```

### 3.2 Freeze the film-only draft

**Input** · The case’s accepted film, source/game metadata and geometry calibration. **Action** · Create the trusted local configuration below and call the existing upload preparation adapter. **Output** · Immutable `run.json`, `run.json.draft.json` and private `run.json.media.json`. The adapter verifies and binds the exact upload bytes to the run and invokes the footage-based OCR and shot pipeline.

Save the v1 game record as `game.json` and a trusted local owning-team principal `{ "id": "…", "grants": [{"organizationId":"…","teamId":"…","permissions":["scorekeep","read-certified"]}] }` as `actor.json`. The principal must represent an authorized human from the owning team. Retain the genuine watch source and current game revision. For a game with no prior stats attachment, the v1 pre-attachment record has `statsSourceId: null`. If the game already has an attachment, retain it and have the current source owner authorize replacement locally. Use unique run and source IDs.

Build `calibration.json` from the film and ruleset. Its fields are `ownerTeamId`, `sourceId`, `runId`, `segment`, `mimeType`, `expectedFinalScore`, `ocr` and `shots`. Set `segment` to `{ "startMs": …, "endMs": … }` and `mimeType` to the accepted local format. Set `expectedFinalScore` to `{ "home": …, "away": … }` read from the last official scoreboard shown in the film, independently of the book. The pipeline and certification service require both integers. Save the timecode and reading basis with the case; source the scoreboard values from a view of the film with no exposure to the book.

- In `ocr`, set `regions` for `period`, `clock`, `homeScore`, and `awayScore`. Measure each `{x,y,width,height}` crop in original source-frame pixels after checking readability at the opening, final, and period transitions. Use `sampleMs: 1000` and `minConfidence: 0.2` unless the intake record justifies replacements before draft generation; the supported sampling interval is an integer ≥200 ms. Use the same schedule for independent reference anchors.
- In `shots`, set integer decoder `width` (32–1920), `height` (32–1080), and `fps` (5–60). Start at 12 fps with the film’s aspect ratio and enough decoder pixels to distinguish the basket and jerseys. Supply `court` with one basket object per hoop. Each has `hoop: {x,y,width}` in detector pixels and `floorProjection` with nine row-major coefficients mapping decoder floor pixels to lateral distance and signed depth in court units from the floor below that hoop. Mark four non-collinear floor landmarks with known court coordinates. Solve the eight equations `ax+by+c−Xgx−Xhy=X` and `dx+ey+f−Ygx−Yhy=Y` for those four points, using the matrix `[a,b,c,d,e,f,g,h,1]`. Positive depth points inward. Validate the fit on a fifth known landmark and the two-/three-point lines. Set `releaseOffsetY` in decoder pixels from release height to projected floor point for the fallback. Set `cornerDepth`, `cornerThree`, `arcThree`, `atRim`, and `halfWidth` in the same court units, taking line distances from the recorded division/ruleset. Record measurements, held-out errors and pre-run choices. No fixed hoop-to-team side override is used across a game with ends switched.
- If usable from the accepted footage, set `shots.playerCalibration` with `courtTop`, Home and Guest RGB triplets under `colors.home` and `colors.away`, `colorTolerance` (0–59), `minWidth`, `maxWidth`, `minHeight` and `maxHeight` in decoder pixels, `jerseyInk` per side (`light` or `dark`), and `jerseyMasks` (observed 6-by-5 row-major binary ink masks mapped to jersey strings). Every mask key is exactly 30 binary characters with both digits present, with values of one or two jersey digits. Use observed team colors, exact roster number strings and independent film samples that visibly establish each mask. Use `jerseyMaskTolerance` of 0–2 and use a positive tolerance only with at least two distinct observed jersey numbers. Use the schema and sampling points in `calibrated-players.mjs`. Omit the observer if footage cannot support this calibration and let the draft abstain. Record the reason. Do not seed releases, shooter IDs, shot values, official rulings, or clip-specific recognizer hints from the book, the synthetic fixture, or the human review. [Postgame adapter](../post-game.mjs) · [Shot detector](../shot-draft.mjs) · [Player calibration](../calibrated-players.mjs) · [OCR](../scoreboard-ocr.mjs)

Save this `operator-config.mjs` beside those JSON files.

```js
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const local = name => new URL(name, import.meta.url)
const read = async name => JSON.parse(await readFile(local(name), 'utf8'))
const [game, actor, calib] = await Promise.all(
  ['game.json', 'actor.json', 'calibration.json'].map(read),
)
const { ownerTeamId, sourceId, segment, mimeType, runId, expectedFinalScore, ocr, shots } = calib
export default {
  actor, game, runId, expectedFinalScore, ocr, shots,
  databasePath: fileURLToPath(local('preview.sqlite')),
  uploadDirectory: fileURLToPath(local('uploads/')),
  request: {
    expectedGameRevision: game.gameRevision, ownerTeamId, sourceId, qualifiedFixedView: true,
    segment, upload: { path: process.env.BOSS_FILM, mimeType },
  },
}
```

```bash
node "$BOSS_READINESS/prepare-draft.mjs" "$BOSS_PIPELINE" \
  "$BOSS_CASE/operator-config.mjs" "$BOSS_CASE/run.json" | tee "$BOSS_CASE/prepare.log"
chmod a-w "$BOSS_CASE/run.json" "$BOSS_CASE/run.json.draft.json"
```

Never overwrite the original draft or re-run it with grading knowledge. If preparation fails after attaching, preserve error output and inspect the stored game revision before a retry. Record each attempt and use an isolated case and fresh run/source IDs for a legitimate retry. If a draft exists, retain and grade the approved original run. A run without draft output records the pipeline error in §6.

### 3.3 Operate and time the human review

**Input** · The original draft and its attached film; one authorized owning-team human scorekeeper. **Action** · Review the segment in the connected Game Center development review surface. **Output** · Official box score, reviewed events, command audit and active interval log.

Generate a private `review-host.json` beside `run.json` using paths and trusted credentials below. Use a local user and password allocated to the approved human. Keep credential fields out of exports and reports. The host keeps review state in memory. Use the same live host until certification and export finish.

```bash
read -r -p 'Local review username: ' BOSS_REVIEW_USER
read -r -s -p 'Local review password: ' BOSS_REVIEW_PASSWORD
printf '\n'
printf '%s' "$BOSS_REVIEW_PASSWORD" | jq -Rs --arg user "$BOSS_REVIEW_USER" \
  --slurpfile media "$BOSS_CASE/run.json.media.json" --slurpfile actor "$BOSS_CASE/actor.json" \
  '{runPath:"run.json",draftBoxScorePath:"run.json.draft.json",mediaPath:$media[0].mediaPath,
    principals:[{username:$user,password:.,actor:$actor[0]}]}' > "$BOSS_CASE/review-host.json"
unset BOSS_REVIEW_PASSWORD
node "$BOSS_STATS/review-host.mjs" "$BOSS_CASE/review-host.json"
```

1. In a local browser open `http://127.0.0.1:8765/`, authenticate, and verify the Game Center review opens to the expected game, roster and exact qualified upload. In the browser network panel retain the `/commands` request bodies and corresponding results as a local JSON audit, with command IDs, actions, results or errors and timestamps. Omit authentication headers and credentials.
2. Start the active clock when the reviewer first watches the approved game segment or starts queue work, whichever comes first. Use a monotonic stopwatch to log whole-ms start/stop offsets and wall-clock start/stop for all intervals. Include all active film playback and seeking, confirm, correct, exclude and add work, coverage verification, reconciliation and certification. Count concurrent playback and editing once. Pause during technical setup, breaks and unrelated interruptions. The synthetic timing likewise starts before playback and ends at certification. [Prior timing receipt](../round12-e2e/reviewer-action-log.json)
3. Cover the full approved segment, recording playback speed and material coverage gaps. Confirm sound events, correct value/outcome and shooter only where film supports it, exclude false positives or waved-off plays, and add missing makes and misses. For a verified team without an identifiable shooter, mark team-only. Use the full-segment checkbox only after reviewing that coverage. Certify against the independently observed film final. Never tailor the box score to the book. If certification could not complete, retain the draft state, rejection and residual reasons. No invented certification or shortened time qualifies.
4. Stop the active clock when certification returns, or at the explicit end of a failed session. Record reviewer ID, exact interval list and sum; if closed unsuccessfully, retain elapsed time as diagnostic only. Export before quitting the host. In a terminal with the same case variables, enter the reviewer username and let curl prompt for the password.

```bash
read -r -p 'Local review username: ' BOSS_REVIEW_USER
BOSS_REVIEW_PATH=$(jq -r '"/api/review/" + (.game.organizationId | @uri)
  + "/" + (.game.gameId | @uri)' "$BOSS_CASE/run.json")
curl --fail --silent --show-error --user "$BOSS_REVIEW_USER" \
  "http://127.0.0.1:8765$BOSS_REVIEW_PATH" > "$BOSS_CASE/certified-state.json"
jq -e '.official | select(.boxScore.state == "official")' \
  "$BOSS_CASE/certified-state.json" > "$BOSS_CASE/confirmed-box-score.json"
jq -e '.events | arrays' "$BOSS_CASE/certified-state.json" > "$BOSS_CASE/reviewed-events.json"
```

Save `reviewer-commands.json` as a JSON array of the captured command and result pairs. Save `review-intervals.json` as a JSON array of intervals with integer `startMs` and `endMs` offsets and wall-clock timestamps; check ordered, disjoint intervals with strictly positive duration. Use their measured sum to export the review timing.

```bash
jq -ne --slurpfile intervals "$BOSS_CASE/review-intervals.json" \
  --slurpfile commands "$BOSS_CASE/reviewer-commands.json" '
  $intervals[0] as $times | $commands[0] as $audit
  | if ($times | length) == 0 or ($audit | length) == 0 then error("Missing review evidence")
    else {activeReviewMs: ($times | map(.endMs - .startMs) | add),
      timingBasis:"active_human_review", intervals:$times, commands:$audit} end' \
  > "$BOSS_CASE/reviewer-action-log.json"
```

### 3.4 Grade against the frozen book

**Input** · The original draft, accepted independent book, and the human review outputs when certification completed. **Action** · Grade the immutable draft and reconcile the confirmed box score. **Output** · Draft agreement, certified agreement, discrepancies, and timed review figures for this game.

The grader has a draft-only comparison entry point. Run it even when the human review fails to certify, then use the postgame entry point only if the official result and measured timing were exported. Run the following after the human reviewer has finished, in the private case directory environment.

```bash
jq --slurpfile book "$BOSS_CASE/human-stat-book.json" '
  {game,draftEvents,draftAnchors:.anchors,humanEvents:$book[0].humanEvents,
    humanAnchors:$book[0].humanAnchors}' "$BOSS_CASE/run.json" > "$BOSS_CASE/draft-comparison.json"
node "$BOSS_STATS/accuracy.mjs" "$BOSS_CASE/draft-comparison.json" > "$BOSS_CASE/draft-accuracy.json"
jq '{evidence:"REAL",gameId,attempts,makes,scoreSync,shooterAttribution}' "$BOSS_CASE/draft-accuracy.json"
```

On a certified run, execute the following.

```bash
node "$BOSS_READINESS/build-grade-input.mjs" real "$BOSS_CASE" \
  "$BOSS_CASE/graded-review-input.json" "$BOSS_CASE/human-stat-book.json"
node "$BOSS_STATS/accuracy.mjs" --post-game "$BOSS_CASE/graded-review-input.json" \
  > "$BOSS_CASE/accuracy.json"
jq -e '.reference.basis == "human_stat_book"' "$BOSS_CASE/accuracy.json"
jq '{evidence:"REAL",gameId:.reference.gameId,attempts:.reference.attempts,
  makes:.reference.makes,scoreSync:.reference.scoreSync,
  attribution:.reference.shooterAttribution,exactAfterReview:.reference.exactAfterReview,
  activeReviewMs}' "$BOSS_CASE/accuracy.json"
```

Build per-period scoring reconciliation from the certified and independent ledgers. Compare every row with the source book's period totals. Account separately for confirmed makes whose period is null. Distinguish a zero from an unreported value. Preserve the v1 row and any discrepancy with its exact source observation.

```bash
jq -n --slurpfile reviewed "$BOSS_CASE/reviewed-events.json" \
  --slurpfile reference "$BOSS_CASE/human-stat-book.json" '
  def makes: map(select(.status == "confirmed" and .outcome == "made"));
  def points($p; $s): [.[] | select(.period == $p and .side == $s) | .value] | add // 0;
  ($reviewed[0] | makes) as $actual | ($reference[0].humanEvents | makes) as $book
  | [$reference[0].humanAnchors[].period, $actual[].period, $book[].period] | unique
  | map(. as $period | {evidence:"REAL",gameId:$reference[0].humanEvents[0].gameId,period:$period,
      confirmed:{home:($actual | points($period; "home")),away:($actual | points($period; "away"))},
      independentBook:{home:($book | points($period; "home")),away:($book | points($period; "away"))}}
    | . + {equal:(.confirmed == .independentBook)})' > "$BOSS_CASE/period-reconciliation.json"
```

## 4. Apply the pilot gates

| Gate | Denominator and computation | Verdict when measured |
| --- | --- | --- |
| Draft shot-attempt precision and recall | Match the frozen draft and independent book one-to-one by team side and shot value, within **500 ms** absolute media time. The grader maximizes the number of matches within each side/value group, then minimizes total absolute timestamp error. Within a group it orders records by media time, then event ID, and uses its deterministic ordered match for any remaining ties. Player identity and whether the ball was made do not affect pairing. Count all non-excluded draft attempts, including unknown-side or unknown-value rows, which cannot match the book’s known side and value, and all official non-excluded book attempts (free throws, twos and threes, made and missed). Matched pairs are TP. Every unmatched draft attempt is FP; every unmatched book attempt is FN. Precision = TP / (TP + FP); recall = TP / (TP + FN). An unidentifiable shooter still contributes to attempt matching. | **PASS** if both exact ratios are ≥0.95, **FAIL** if either measured ratio is below 0.95. A zero denominator makes the corresponding ratio unmeasurable. If the other measured ratio fails, the gate fails on that ratio; otherwise expose missing evidence and withhold the gate verdict until both ratios exist. |
| Draft shooter attribution | On the attempt pairs above, denominator is matched attempts whose book `playerId` identifies an in-scope roster player. Numerator is those pairs where the draft `playerId` equals that roster ID. A null/ambiguous draft player or different ID is incorrect on an identifiable matched attempt. A team-only book attempt and an unmatched attempt do not enter this ratio. | **PASS** if the exact measured ratio is ≥0.95, **FAIL** if it is below 0.95. Zero identifiable matched attempts leaves the gate unmeasurable. |
| Exact agreement after review | Compare the official certified v1 box score row by row with the independent book, keyed by `(kind, side, playerId)`. For each Home, Guest, player and team-only row, compare FGM, FGA, 3PM, 3PA, FTM, FTA and points. Home and Guest rows include valid zeros, and the v1 ledger emits player and team-only rows for identities with counted attempts. Preserve source-only zero-attempt player rows and their verification in the book inventory. List every missing, extra or differing row or field. The grader reports `.reference.exactAfterReview.differences`; independently reconcile the transcribed rows to the source book, and list period-total and final-score discrepancies individually. | **PASS** if certified v1 rows agree exactly with the independent book, **FAIL** if any compared row or field differs. A missing certification leaves the comparison unmeasured. Keep film/book period discrepancies visible and carry them in the disagreement list; the v1 comparison is a box-score comparison. |
| Median active human review | For each completed human review, sum disjoint active milliseconds under §3.3. For a single completed game, its own time is the median. With more than one admitted game, use the two middle sorted observations’ arithmetic mean for even n and the middle one for odd n. Record admitted and completed counts and every game’s time. For a multi-game run where a review did not finish, present the measured subset explicitly and withhold the full cohort verdict. | **PASS** if the complete cohort median is ≤300,000 ms and **FAIL** if greater. An absent duration is unmeasured. |

Use the integer counts for threshold decisions and round only the displayed percentages. For a threshold of 95%, apply `100 × numerator ≥ 95 × denominator` only to positive denominators. Report the first three gates per admitted game. There is no pooled replacement for a failed game-level result. Report the time gate once for the cohort, beside all per-game times. A measured failure remains visible even if a different gate cannot be measured. Every incomplete gate states the missing input or output and its owner. Review time includes film watching; if full-coverage playback alone crosses the threshold, retain that actual time and apply the same gate.

For the cohort timing command, pass each completed admitted game's `accuracy.json` exactly once as an argument. Supply a separate array item for each absolute result path and confirm the count against admitted cases before issuing a cohort verdict.

```bash
BOSS_GRADE_FILES=("$BOSS_CASE/accuracy.json")
# For multiple completed games, add each other private accuracy.json to BOSS_GRADE_FILES.
jq -s '
  if any(.[]; .reference.basis != "human_stat_book" or
      (.reference.gameId | type) != "string" or (.activeReviewMs | type) != "number") or
    ([.[].reference.gameId] | unique | length) != length then error("Expected distinct REAL game results")
  else map({gameId:.reference.gameId,activeReviewMs}) as $times
    | ($times | map(.activeReviewMs) | sort) | length as $n
    | if $n == 0 then error("No completed human reviews")
      else ((.[(($n-1)/2|floor)] + .[($n/2|floor)])/2) as $median
      | {evidence:"REAL",games:$n,gameTimes:$times,medianActiveReviewMs:$median,pass:($median <= 300000)} end end
  ' "${BOSS_GRADE_FILES[@]}"
```

Optional real diagnostics occupy their own table. Report makes and score/clock anchors with denominators and coverage if their sources are inventoried. Score/clock anchor matching uses the same period and Home/Guest totals, ≤500 ms media-time difference and ≤1,000 ms clock difference. If the book and draft both carry fouls, report the scope and any supported comparison only as **OPTIONAL · UNGATED**. Exclude fouls from all four gates and the run verdict.

## 5. Close the run

**Input** · Passed or failed intake, private outputs, source inventory, the original stat book, and reviewer audit. **Action** · Fill §6 for every game and the cohort. For each book/film disagreement, preserve the original film observation, source book line, exact timecode or period, draft and confirmed values where available, and its disposition. Use the book as the grading reference. Correct a demonstrable transcription error with a retained audit trail and re-grade the same immutable draft and review; preserve all prior outputs. A genuine source disagreement remains a residual in the report, including when either source looks mistaken. **Output** · One REAL report with measured PASS/FAIL verdicts, explicit unmeasured gates, residuals and links within the private case directory. Real evidence remains distinct from the SYNTHETIC history.

## 6. Game Center and Stats · REAL report form

### Game Center

| Field | REAL record |
| --- | --- |
| Game | Game ID · date · division · ruleset · Home · Away (Guest) · owning team |
| States | Postgame development preview · Intake PASS/FAIL · AI Draft prepared/failed · Review certified/incomplete |
| Film and images | Filenames and counts only |
| Timing context | Opening tip and final horn offsets · regulation periods and any overtime · recorded coverage gaps |
| Score | Film final Home–Guest · independent book final Home–Guest · AI Draft Home–Guest · Confirmed Box Score Home–Guest |
| Evidence pointers | Verified GitHub pipeline SHA · case ID · run ID · source ID · private non-media evidence names |

### Intake and book coverage

| Intake check (one row per §1 and §2 check) | PASS/FAIL | Evidence and exact consequence or assigned input gap |
| --- | --- | --- |
| … | … | … |

| Book row scope / category (repeat by team, player and team-only) | Received / source-backed derivation / excluded | Book format, source column or derivation | Measurement coverage or pre-run exclusion |
| --- | --- | --- | --- |
| … | … | … | … |

### Draft and Confirmed Box Score · Pilot gates

| Evidence and game/cohort ID | Pilot gate | Numerator / denominator, raw figure and threshold | PASS / FAIL when measured | Private record and cause if unmeasurable |
| --- | --- | --- | --- | --- |
| REAL · game ID | Draft shot-attempt precision and recall | TP / (TP+FP); TP / (TP+FN); each ≥95% | … | … |
| REAL · game ID | Identifiable matched shooter attribution | correct / identifiable matched; ≥95% | … | … |
| REAL · game ID | Exact after-review agreement | exact yes/no; compared rows and every difference | … | … |
| REAL · cohort IDs | Median active review | complete count / admitted count; median ms; ≤300,000 ms | … | … |

| REAL game ID and review actor | Active intervals and playback coverage/speed | Total active ms | Audit, certification revision and anomalies |
| --- | --- | --- | --- |
| … | … | … | … |

| REAL residual · period/time · team/player/field | Source book | Film, Draft, Confirmed | Difference and disposition |
| --- | --- | --- | --- |
| … | … | … | … |

| REAL optional diagnostic · game ID | Coverage and result | Label |
| --- | --- | --- |
| … | … | OPTIONAL · UNGATED |

**REAL closing statement.** For each game issue `attempts [PASS/FAIL]`, `shooter [PASS/FAIL]`, and `exact after review [PASS/FAIL]` only where measured. Issue `median active review [PASS/FAIL]` for the measured complete cohort. List every intake failure, unmeasured gate, denominator or residual with its cause and owner. Quote the private audited review time and the independent book/confirmed comparison evidence for each result.

## R13 handoff integration and historical dry self-check

R13-2 ran on `a03b63b1cbabb74516781eb38248aa42750be70f` and landed its evidence on `codex/engage-ai-stats-r13-consolidation` at `74fafcf828382abc8b048b46cb4ccf844561f684`. The tested head and landed head have byte-identical pre-R13 runtime and readiness paths, including ingest, OCR, shots, v1 contracts, review surface and accuracy grader. The pinned landed head adds the run record. SYNTHETIC results were 38/38 integrated tests, a 16–4 draft and 16–4 official score, 48/48 OCR anchors, 16/16 authored-fixture-book attempt precision and recall, 8/8 identifiable matched shooters, exact agreement after review and 50.919 s active Chromium review. R13-2 closed Ingest and OCR as CONFORMS and Shots and Review as DEVIATES with owned historical and connected-preview remainders. This procedure uses the independently exercised local upload and loopback review path. [R13-2 closing record](https://github.com/eaglevisiondigital/theboss/blob/74fafcf828382abc8b048b46cb4ccf844561f684/engage/video-stats/round13-consolidation/README.md#consolidation-statement)

R13-3 landed on `codex/engage-ai-stats-r13-build-verify` at `27af7141c5b516696818cafa5fb319b0c48ad8b5`. Its additive SYNTHETIC proof closed Scorekeeper Confirm, team setup and manual entry as **BUILT AND PROVEN SYNTHETICALLY**. AI autonomy is **BUILT AND PROVEN SYNTHETICALLY** at the structured-observation layer, with 6/6 each for value, judgment and points. Direct raw-pixel recognition remains **SPECIFIED** and the inherited Review screen retains its documented autonomy-judgment rendering remainder. The real draft configuration therefore uses the existing footage pipeline with no human or synthetic referee/release labels. R13-3 confirmed the quoted David-supplied framing amendment at its committed location, including its exact intake incorporation. Fouls remain optional. The R13-3 changes are confined to its verification and fixture paths. [R13-3 closing states](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md#per-item-closing-states)

**Historical R13 package dry self-check · PASS.** The trace resolved the committed inputs, pinned runtime, browser surface, CLI interfaces, fixture and output shapes. Eleven embedded Bash/Node blocks and eleven jq filters passed syntax checks. The operator template loaded without a stat book, and the authenticated loopback route returned a development review page and the documented state shape. The check used structural fixtures only and performed no grading or real-game work. [Exact commands and output](dry-self-check.txt)

**R13 closing state · READY TO EXECUTE ON ARRIVAL.** The branch carries a single entry for a Calvary film passing §1 and the same game’s independent book passing §2, owned by David and Calvary. The timed human review is part of the acceptance run. The next accepted case needs no further preparation round.

## R14 runtime and package dry self-check

The inherited Review surface includes the R14-2 additive judgment display. The footage-only run in §3.2 can open that same surface using its v1 draft, without an autonomy sidecar or any book-derived observation. Structured evidence is displayed only when present through the additive interface. The same review action, timing, certification, and export procedure applies.

From the package checkout, run the committed structural check. The optional argument supplies the original presentation-standard document for its receipt check.

```text
node engage/video-stats/round13-calvary/dry-self-check.mjs [path-to-BOSS_Basketball_Simulation.html]
```

[R14 package evidence and armed statement](../round14-calvary/README.md)
