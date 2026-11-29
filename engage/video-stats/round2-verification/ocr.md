### Scoreboard OCR — DEVIATES

- Repository and head — Verified checkout `/workspace/boss-r2`, fetch and push remote `https://github.com/eaglevisiondigital/theboss.git`. The live command `git ls-remote --heads origin refs/heads/codex/engage-ai-stats-phase1-ocr` returned `bd8c2aaf7e3f1170036f755269896437d01d5bb7 refs/heads/codex/engage-ai-stats-phase1-ocr`. Audited that SHA in an isolated detached worktree with clean status.
- Baseline — The merge base is the frozen `bbd620f4d197cc66040d37e0eb880a02408990d7`. The verified Git trees place these files in `engage/video-stats/`. The OCR branch adds only `scoreboard-ocr.mjs`, `scoreboard-ocr.test.mjs`, and `test-media-scoreboard.mjs`. The shared contract, review service, and box-score code are unchanged from the frozen commit.
- Tests — `node --test` exited 0 with 9 passing entries, including the automatically discovered `test-media-scoreboard.mjs` fixture helper. `node --test engage/video-stats/*.test.mjs` exited 0 with 8 authored cases passing, six shared and two OCR-specific. Environment was Node v24.22.3, FFmpeg and FFprobe 7.1.5, and Tesseract 5.5.0. The OCR extraction test runs Tesseract on generated synthetic video and compares all sample timestamps, periods, clock readings, and scores against its deterministic truth. It checks positive OCR confidence and exact event linkage. The other OCR case covers normal interpolation, change of period, and an excessive gap.

**Code and contract evidence**

- **Clock and score anchors conform for intended inputs.** `scoreboard-ocr.mjs:9,12–35,38–51` crops exactly period, clock, home score, and away score and parses Tesseract TSV. Lines 76–99 sample within the qualified source segment, use decoded media PTS rather than requested seek targets, skip unusable and low-confidence readings, and emit only the v1 envelope, anchor ID, source ID, media timestamp, period, remaining clock, both scores, provenance, and minimum OCR confidence across the four readings. Each anchor is checked at emission by `contracts.mjs:78–87`, which enforces allowed keys, source and segment, field types, provenance, and unit-interval confidence. `scoreboard-ocr.mjs:106–136` checks event and anchor game/organization scope and source, handles exact anchors and permitted brackets, and changes only period, clock, and anchor references on pending events with both timing fields unset.
- **Actual media-to-source binding is missing at this head.** The two-feed rule requires samples from the qualified fixed stats view and separate watch metadata. `contracts.mjs:36–56` validates that distinction in the game record. `scoreboard-ocr.mjs:54–69,76–97` assumes a trusted ingest host resolves the file, takes a free `videoPath`, then labels its OCR anchors with the game's stats source ID without checking that the path came from that source. There is no host wiring on this branch. In a synthetic probe with only the watch source's backing file present, passing the watch file produced two anchors labeled with the stats source ID. R2-2 should invoke OCR through the trusted ingest resolution of the selected game stats source and derive both the file and the anchor source metadata from that binding.
- **Event schema boundary accepts and emits extra keys.** R2-1 requires outputs in the contract shapes. The frozen `validateEvent` validates required fields but only some nested shapes and never allowlists event keys (`contracts.mjs:59–76`, in contrast to the anchor check at 78–87). `scoreboard-ocr.mjs:116–135` returns the original event or spreads all its keys into its synchronized output. An input with a synthetic `debugNote` key produced a timed event with that key intact. This is a pass-through deviation. Integration can guard its own boundary against unknown event keys without changing the frozen contract.
- **Short upward clock changes can be interpolated.** The scoreboard sync is meant to infer timing only across a pause or normal countdown. Its same-period test `Math.abs(clockDelta - gap) > 250` accepts some negative clock deltas when sample gaps are short (`scoreboard-ocr.mjs:126–135`). A 200 ms bracket with an increase from 450000 to 450050 ms produced a midpoint of 450025 ms. This is a sync logic defect within valid v1 field types. Declining such synthetic inference needs no contract change.
- **Review gates remain on the frozen service.** OCR emits anchors and synchronized drafts. It performs no review command or certification writes. `review.mjs:16–31,54–76,111–143,156–168,180–190` retains the owning-team/scorekeeper check, scoped calls, idempotent replay, stale run and event checks, complete human-confirmed included shots, human coverage review and exact per-side score reconciliation. The inherited review tests exercise those gates on this checkout. OCR confidence is never used to confirm an event.

