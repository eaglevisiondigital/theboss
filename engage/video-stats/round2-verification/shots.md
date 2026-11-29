# R2-1 verification · Shot draft

**Verdict: DEVIATES.** The branch emits timestamped v1 draft shot attempts, and its full suite passed. The decoder checks the declared game source but has no binding from that source to the bytes it analyzes. The detector accepts purported shooter IDs from a caller without checking the roster evidence that resolved the identity. Continuous player tracking and jersey re-acquisition are missing from this branch.

- **Remote and head** — `https://github.com/eaglevisiondigital/theboss.git`. `git ls-remote --heads origin refs/heads/codex/engage-ai-stats-phase1-shots` returned `43e27e40d5d6c98592b34e483ea8844e749e5304` for `codex/engage-ai-stats-phase1-shots`. Exported that exact commit into an isolated directory with `git archive 43e27e40`.
- **Contract boundary** — `bbd620f4d197cc66040d37e0eb880a02408990d7`. The diff adds only `shot-draft.mjs`, `shot-video.mjs`, `shot-preview-fixture.mjs`, and `shot-draft.test.mjs` under `engage/video-stats/`. All seven contracts-branch files are byte-identical at the audited head. Source references below are relative to `engage/video-stats/` at that head.
- **Test environment** — Node `v24.22.3`, FFmpeg `7.1.5-0+deb13u1`; `node --test` from the archive root exited `0`. The suite ran six inherited contract tests and four shot tests. The encoded sample is a rendered synthetic clip.

## Full test output

```text
✔ requires a separate watch source and qualified stats source (3.333848ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (0.810138ms)
✔ rejects stale revisions and replays commands without a second mutation (1.632502ms)
✔ gates certification on attribution, coverage and exact reconciliation (1.850738ms)
✔ certifies the exact box score and preserves certified clip and score revisions (3.306251ms)
✔ checked-in UI fixture matches the server outputs (1.689924ms)
✔ detects and projects attempts from rendered fixed-view RGB trajectories (306.679203ms)
✔ keeps outcome and attribution uncertain when the descending ball is obscured (251.317538ms)
✔ separates two shots when the tracked ball stays visible between attempts (154.116714ms)
✔ decodes an encoded post-game clip and emits v1 attempts at media timestamps (1568.356257ms)
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2441.762851
```

## Contract evidence

- `shot-draft.mjs:103–118,130–162` validates the basketball game, required selected fixed-view stats source and separate watch source, source segment, and each anchor’s source and game scope. It uses only anchors at confidence `>= 0.6`. It emits the v1 game envelope, run/event/source IDs, event revision, video time, optional aligned period/clock and anchor references, side/player, shot value/outcome, four confidence dimensions, flags, and `pending`/`model` state. An independent key comparison against `synthetic.mjs:11–18` matched for all four attempts. Shot zone uses an existing string flag such as `shot_zone_midrange`. The component emits no new box-score, review-command, or certification artifacts.
- `shot-draft.mjs:73–95` retains `outcome: 'unknown'` and confidence `0` when descent is obscured or the crossing does not resolve a clear result. `shot-draft.test.mjs:42–51` exercises the obscured case. `shot-draft.mjs:32–58` preserves null clock and period without adequate clock evidence and interpolates only across nearby anchors in the same period.
- The unchanged review service is the authorization and official-write boundary. `review.mjs:54–78,111–143,166–189` checks owning-team and scorekeeper policy, command replay, stale run/event revisions, human confirmation, coverage, and exact reconciliation. At this head its `startRun` still creates only `syntheticShots`; the shot detector is a standalone processor with no authenticated run or persistence wiring. The first six tests exercise the inherited service, and the last four test the detector.
- **Source provenance deviation.** The two-feed requirement applies to the footage actually analyzed. `shot-video.mjs:73–82,98–103,113–116` validates source metadata, then opens a caller-supplied `path` independently of the source’s `locatorRef` and available `digest`. Altering those two values while passing the original synthetic file still returned four events labeled `stats-1`. Changing the declared segment end to `21000` on that same probe also succeeded with a clip rendered through `12000`, so successful decode proves some frames were read, with no full-segment coverage check. R2-2 can bind the decoder input to the trusted, authorized stats attachment and surface partial coverage before certification.
- **Anchor referential mismatch.** `shot-draft.mjs:113–118` validates each anchor, but never checks ID uniqueness, which the unchanged run boundary requires at `review.mjs:65–70`. Two samples at `2000` and `4000` with the same `anchorId: 'one-id'` yielded `['one-id', 'one-id']` on the shot at `3000`. That anchor set cannot be used to start the corresponding review run. The shared integration boundary can validate unique scoped anchor IDs before sending the same samples to draft and review.

## Shooter attribution trace

