# Boss Stats Round 2 integration

The basketball post-game development preview starts at frozen v1 contracts `bbd620f4d197cc66040d37e0eb880a02408990d7`. The five audit verdicts landed at `d47586b0443406fd74eeb4b8e86c7b54636c1996` before integration began.

| Order | Audited source head | Integration commit |
| --- | --- | --- |
| 1. Ingest | `af584142fcd98c723756b823fccb746ee362f33a` | `e31ac4e073b4ad7191d9210ab41504c2682551d1` |
| 2. Scoreboard OCR | `bd8c2aaf7e3f1170036f755269896437d01d5bb7` | `a6c9e652ef0cdcf34010b4cba27f00a326ee6f71` |
| 3. Shots | `43e27e40d5d6c98592b34e483ea8844e749e5304` | `a810e1261acd3549913d8a4169915229648675a5` |
| 4. Review | `e2324c3f82cdd3801d9ebea74badddf6ed4c5e07` | `49a05e00db63f9700318763e3ac5c4cd010ae5c2` |
| 5. Accuracy | `a9034d840386962ac12083a75dcae271addb2b80` | `faffdc9efebabee440338390495c209ee1cbc0c7` |
| 6. Review polish | Presentation `e43b2923a374c40f0bd2f68752dd451719c76691`, record `ffe5cdcfd27dc09e3bb07a37eb4e472a91b68730` | `7b7ba36d7a0a8afa2ee3338029dee3249f72d1ac`, plus final record wording in wiring commit |

Component diffs were committed in order. Historical Phase 1 generated evidence remains on the Phase 1 accuracy branch. The integrated preview runs via `post-game.mjs`, which returns a draft review run from the attached game and media. The polished screen accepts that run and applies existing review commands and certification.

## Audit dispositions

The following fixes landed in `c6ec300fc385654f02b04b243a9d0afc85220e80`.

| Audit finding | Disposition |
| --- | --- |
| Ingest accepted non-video bytes and depended on host permissions and a revision-checked save. | The local preview host checks owning-team scorekeeper grants, probes media before publishing an attachment and saves with compare-and-set. Connected-channel checks remain on the ingest path. |
| OCR and shot components could read unrelated paths or decode a short recording as a longer segment. | The pipeline resolves the selected attachment through the trusted host, verifies uploaded SHA-256, checks video duration and passes the same path to both decoders. The shot decoder drops frames past the qualified segment. The browser verifies upload digests and uses the attached video ID for YouTube. |
| The same known backing media could be both watch and stats. | Ingest, pipeline and review reject collisions by digest or provider and locator. Fixed-view qualification remains an explicit host/scorekeeper decision. |
| OCR propagated undeclared event properties and interpolated a clock increase. | Model inputs at the sync and review boundaries enforce v1 event/confidence keys, and sync rejects upward interpolation. OCR and shots reject duplicate anchor IDs. |
| Shots accepted a roster ID without jersey evidence, including a duplicate number. | Trusted release evidence must provide a side, a positively scored jersey and a unique roster match. Ambiguous or missing evidence emits null player, zero player confidence and a review flag. |
| Review admitted model-authored team-only status, ambiguous events carrying an existing player ID and extra schema fields. | Review rejects those imports before creating the run. An authorized reviewer can correct to team-only with a reason. Stale protection, replay, coverage and score reconciliation tests still pass. |
| Accuracy omitted matched shooter metrics, confidence, scoring coverage, unattributed events and review-time measures. | The harness grades identifiable matched shooters and reports draft/official reconciliation, anchor confidence, unattributed event evidence, one-to-one scoring coverage when references are supplied and measured review duration. |

## Open items

- Automated player tracking, jersey OCR and identity re-acquisition are unimplemented. The release-evidence adapter is available to the development preview and unresolved shots reach the scorekeeper.
- The YouTube route verifies connected-channel ownership and accepts an injected authorized local media resolver. Actual organization authorization, provider media resolution and persistent review state remain host integration work.
- Dedicated shot coordinate fields would require a v1 contract change. Integration retains calibrated zone flags and leaves `contracts.mjs` untouched.
- The synthetic run provides engineering evidence. Real-game agreement and pilot thresholds await the Calvary film and human stat book.

## Verification

The integrated preview runner executed `node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs` under Node v24.22.3. All 30 authored tests passed. The independent bare `node --test` discovery also includes a fixture helper. The mini-game smoke generated 4 draft attempts and 11 OCR anchors, then certified 4–1. The focused browser run and full synthetic game are recorded by R2-3.

[Full integrated test output](test-output.txt)