**Attribution trace**

1. This module does scoreboard OCR only. Its four crops are period, clock, home score, and away score. It never reads a player's jersey, compares a number to the roster, maintains a track through occlusion, or reacquires a player when the jersey returns. Roster parsing in `validateGame` validates player IDs and number types but allows duplicate jersey numbers (`contracts.mjs:29–35`). `validateEvent` requires an already-supplied non-null player ID to belong to the event side's roster (65, 73–75). That is a membership check and provides no evidence that the player shot the ball. Automated jersey identity under architecture ruling 5 is incomplete at this head.
2. `syncEventsToScoreboard` receives an event from upstream. A recognized roster player ID is preserved. If the number was invisible, ambiguous, or the upstream event has a null player ID for any other reason, the player ID stays null, with its player confidence and flags untouched (`scoreboard-ocr.mjs:116–135`). The targeted probe synchronized the duplicate-home-jersey fixture's fourth shot to `truth-8` and retained null identity, zero player confidence, and `ambiguous_jersey`. The known identities in the inherited synthetic fixture are explicitly seeded by roster array position in `synthetic.mjs:3–17`. They are synthetic inputs, with no player recognition behind them.
3. The fixture roster has two home players with jersey `07` (`fixture.mjs:7–12`). The fourth shot is a pending home make with null identity. Before human review it can count on the draft team row but receives no player row (`box-score.mjs:23–42`). A direct confirm fails `ATTRIBUTION_REVIEW_REQUIRED`. A scorekeeper records a reason and corrects it with `teamOnly: true`, then confirms it (`fixture.mjs:59–66`, `review.mjs:156–168`). Certification still requires coverage review and exact reconciliation. The inherited passing assertion shows that shot in a separate official `unattributed` home row with one made attempt and two points, with player ID still null (`review.test.mjs:48–54,58–78`). No points from that shot are assigned to either `07` player.

**Read-only probes**

The supplemental `node --input-type=module` process imported branch code, generated a temporary synthetic backing file only for fixture `watch-1`, and checked exact sync on the duplicate-jersey fixture, propagation of `debugNote`, and same-period interpolation across the short upward clock bracket. It exited 0 and removed the temporary file.

```text
Duplicate number after exact sync: {"playerId":null,"playerConfidence":0,"flags":["ambiguous_jersey"],"anchorRefs":["truth-8"]}
Out-of-schema marker on synchronized event: {"debugNote":"probe","anchorRefs":["truth-2"]}
Increasing clock interpolation: {"before":450000,"inferred":450025,"after":450050,"anchorRefs":["truth-0","truth-1"]}
Watch media supplied to stats OCR: {"suppliedSourceId":"watch-1","emittedSourceId":"stats-1","samples":2}
```

**Full test output**

```text
$ node --test
✔ requires a separate watch source and qualified stats source (2.485028ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (0.811795ms)
✔ rejects stale revisions and replays commands without a second mutation (1.941723ms)
✔ gates certification on attribution, coverage and exact reconciliation (1.494596ms)
✔ certifies the exact box score and preserves certified clip and score revisions (4.794023ms)
✔ checked-in UI fixture matches the server outputs (1.460021ms)
✔ reads period, clock and score from synthetic video at the contract media timestamps (6947.053532ms)
✔ interpolates running clocks and skips discontinuities (1.049085ms)
✔ engage/video-stats/test-media-scoreboard.mjs (54.688079ms)
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 7045.310757
```

```text
$ node --test engage/video-stats/*.test.mjs
✔ requires a separate watch source and qualified stats source (3.977145ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (0.956252ms)
✔ rejects stale revisions and replays commands without a second mutation (3.107494ms)
✔ gates certification on attribution, coverage and exact reconciliation (2.614462ms)
✔ certifies the exact box score and preserves certified clip and score revisions (7.947883ms)
✔ checked-in UI fixture matches the server outputs (2.101258ms)
✔ reads period, clock and score from synthetic video at the contract media timestamps (4847.56741ms)
✔ interpolates running clocks and skips discontinuities (0.823363ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4938.21219
```
