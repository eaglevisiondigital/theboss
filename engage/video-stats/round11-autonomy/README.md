# Round 11 AI autonomy and framing

Boss Stats is a basketball development preview and an add-on to Boss Engage. David-supplied product direction from November 29, 2026, at 8:19–8:24 p.m. CST calls for the AI to be accurate **on its own**, as close to fully automated as possible, during play and on video replay. Human validation stays because end-game scoring validation is the most precise. The owning team's authorized scorekeeper uses the existing human confirmation and certification path for official stats. [R11-1 establishment](https://github.com/eaglevisiondigital/theboss/blob/b0247776128fab11c6d8715d38afd64f4f799a2b/engage/video-stats/round11-autopsy/README.md)

## AI draft contract

`buildAutonomyDraft` takes the Phase 1 draft shots for a game and run, together with read-only stats-feed release, referee, restart and scoreboard observations. `processAutonomyPostGame` applies the same layer to the normal post-game video path. The evidence adapter supplies structured observations from the designated fixed stats source. Each observation has a scoped `organizationId`, `gameId`, `sourceId`, `observationId`, media timestamp and confidence. The layer rejects cross-scope evidence and duplicate observation IDs. The existing detector supplies the timestamped physical shot, basket trajectory and shooter identity on the game roster. The separate family watch stream remains outside analysis.

The additive `boss-stats.autonomy-draft` family emits one item per detected shot with `organizationId`, `gameId`, `runId`, `sourceId`, `eventId`, `mediaMs`, `side`, `playerId` and `physicalOutcome`. `side` and `playerId` preserve the Phase 1 attribution, including missing or ambiguous identities. The R11-2 reconciliation reads that scope and identity and the same exact value vocabulary, numeric `1`, `2`, `3` and the string `INDETERMINATE`. `valueBasis`, `valueConfidence` and `valueEvidence` record the observation behind the AI value. `outcome`, `outcomeBasis` and `outcomeEvidence` describe the officiating disposition independently of the physical flight. [Implementation](../autonomy-draft.mjs) · [Frozen Phase 1 event clause](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L76)

| Value | Observable basis |
| --- | --- |
| `1` | The official administers a dead-ball attempt, and the observed release footprint is behind the foul line and consistent with the calibrated court. A live-possession observation conflicts with this basis. |
| `2` | The release during live possession is at the rim or inside the arc, or a foot visibly touches the three-point line. The camera and court calibration must locate the release footprint. |
| `3` | The release during live possession is clearly outside the calibrated corner or arc line. |
| `INDETERMINATE` | Release context, footprint or the relevant line is unreadable or inconsistent. A ball-only projection or a bare legacy free-throw label cannot establish the value. |

The release evidence and the detector's calibrated release confidence each need a confidence of at least `0.75` for a known value. The emitted confidence is the lesser of the two inputs. These are implementation thresholds, separate from any measured accuracy. Scorekeeper taps and scoreboard increments play no part in the AI value decision.

| Ruling on the made basket | Observable basis and draft consequence |
| --- | --- |
| `COUNTED` | A readable scoring gesture follows the release, or a live opponent end-line throw-in and same-period OCR readings show only the shooting team gaining a basket's points. A made basket with a known value contributes those points to the draft. |
| `WAVED OFF` | The referee crosses and sweeps both forearms at the chest, or a visible pre-release dead ball leads to the same team restarting from the designated spot with same-period OCR showing no change in either score. The physical make stays in the review queue and contributes zero points. |
| `UNRESOLVED` | The physical make is unobserved, or the officiating evidence is missing, unreadable or contradictory. A made basket with this ruling contributes zero points pending human review. A physical miss retains its ordinary draft treatment. |

A response must occur after the shot release and before the earlier of the next release or `2,500` ms. The continuation path also checks an OCR anchor before the shot and an OCR anchor at or after the restart within that window. The restart, scoring gesture and OCR witnesses require `0.75` confidence. `processAutonomyPostGame` uses the post-game reader's OCR anchors. The authorized review-page adapter exposes the original physical outcome and the ruling next to the Phase 1 review event. The projection represents unresolved makes and waved-off makes as the existing incomplete Phase 1 outcome, preserving their queue entries while leaving them unscored. Review can exclude a waved-off basket or correct and confirm based on human evidence. [Implementation](../autonomy-draft.mjs)

