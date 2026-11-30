# R13-3 David-supplied build verification

Boss Stats is a basketball development preview and a planned Boss Engage add-on. It ships on its own schedule, independently of the Engage launch.

The verification ran on Round 12 closing head `a19bfb040b20befa2bf99bb81b445e92918630bf`, whose tested pipeline parent is `0abf3ef62f64b06db093157f03bf31b8fd472b80`. R13-1 landed at `35b7849a83f381bfb3419f46cc5ff688c3573549` before work began. The Round 13 fixtures extend only the named proof gaps. Their scripts and output are additive verification artifacts. [R13-1 establishment](https://github.com/eaglevisiondigital/theboss/blob/35b7849a83f381bfb3419f46cc5ff688c3573549/engage/video-stats/round13-autopsy/README.md) · [Fixture receipts, framing, and Phase 1 source check](source-checks.txt)

## Scorekeeper Confirm and team setup

**David-supplied items (a) and (b).** The authenticated Game Center in Chromium accepted a complete 0–24,000 ms SYNTHETIC scorekeeper game. The named extension adds the missing home `+3`, guest `+2`, and the AI-first score and jersey confirmation. The original SYNTHETIC fixture retains SHA-256 `7ee3a8253751caaa9448da8930c6eb76660de32755f5245563d77609904a59f4`. The extension's SHA-256 is `e2050fa06f315f82b3fad111a6fa88318466624f87f2ae58ec9d1849385e0c51`. The browser used the existing owning-team authenticated host. The standard Review service then processed the corresponding model events under the same actor and game scope. The proof driver supplies the human review commands explicitly and retrieves the official result with a separate certified-reader grant. The provisional Game Center actions affect the Scorekeeper journal. Authorized Review commands govern the official draft and box score. [SYNTHETIC extension](synthetic-scorekeeper-extension.json) · [Executed proof driver](scorekeeper-proof.mjs) · [Full SYNTHETIC ledger and Review audit](scorekeeper-output.json)

```sh
PLAYWRIGHT_MODULE=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs \
  node engage/video-stats/round13-build-verify/scorekeeper-proof.mjs
```

The command exited 0. Excerpts from its output follow.

```json
{"buttons":{"home":[1,2,3],"away":[1,2,3]},"finalProvisionalScore":{"home":8,"away":6}}
{"aiAgreesWithTap":["AI ONLY","MATCHED"],"aiDisputesTapValue":"VALUE CONFLICT","aiDisputesTapShooter":"SHOOTER CONFLICT","aiFirstConfirmedByTapAndJersey":["AI ONLY","AI ONLY","MATCHED"],"originalFiveStates":["MATCHED","VALUE CONFLICT","SHOOTER CONFLICT","SCOREKEEPER ONLY","AI ONLY"]}
{"basis":"scorekeeper-confirmed","labelCount":12,"confirmedScores":6,"pairedConfirmedScores":4,"unpairedConfirmedScores":2,"shotValue":{"correct":3,"compared":4},"shooterAttribution":{"correct":3,"compared":4}}
```

| SYNTHETIC protocol | Executed evidence |
| --- | --- |
| Tap the AI agrees with | The home `+1` opened `sk-2`. `sk-3` added two and `sk-4` took one away, both linked to `sk-2`. `sk-5` confirmed home jersey `11`, after which `ai-match` paired as `MATCHED` at two points. |
| Tap the AI disputes | `sk-6` for guest jersey `11` was three points against `ai-value` at two points, `VALUE CONFLICT`. `sk-7` was home jersey `24` against `ai-shooter` for home jersey `11`, `SHOOTER CONFLICT`. |
| AI candidate the scorekeeper confirms | `ai-missing-score` stayed `AI ONLY` after the home `+1` at 14,500 ms with unknown identity. Shooter confirmation at 14,800 ms resolved home jersey `11` to `cedars-11`, making it `MATCHED`. Authorized Review confirmed `ai-missing-score` as event revision 2 with one point and `cedars-11`. |
| AI candidate the scorekeeper corrects | On `ai-value`, authorized Review logged `Scorekeeper Game Center label sk-6 resolves VALUE CONFLICT`, changed the draft from two to three points, returned pending event revision 2, then confirmed the corrected event at revision 3. The separate `ai-shooter` correction and confirmation also succeeded. |
| Unpaired and unconfirmed cases | The baseline produced `SCOREKEEPER ONLY` and `AI ONLY` as distinct rows. The final script retains two unmatched confirmed scoring entries and one unconfirmed team-only score. Review assisted the additions and confirmed the game at run revision 14, with draft 5–2 and certified 8–6. |

The ledger lists the action and label ID for all 12 entries. All six shooter-bearing actions emit a label with `source: "scorekeeper-confirmed"` and the action's jersey, roster identity and current value. The harness uses the six active confirmed scores, pairing four with an AI candidate. The deliberate value and shooter disputes explain the respective 3/4 comparisons. [SYNTHETIC label and audit output](scorekeeper-output.json)

The browser-reported team setup carries both colors and roster revisions. One jersey number on two teams resolved as quoted below.

```json
{"teamId":"cedars","side":"home","playerId":"cedars-11","jerseyNumber":"11"}
{"teamId":"creek","side":"away","playerId":"creek-11","jerseyNumber":"11"}
{"abstentions":[null,null,null,null]}
```

Abstentions cover unreadable and unknown colors, missing numbers, and a duplicated jersey number within one roster. Attribution in the first three cases needs an independently legible declared color and a uniquely resolved jersey. A duplicate within one roster needs independent identification of the player at the moment of the action before a unique attribution can be supported. [SYNTHETIC setup and attribution](scorekeeper-output.json)

## AI autonomy and optional fouls

**David-supplied items (c) and (d).** The committed [SYNTHETIC observation and counted-vs-waved-off sequence](../round11-autonomy/synthetic-sequence.json) verified value, ruling, and draft-point consequence. `node engage/video-stats/round11-autonomy/prove.mjs` exited 0 and emitted the [full SYNTHETIC output](autonomy-output.json).

```json
{"shotValue":{"agree":6,"compared":6,"knownValueCases":5,"expectedAbstentions":1},"basketOutcome":{"agree":6,"compared":6},"draftPointConsequences":{"agree":6,"compared":6}}
```

| SYNTHETIC media ms | Shot value | Official-count judgment | Draft points |
| ---: | --- | --- | ---: |
| 1,200 | 2 | COUNTED | 2 |
| 2,800 | 3 | COUNTED | 3 |
| 4,400 | 1, free throw | COUNTED | 1 |
| 6,000 | INDETERMINATE | UNRESOLVED | 0 |
| 7,600 | 3 | WAVED OFF | 0 |
| 9,200 | 2 | UNRESOLVED | 0 |

The structured vocabulary emitted `BASKET COUNTED`, `BASKET COUNTED`, `BASKET WAVED OFF` and optional `FOUL REPORT` with jersey `00`. The output includes `"foulOmissionPreservesShotResults": true` and `"wavedOffDraftPoints": 0`, plus pending-to-excluded authorized Review evidence for the waved-off make. The complete scorekeeper game contains zero foul actions. Optional foul attribution has no acceptance or accuracy gate. [SYNTHETIC autonomy output](autonomy-output.json) · [SYNTHETIC game ledger](scorekeeper-output.json)

Direct release-context, referee pose, hands and jersey-digit recognition from raw pixels remains **SPECIFIED**. It needs a fixed, elevated, wide recording with timestamped independent labels covering legible and obscured gestures, counted and waved-off baskets, release context and ambiguous restarts. Optional foul attribution additionally requires independently legible jersey digits and team cues. Direct display of interpretive autonomy judgments inside the inherited Phase 1 Review screen retains the named preview integration remainder. That screen would need to show the pending made-but-waved-off event at zero draft points, record its exclusion, and retain zero points in the official score. Authorized Review projection and exclusion already have SYNTHETIC evidence, and the additive Game Center renders the judgment. [R12-3 autonomy remainder](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) · [Fresh Chromium presentation output](scorekeeper-presentation-output.txt)

The framing source at `engage/video-stats/round11-autonomy/framing-amendment.md:5` and the intake at `engage/video-stats/round11-accuracy/readiness-pack/intake-for-david.md:22` match verbatim. The intake blob at the re-issued head `03f6194797e71a4f968718efd91425a83bfa053a` is `b7c47ffef24fff687223720d427687d3ec25e1b7`.

> the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.

[Committed framing source](../round11-autonomy/framing-amendment.md) · [Committed intake](../round11-accuracy/readiness-pack/intake-for-david.md#game-and-film) · [Readback](source-checks.txt)

## Manual entry and permissions

**David-supplied item (f).** The committed [SYNTHETIC no-video fixture](../round12-manual-entry/synthetic-games.json) SHA-256 remained `da5d35a0c9dd63f9b9942c9388fae89dfb96de5d536757ab8550d8a99a294a58`. The named overlay supplies the missing same-organization opposing administrator as a trusted grant and identifies the distinct existing scorekeeper-certified game used in season aggregation. The commands below each exited 0. [SYNTHETIC overlay](synthetic-manual-extension.json) · [SYNTHETIC original-service output](manual-output.json) · [SYNTHETIC browser and restart output](manual-browser-output.json) · [SYNTHETIC extended permission and season output](manual-season-output.json)

```sh
node engage/video-stats/round12-manual-entry/prove.mjs engage/video-stats/round12-e2e
node --no-warnings engage/video-stats/round12-manual-entry/browser-proof.mjs
node engage/video-stats/round13-build-verify/manual-season-proof.mjs
```

Access verification checked both read and command scopes through the service. Authentication establishes the principal. Trusted server role assignments are then matched to the exact game organization and owning team. An owning-team coach or administrator can read, submit and correct. The listed parent administrator has the sole eligible grant on the fixture's parent-run team. The Phase 1 owning-team boundary likewise requires a matching organization and team and a trusted `scorekeep` grant. [Manual authorization](../round12-manual-entry/manual-entry.mjs) · [Scorekeeper authorization](../round11-scorekeeper/scorekeeper.mjs)

| SYNTHETIC actor | Read | Submit and correct |
| --- | --- | --- |
| Player, same organization and owner team | `FORBIDDEN_ROLE` | `FORBIDDEN_ROLE` |
| Unlisted parent of the coached team | `FORBIDDEN_ROLE` | `FORBIDDEN_ROLE` |
| Opposing coach, same organization | `FORBIDDEN_TEAM_SCOPE` | `FORBIDDEN_TEAM_SCOPE` |
| Opposing administrator, same organization | `FORBIDDEN_TEAM_SCOPE` | `FORBIDDEN_TEAM_SCOPE` |
| Administrator, different organization | `FORBIDDEN_TEAM_SCOPE` | `FORBIDDEN_TEAM_SCOPE` |

The rejected submissions preserved an empty journal. The rejected corrections preserved revision 1. Browser proof independently returned HTTP 403 for the player, unlisted parent, and opposing coach, and HTTP 401 without authentication. The same-organization opposing administrator was verified through the service with a real scoped administrator grant. Existing inaccessible or unqualified video cases returned `NO_VIDEO_REQUIRED`. [SYNTHETIC service and browser receipts](manual-season-output.json) · [SYNTHETIC HTTP output](manual-browser-output.json) · [SYNTHETIC no-video and correction controls](manual-output.json)

Coach, administrator, and listed parent administrator each completed an official `MANUAL ENTRY` game at 9–4. Roster resolution was `["home","11","h1"]`, `["home","27","h2"]` and `["away","11","a1"]` in each submitted game. A linked correction by the administrator produced 8–4. The original entry retained its actor, role and counts. The retry preserved both journal entries. Chromium repeated the coach entry at 1280 px and administrator correction at 390 px. SQLite restart read back the following history.

```json
[{"entryId":"manual-1","actorRole":"coach"},{"entryId":"manual-2","actorRole":"administrator","correctsEntryId":"manual-1"}]
```

[Full SYNTHETIC entries and correction history](manual-season-output.json) · [SYNTHETIC browser and SQLite readback](manual-browser-output.json)

### Season aggregation with per-game provenance

The canonical certified game was read from Round 12's exact committed result for `r2-full-synthetic-game`, with canonical media SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd` and certified result SHA-256 `48a320db7cf0acdb4a6fb03b9845114b3bda6cc148dff7efd65bfd33a4e3a367`. The two required games yielded 24–8. The separate three-game run used the same two results plus the repository's distinct `demo-game`, freshly reviewed and certified by owning actor `demo-scorekeeper` through the standard Phase 1 service. The trusted caller used that actual certification's `scorekeeper-confirmed` provenance. The per-game IDs and actor audit identify its source independently of the additive Game Center tap labels. An attempt to supply two official revisions for the same game returned `MULTIPLE_OFFICIAL_RESULTS_FOR_GAME`. [SYNTHETIC aggregate and audited inputs](manual-season-output.json) · [Canonical confirmed record](../round12-e2e/confirmed-box-score.json)

| SYNTHETIC game | Provenance | Game points, home–away | Away player `a1` contribution |
| --- | --- | ---: | ---: |
| `r2-full-synthetic-game` | `AI-confirmed` | 16–4 | 4 |
| `demo-game` | `scorekeeper-confirmed` | 4–1 | 1 |
| `synthetic-no-video-coach` | `MANUAL ENTRY` | 8–4 | 4 |
| Three-game total | Three per-game sources retained | 28–9 | 9 |

## Presentation check

The supplied simulation's receipt is 73,849 bytes and SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`. The source and Chromium comparison confirmed Game Center terminology, dark charcoal panels, rounded cards, Segoe UI, and the orange accent `#ff6a00`. The scorekeeper Game Center uses the provisional team score cards and the scoring toolbar. It renders the waived-off explanation at zero draft points. The manual Game Center uses a shared 14 px-radius score panel, `#26262c` border, named team rows and separate entry, history and season views. The simulation uses a shared score header with quarter and clock context, an Engage sidebar, a box score and full season leaders context. Deviations are the scorekeeper's separate warm score cards and `#34343b` neutral border, and the standalone previews' missing common Engage sidebar and season leaders context. The manual preview shows season team totals with provenance, and omits the simulation's in-game clock and quarter strip on its no-video Game Center. [Source comparison](source-checks.txt) · [Scorekeeper browser output](scorekeeper-presentation-output.txt) · [Manual desktop and mobile browser output](manual-browser-output.json) · [Round 2 design reference](https://github.com/eaglevisiondigital/theboss/blob/ffe5cdcfd27dc09e3bb07a37eb4e472a91b68730/engage/video-stats/review-preview/round2-polish.md) · [Round 3 presentation verification](https://github.com/eaglevisiondigital/theboss/blob/1f73791bd30ea60d143a14d863b3a3fd6451e78e/engage/video-stats/round3-polish-integration/README.md)

```sh
PLAYWRIGHT_MODULE=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs \
  node engage/video-stats/round11-scorekeeper/browser-proof.mjs
```

The command exited 0. Quoted output:

```text
SYNTHETIC review bridge: a made-but-waved-off autonomy sidecar remains visible with 0 draft points
SYNTHETIC mobile 375 × 812: stacked teams, no horizontal overflow, 44 px or taller scoring control
```

## Manual-entry CONTRACT CHANGE FLAGGED

The Phase 1 decision remains with David. The manual record family and proof stay layered. No additional clause was flagged. The controlling R12-2 record carries the exact clauses and ruling request below. [R12-2 verbatim disposition](../round12-manual-entry/README.md#contract-change-flagged--round-11-disposition-carried-verbatim) · [Round 11 decision request](../round11-acceptance/manual-no-video-charter.md#decision-requested) · [Frozen source check](source-checks.txt)

> | Contract | Current clause and proposed change |
> | --- | --- |
> | Game and source | Phase 1 requires a qualified fixed-view stats source and a watch source. The video Review run derives the owning team from that stats source. Add a distinct manual-no-video game stats path whose owner comes from the trusted Engage game binding and whose eligibility is checked server-side for that specific game. A game with existing video remains outside this path, including when its video is inaccessible or its stats feed is unqualified. [Frozen game and roster validator](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L16-L56) · [Frozen Review run creation](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L53-L76) |
> | Timeline and provenance | The v1 event requires a source ID, media time within the source segment and a model or reviewer origin. Even a manual scoreboard anchor is media-bound. Add a separate game-keyed human-entry record and correction contract with explicit manual-no-video provenance, actor, time of entry, team, roster identity where applicable and revision. Use actual game timing when supplied and leave unavailable timing absent. The record carries no invented footage, media timestamp, OCR anchor or clip. [Frozen event, anchor and review-command validators](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L100) · [Frozen Review add path](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L140-L168) |
> | Official output and season totals | The v1 official box score comes from confirmed events and a coverage-reviewed, exact-score video certification. Add a game-keyed official manual result with the same roster and team-total integrity, explicit manual-no-video provenance, and auditable correction revisions. Season aggregation needs one active official result per game. Count eligible official manual results once and define replacement when video later becomes available so the season never counts both versions. Preserve video review, human certification, qualified-source and clip rules on the video path. [Frozen certification](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L129-L139) · [Frozen official snapshot and revision](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L171-L189) · [Frozen score reduction and output](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/box-score.mjs#L23-L55) |
>
> David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.

## Per-item closing states

| David-supplied item | Round 12 state | R13-3 closing state and evidence |
| --- | --- | --- |
| Scorekeeper Confirm | BUILT AND PROVEN SYNTHETICALLY, with reverse transitions and complete-game proof absent | **BUILT AND PROVEN SYNTHETICALLY**. Complete authenticated 24-second game, both sides `+1/+2/+3`, 12/12 journal-label correspondence, both dispute types and AI-first confirmation. Authorized owning-scorekeeper Review records confirmation and correction of model events and certifies 8–6. [Output](scorekeeper-output.json) |
| Team setup | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. Both declared colors and rosters resolve the same `11` to distinct players; all four ambiguous/unreadable controls abstain as specified. [Output](scorekeeper-output.json) |
| AI autonomy and framing | BUILT AND PROVEN SYNTHETICALLY at the structured-observation layer | **BUILT AND PROVEN SYNTHETICALLY** at the structured-observation layer, with 6/6 each for value, judgment and points. Raw-pixel recognition remains **SPECIFIED**. Direct human-readable judgment rendering in the inherited Review screen retains its documented integration remainder. Verified framing text is ready for R13-4. [Output](autonomy-output.json) · [Framing readback](source-checks.txt) |
| Fouls scoped optional | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. Optional signal `00` emitted in its established exercise. The proof reports `foulOmissionPreservesShotResults` and the full Game Center fixture ran without a foul. Fouls have zero gates. [Autonomy output](autonomy-output.json) · [Game output](scorekeeper-output.json) |
| Manual entry | BUILT AND PROVEN SYNTHETICALLY, with same-organization opposing administrator and scorekeeper-confirmed aggregate composition absent | **BUILT AND PROVEN SYNTHETICALLY**. Three authorized submissions produced 9–4, the linked correction produced 8–4, all specified denials returned their exact codes, and the three-game 28–9 aggregate retained all three provenance labels at game, team, and player levels. [Output](manual-season-output.json) · [Restart history](manual-browser-output.json) |
| Manual-entry frozen-clause disposition | CONTRACT CHANGE FLAGGED | **CONTRACT CHANGE FLAGGED**. Source eligibility, timeline and provenance, and official output/season totals decision carried verbatim above. [Governing decision](../round11-acceptance/manual-no-video-charter.md#decision-requested) |

Real accuracy remains 0/7, UNPROVEN, awaiting the Calvary film, independent stat book, and timed human review.
