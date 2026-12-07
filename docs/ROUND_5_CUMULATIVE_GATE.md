# Round 5 cumulative candidate

**Round acceptance INCOMPLETE.** BOSS is not live and is not processing funds. The base is the published [R5-1 partial RECONSTRUCTION](ROUND_5_BASE_RECONSTRUCTION.md) on `build/r5-1-base-reconstruction` at `1a713356bc51b1f3dfbb3f8b55682270cf1f846c`. It establishes the published Round 2 integration and Decision #67. The original cumulative Round 3 head `6a64675e` and the named Round 3 and Round 4 handoff heads returned HTTP 422 and were absent from fetched histories. The reconstruction's results leave Round 3 equivalence open.

## Integrated handoffs

| Handoff | GitHub branch and integrated head | Closing evidence |
| --- | --- | --- |
| R5-2 | `build/r5-2-visual-fidelity` at `09865b096024752b1b9c824b317e4f8489b38d9b` | Visual refinements integrated. Chromium synthetic component checks verified a compact three-column board, initial Donate and Spin controls, tile states, the simulated hold interaction, and Discounts navigation and Home layout. Overall Board and Home fidelity remain open, along with opened panels, tab bodies and the standalone B+ artwork. [Comparison record](ROUND_5_VISUAL_FIDELITY.md) |
| R5-3 | `build/r5-3-hosted-acceptance` at `1ed24c61f47bd3371902b75ebacb389545cc2e19` | Local signed RLS, fundraising economics and noncash Wallet evidence recorded. Eleven hosted function checks remain open at the preview prerequisite. Dedicated Fan Experience and Sponsors and Advertising implementations remain missing. [Hosted acceptance record](ROUND_5_HOSTED_ACCEPTANCE.md) |
| R5-4 | `build/r5-4-decisions-reconstruction` at `4c8b43cf8e2799ae3158463fefadd8536885fa8b` | The source audit is recorded. Each of Decisions #68–#72 remains UNDERIVABLE because the sources lack attributable decision-to-requirement evidence. [Derivation record](ROUND_5_DECISIONS_68_72_RECONSTRUCTION.md) |
| R5-5 | `build/r5-5-engage-closure` at `2026adc290b535575be5281cbf05984cedcdcb7f` | Local Engage rechecks passed. Thirteen hosted walkthroughs remain open, including Veo and Pixellot playback closure. [Walkthrough record](ROUND_5_ENGAGE_WALKTHROUGHS.md) |

Six inline mockups and icons were visible. The bundle lists `boss-bucks-discounts-mockup.jpg`, `boss-bucks-icon.jpg`, `boss-plus-icon.jpg`, `boss-money-board-mockup-1.jpg`, `boss-money-board-mockup-2.jpg`, and `boss-money-board-mockup-3.jpg`. The previews depict Discounts Home, the Bucks icon, the Plus icon and three Money Board variants. Attachment filename metadata was unavailable, so the three Money Board images could not be independently mapped to their numeric filenames.

Git integrated the handoff heads without behavior conflicts. The migration inventory matches R5-1. The held website package and draft migration are outside the candidate.

## Consolidated gate

The application and SQL runs used the consolidated code and schema at
`ba5cf1fc4d8e1c129f421e211762e407ed6a32f2`. This record is the only subsequent change.

| Gate | Reported Round 3 baseline | Fresh Round 5 result |
| --- | ---: | --- |
| Application tests | 756 passed | 753 passed, 0 failed, 0 skipped |
| Typecheck | Passed | Passed |
| Lint | Passed | Passed with zero warnings |
| Build | Passed | Passed |
| Targeted PostgreSQL assertions | 143 passed | 143 passed |
| Supplemental Decision #67 assertions | 35 passed | 35 passed |
| Preview guard tests | 4 passed | 0 run. The Round 3 guard suite is unavailable in the reconstruction. |
| Signed-session hosted integration | 9 passed | 0 run. The environment exposed SSH port 22 only and offered no signed synthetic owner-visible HTTP preview. |
| Supplemental signed-session local PostgreSQL assertions | — | 14 passed using nine signed synthetic identities |

Application validation used Node v24.22.3, the format-only CI fixture and a loopback origin with `npm ci --ignore-scripts --no-audit --no-fund` and `npm run validate`. The disposable PostgreSQL run used version 17.11 at the CI-pinned image digest with networking disabled. The targeted runner applied 138 migrations and exercised the same eight baseline suites plus Decision #67 and the R5-3 synthetic signed-session test.

| PostgreSQL suite | Passed assertions |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase3a_family_hub.sql` | 12 |
| `phase8a_discounts_discovery.sql` | 17 |
| `global_fundraising_card_economics.sql` | 27 |
| `money_board_grouped_core.sql` | 31 |
| **Targeted total** | **143** |
| `decision_67_quarantine.sql` | 35 |
| `round5_signed_sessions.sql` | 14 |

The local signed suite confirmed non-bypass RLS for an Org A subject, merchant exclusion from youth and family rows, expired and modified token rejection and a guardian positive control. R5-3's bounded preview attempt yielded no owner-visible HTTP route and the available repository state did not provide a synthetic hosted issuer compatible with application authentication. The consolidation used the local SQL evidence only.

## Regression attribution

The first combined application run reproduced a Discounts navigation assertion failure introduced by R5-2 at `d4d301e7780c63c3783df51c1fb14ac2a39697e1`. The test expected raw link text without an SVG between the opening anchor and its label. The verified R5-2 follow-up `09865b096024752b1b9c824b317e4f8489b38d9b` updated the assertion to check the same accessible labels, destinations and current-page state with the approved icons present. The fresh final application run cleared the failure.

No remaining failures or count losses were observed on gates executable at the R5-1 partial RECONSTRUCTION. The three-test application deficit was present before R5-2 through R5-5, and the missing original commit prevents individual test attribution. The missing preview guards and hosted integration are inherited evidence and environment gaps. Round 3-equivalent regression coverage remains incomplete.