## Referee-signal observations

The observation interface supports these visible motion patterns. Actual gestures depend on the league and officials. Unknown patterns remain unreadable under this contract.

| Event | Visible observation |
| --- | --- |
| `BASKET COUNTED` | Both arms raised in the three-point scoring gesture, or a scoring wrist flick with two fingers or one finger visible. The motion is recorded as the physical cue. Shot value is decided by the independent release analysis. |
| `BASKET WAVED OFF` | Both forearms visibly cross and sweep at the chest. |
| `FOUL REPORT` | The official faces the visible scorer's table and presents legible jersey digits in a reporting sequence. The observer supplies the exact digit string, including `00`. |

Foul reporting and any associated attribution are optional. An absent foul signal leaves the shot and scoring decisions identical. Team or roster attribution of a foul would require independently readable team cues in addition to the jersey sequence. The adapter can interpret the specified structured observations. Pixel-level recognition of a referee's arms, hands and finger digits, independent release context and restarts remains a specification remainder. Proving it requires a timestamped fixed-view sequence with independent event labels and examples of visible and obscured signals, scoring gestures, foul reports, rule variants and restart ambiguity. [Framing amendment](framing-amendment.md)

The additive review-page API carries a human-readable ruling and reuses the owning-team authorization and original review commands. The R11-3 proof checks the authorized queue response and the actual subsequent human exclude action. R11-2 owns presentation in the additive Game Center surface. Direct rendering in the inherited Phase 1 review screen is a preview integration remainder. [Proof](prove.mjs) · [Output](proof.json)

## SYNTHETIC proof

The named fixture uses authored fixed-view frame observations, including ball trajectories passed through the existing shot detector. The fixture's independently authored `reference` section is accessed only by the comparison and assertions. The test also uses the local Review service. All measured figures here are SYNTHETIC. The fixture SHA-256 is `c1dc776e041fa66b5196c0bcfd07dd85fa04bd8f241ef033a27f1d4b7c3297ce`. [Fixture](synthetic-sequence.json) · [Full command output](proof.json)

```sh
node engage/video-stats/round11-autonomy/prove.mjs
```

| SYNTHETIC event at media offset | Value and basis | Final draft ruling and basis | Draft points |
| --- | --- | --- | --- |
| `1200` ms | `2` `SHOT_ZONE_MIDRANGE` | `COUNTED` `BASKET_COUNTED` | `2` |
| `2800` ms | `3` `SHOT_ZONE_ABOVE_ARC_THREE` | `COUNTED` `BASKET_COUNTED` | `3` |
| `4400` ms | `1` `ADMINISTERED_FREE_THROW_BEHIND_LINE` | `COUNTED` `OPPONENT_END_LINE_RESTART_AND_OCR_INCREMENT` | `1` |
| `6000` ms | `INDETERMINATE` `THREE_POINT_BOUNDARY_UNREADABLE` | `UNRESOLVED` `NO_DECISIVE_OFFICIATING_EVIDENCE` | `0` |
| `7600` ms | `3` `SHOT_ZONE_ABOVE_ARC_THREE` | `WAVED OFF` `BASKET_WAVED_OFF` | `0` |
| `9200` ms | `2` `SHOT_ZONE_MIDRANGE` | `UNRESOLVED` `NO_DECISIVE_OFFICIATING_EVIDENCE` | `0` |

SYNTHETIC agreement is `6/6` for value, including five known values and one expected abstention, `6/6` for basket ruling and `6/6` for draft-point consequences. Draft totals are home `2`, away `4`. The local review output includes `Made basket · waved off`, keeps the event pending until human review, refuses an unauthorized family-role read, and records the owning team's subsequent exclusion. Additional SYNTHETIC assertions exercise contradictory indications, a waved-off continuation with no readable signal, cross-game observation rejection, and optional foul omission. [Command output](proof.json)

Zero Phase 1 contract changes are required for the additive layer and review projection. Real accuracy remains at `0/7` checks, waiting on David's Calvary fixed-feed film, independent stat book and timed human review. These SYNTHETIC observations carry no real-game accuracy estimate.
