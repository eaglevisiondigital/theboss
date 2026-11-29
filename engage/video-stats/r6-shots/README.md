# Boss Stats Round 6 Shots

**STILL DEVIATES.** The basketball post-game development preview inside Boss Engage passes all 10 reconciled Shots inventory checks and all three current SYNTHETIC browser checks. The calibrated optical path gained short ball occlusion recovery. General footage-derived shooter tracking and exact replay of the historical Round 4 screenshot set remain open.

## Checkout and material

`origin` is `https://github.com/eaglevisiondigital/theboss.git`. R5-6's [closing record](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/run-record.md) names `55727aba184a2da2c428c218579ed5e8f6051aa3` as its tested pipeline head and its parent `728437db38949e6b51aa47cd279416b81f8eec84` as its integrated application head. The Round 6 branch starts at the tested pipeline head.

```text
$ git ls-remote --exit-code origin refs/heads/codex/engage-ai-stats-r5-accuracy
55727aba184a2da2c428c218579ed5e8f6051aa3	refs/heads/codex/engage-ai-stats-r5-accuracy
$ sha256sum <attached BOSS_Basketball_Simulation.html>
016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17  BOSS_Basketball_Simulation.html
```

The canonical SYNTHETIC game was rebuilt using the R2 renderer from `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The renderer exited zero and returned this byte-identity receipt.

```text
{"durationMs":48000,"mediaBytes":79057,"mediaDigest":"deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd"}
```

## Reconciled inventory

[R2-1](https://github.com/eaglevisiondigital/theboss/tree/d47586b0443406fd74eeb4b8e86c7b54636c1996/engage/video-stats) issued the ten-item inventory and a **DEVIATES** component verdict after its passing test checks. [R3-1](https://github.com/eaglevisiondigital/theboss/tree/bc67b26882513d08fefffc3ad7c265b738f02c4d/engage/video-stats/round3-remediation) kept the component deviation open after seven passing targeted tests. [R5-1's reconciliation](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md#shots) confirms those seven tests comprised four original cases and three added cases. The other six original cases ran in integrated coverage. R5-1 and [R5-2's evidence](https://github.com/eaglevisiondigital/theboss/tree/21c34cdce782745b3515f75137879721bb7eb95b/engage/video-stats/r5-shots) report 10/10 on the reconciled inventory, plus the open work below. The five R4 commit heads are now advertised by GitHub. The R5-2 record explains the discrepancy with the original local-only claim.

| # | Reconciled R2-1 item | R3 scope | Round 6 closing evidence |
| ---: | --- | --- | --- |
| 1 | requires a separate watch source and qualified stats source | Integrated | **PASS**. Source guard and digest-bound browser playback. `contracts.mjs:21–56`. |
| 2 | applies org, owning-team and explicit scorekeeper policy on the server | Integrated | **PASS**. Policy test and the same media endpoint returning HTTP 200 for the owning scorekeeper and 403 for a different team. `review.mjs:20–33,48–62,95–103`. |
| 3 | rejects stale revisions and replays commands without a second mutation | Integrated | **PASS**. Revision and command replay test. `contracts.mjs:89–99`, `review.mjs:125–157`. |
| 4 | gates certification on attribution, coverage and exact reconciliation | Integrated | **PASS**. Service test and rejected premature browser confirmation for the SYNTHETIC ambiguous attempt. `review.mjs:143–182`. |
| 5 | certifies the exact box score and preserves certified clip and score revisions | Integrated | **PASS**. Service test and the SYNTHETIC browser certification preserving the null player in the unattributed row. `review.mjs:143–203`, `box-score.mjs:28–56`. |
| 6 | checked-in UI fixture matches the server outputs | Integrated | **PASS**. Checked-in output comparison. `review.mjs:95–122`, `box-score.mjs:28–56`. |
| 7 | detects and projects attempts from rendered fixed-view RGB trajectories | Targeted and integrated | **PASS**. Scoped v1 emission and duplicate anchor rejection. `contracts.mjs:59–87`, `shot-draft.mjs`. |
| 8 | keeps outcome and attribution uncertain when the descending ball is obscured | Targeted and integrated | **PASS**. Occluded descents retain unknown outcome and null identity. The attribution checks also reject a missing read, zero-confidence evidence and duplicate roster numbers. `contracts.mjs:59–75`, `shot-draft.mjs`. |
| 9 | separates two shots when the tracked ball stays visible between attempts | Targeted and integrated | **PASS**. Distinct media timestamps after a continuous rebound. `contracts.mjs:59–72`, `shot-draft.mjs`. |
| 10 | decodes an encoded post-game clip and emits v1 attempts at media timestamps | Targeted and integrated | **PASS**. Segment bounds and encoded timestamps. Additional SYNTHETIC optical checks include brief and sustained occlusion captures. `contracts.mjs:21–76`, `shot-video.mjs`. |

R3 remediated trusted source provenance, anchor uniqueness and positive roster evidence in `c6ec300fc385654f02b04b243a9d0afc85220e80`. R4 added watch/stats collision rejection to both Shots entry points in `2171d655df475a3b9bfaf8edfad13b507e0b5d35`. The integrated provenance check rejects a mismatched resolver ahead of decoding, and the opt-in optical observer continues to abstain when evidence is insufficient. The frozen contract file comparison against `bbd620f4d197cc66040d37e0eb880a02408990d7` was empty for `contracts.mjs`, `box-score.mjs`, `fixture.mjs`, `synthetic.mjs` and `ui-fixture.v1.json`.

## Still-deviating items

| Item | Failure history and Round 6 disposition |
| --- | --- |
| General footage-derived continuous player tracks, jersey reacquisition and release-to-track association. Architecture ruling 5, nullable roster-backed identity in `contracts.mjs:59–75`. | R2-1 found caller hints and no automatic tracking. R3's `8fc4867f3af34189e25822c2e2e2cda7a870f9d3` proved persistence and reacquisition on supplied observations. R4's `2171d655df475a3b9bfaf8edfad13b507e0b5d35` added a calibrated, color-component approach. R5's `af959829e9a8545d154152170e5926a27cd62126` required repeated near-ball evidence and separated jersey templates. The R5-1 canonical footage probe still had zero visible jersey evidence. Round 6 fix `4b8f6b470e6395294652e5683cfda85d83421aa8` carries only corroborated possession across a short missing-ball interval on a retained track, clears broken or conflicting tracks and requires a unique spatially consistent sighting with at least three possession samples. [Before the fix](occlusion-before.txt), the SYNTHETIC brief-occlusion regression failed because the detector omitted the 5,000 ms arc. It now resolves that arc to `a1` with SYNTHETIC confidence 0.65. The sustained dropout, proximity-only and duplicate jersey controls return null. **Remainder.** Color-component segmentation still cannot handle overlapping or non-separable jerseys generally, and calibrated templates and possession distance still need a labeled fixed-view validation set and general player/jersey observations from Lane 9. The byte-identical canonical game has no jersey pixels and the canonical footage-only proof again returned 16 SYNTHETIC arcs with zero named shooters. The contract can express unresolved identity throughout. |
| Historical Round 4 screenshot set | The original task summary reports two failures across three screenshots. The recovered R4-2 record at `50c19f9` names no screenshot or per-image result. `git ls-tree -r --name-only` at `da777a8`, `50c19f9`, `4821675`, `4e03c62` and `dff91ef` found no Shots or acceptance image files. R5-2 describes the same evidence absence and captured a fresh acceptance set, all passing. **FAIL to reproduce the historical set.** The available records do not show which original captures failed or what they displayed. The Lane 9 historical task record owns the missing screenshots or original assertions. The current captures below each have direct assertions. |

## Current browser acceptance

| Screenshot | Result and observed evidence |
| --- | --- |
| [qualified-stats-source.png](qualified-stats-source.png) | **PASS, SYNTHETIC.** Browser video bytes matched the digest of qualified `stats-1`. `watch-1` remained separate. Owner 200 and wrong team 403. Source collision, invalid qualification and wrong media bytes returned the named errors in the transcript. |
| [unique-tracked-shooter.png](unique-tracked-shooter.png) | **PASS, SYNTHETIC.** The 5,000 ms shot sought into the optical clip after a brief missing-ball sample. UI showed `#00 Demo Away One`, `a1`, confidence 0.65. The proximity-only and sustained-occlusion controls each produced a null player ID. |
| [ambiguous-jersey-unattributed.png](ambiguous-jersey-unattributed.png) | **PASS, SYNTHETIC.** Duplicate `07` left the model player null, flagged `ambiguous_jersey`, and initially blocked confirmation. The owning scorekeeper entered the reason, confirmed, attested coverage and certified revision 4 with the two home points in the separate null-player unattributed row. |