1. `shot-video.mjs:5–59,62–69,95–103` finds compact orange blobs, ranks candidates by confidence and proximity to the prior ball observation, and calls optional `resolveRelease({ mediaMs, ball })`. The callback receives a ball observation only. There is no player detector or stable player track, release-to-player association, jersey read, or identity recovery after an occlusion in this code path.
2. `shot-draft.mjs:124–150,154–162` chooses the calibrated basket whose rim best fits the arc, takes release metadata from `track[0]`, uses `release.side`, then `calibration.side`, then null, and copies `release.playerId` or null. Validation checks release floor points and confidence range. `contracts.mjs:59–75` checks that a non-null `playerId` belongs to the event side’s roster. A wrong-side ID throws `INVALID_CONTRACT` for the detector call. A same-side ID at confidence `0` is accepted. There is no jersey uniqueness check, minimum identity confidence, carry of verified identity through occlusion, or ambiguity flag in this path. A hint supplied only on the second frame was ignored and the event remained unattributed.
3. The supplied fixture deliberately substitutes caller hints for real tracking at `shot-preview-fixture.mjs:73–86`. `fixture.mjs:7–12` gives home players `h1` and `h2` the same `07`. For the `3000` made shot, the fixture selected `game.rosters.home.players[0]` and emitted `h1` at `0.9` despite this jersey ambiguity. Supplying `h2` at confidence `0` changed the result to `h2` at `0`. For the `9000` made shot, the fixture hardcoded null and the detector retained it at player confidence `0`, with only the zone flag. The tests at `shot-draft.test.mjs:13–20,64–70` compare time, side, value, outcome and zone, with no player assertion in that path. Removing all release hints preserved all four attempts but returned null side and player for each with player confidence `0`. The synthetic free throw also became a projected two-pointer because `courtZone` uses `release.freeThrow` to identify a one-point attempt (`shot-draft.mjs:8–29`). The rendered-clip run therefore exercises ball detection and arc classification, with upstream context supplying both shooter and free-throw classification.
4. If side, shot value and outcome are known, `box-score.mjs:23–43` counts a null-player draft shot in its team total and leaves the shot without a player or unattributed row until it has `team_only`. The inherited review command at `review.mjs:145–168` requires a reason to mark an unresolved player `team_only`, then human confirmation. The separate unattributed row is produced from the null ID after that decision. The probe got a draft home total of 4, with 2 points on `h1` and no null-player row. Applying the team-only flag in the box-score probe produced `['unattributed', 'home', null, 2]`. The unchanged service test at `review.test.mjs:58–78` independently confirms this path through certification and preserves the ambiguous event’s null identity. When side is unknown, the event stays pending and contributes to neither team until review determines the side or excludes it.

The blocker for attribution is evidence of who released the ball. R2-2 can accept only evidence-backed, uniquely resolved side-roster identities from an upstream track tied to the release. Missing or competing evidence should retain the attempt with `playerId: null`, player confidence `0`, and a reviewer-visible flag. Keep the authorized team-only review path for shots whose team is known. Real-footage detection and shooter accuracy remain unmeasured.

## Targeted probe output

The following independent, assertion-backed checks ran against the same archive using the existing synthetic frame generator and FFmpeg encoder. Each JSON line reports a checked observation. These probes did not alter branch code or add to the test count above.

```text
eventFields ["anchorRefs","clockRemainingMs","confidence","eventId","eventRevision","flags","gameId","mediaMs","organizationId","origin","outcome","period","playerId","runId","schemaVersion","side","sourceId","status","value"]
unqualifiedStatsOrMissingWatch "STATS_SOURCE_REQUIRED"
duplicateHomeJerseys [["h1","07"],["h2","07"]]
fixtureFirstMade {"mediaMs":3000,"side":"home","playerId":"h1","value":2,"outcome":"made","playerConfidence":0.9,"flags":["shot_zone_midrange"]}
fixtureFourthMade {"mediaMs":9000,"side":"home","playerId":null,"value":2,"outcome":"made","playerConfidence":0,"flags":["shot_zone_midrange"]}
callerHintAtZeroConfidence {"mediaMs":3000,"side":"home","playerId":"h2","value":2,"outcome":"made","playerConfidence":0,"flags":["shot_zone_midrange"]}
opposingRosterHint "INVALID_CONTRACT for entire call"
withoutReleaseHints [{"mediaMs":3000,"side":null,"playerId":null,"value":2,"outcome":"made","playerConfidence":0,"flags":["shot_zone_midrange","projected_release"]},{"mediaMs":5000,"side":null,"playerId":null,"value":3,"outcome":"missed","playerConfidence":0,"flags":["shot_zone_above_arc_three","projected_release"]},{"mediaMs":7000,"side":null,"playerId":null,"value":2,"outcome":"made","playerConfidence":0,"flags":["shot_zone_at_rim","projected_release"]},{"mediaMs":9000,"side":null,"playerId":null,"value":2,"outcome":"made","playerConfidence":0,"flags":["shot_zone_midrange","projected_release"]}]
releaseHintInSecondFrameOnly {"mediaMs":3000,"side":null,"playerId":null,"value":2,"outcome":"made","playerConfidence":0,"flags":["shot_zone_midrange","projected_release"]}
draftRows [["team","home",null,4],["team","away",null,1],["player","home","h1",2],["player","away","a1",1]]
rowsAfterTeamOnlyFlag [["team","home",null,4],["team","away",null,1],["player","home","h1",2],["player","away","a1",1],["unattributed","home",null,2]]
duplicateAnchorIdRefs ["one-id","one-id"]
decodedDespiteUnrelatedLocatorAndLongerSegment {"requestedEndMs":21000,"renderedEndMs":12000,"eventCount":4,"sourceId":"stats-1"}
```