## Commands and output

The canonical clip is the round's comparison media. The independent browser scenario adds a deliberately rendered optical jersey and possession to a short control clip because the canonical clip has no visible jersey. All numeric claims from either are SYNTHETIC.

```bash
BOSS_MATERIAL_ONLY=1 node engage/video-stats/r4-e2e/prepare.mjs "$PWD" \
  /workspace/work/r6-shots-material /workspace/work/r6-shots-renderer
node --test --test-reporter=spec engage/video-stats/shot-draft.test.mjs
node --test --test-reporter=spec engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright/index.mjs \
  node engage/video-stats/r6-shots/acceptance.mjs engage/video-stats/r6-shots \
  /workspace/work/r6-shots-material/synthetic-game.mp4
```

All four exited zero. The component command returned `ℹ tests 9`, `ℹ pass 9`, `ℹ fail 0`. The integrated command returned `ℹ tests 38`, `ℹ pass 38`, `ℹ fail 0`. The Chromium command returned the canonical receipt and three named `"verdict":"PASS"` results. Complete [component output](shots.txt), [integrated output](integrated.txt) and [browser output](acceptance.txt) are committed with the captures.

For the before-fix probe, apply only the fixture and test diff from `55727aba..4b8f6b4` in a detached checkout of `55727aba`, then run `node --test --test-reporter=spec --test-name-pattern='reads a visible jersey' engage/video-stats/shot-draft.test.mjs`. It exited one with `ℹ tests 1`, `ℹ pass 0`, `ℹ fail 1` when the test tried to read the player ID of the missing SYNTHETIC 5,000 ms arc. The integrated test after the fix includes that same assertion.
