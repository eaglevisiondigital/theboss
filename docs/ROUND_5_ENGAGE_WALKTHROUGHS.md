# Round 5 Engage and Video Doors verification

**R5-5 acceptance incomplete.** The branch starts at the partial Round 5 reconstruction, `1a713356bc51b1f3dfbb3f8b55682270cf1f846c`. GitHub returned HTTP 422 for the Round 3 walkthrough commit `8d7b2e7` and the Round 4 carryover commit `6bd7c05f`. Every walkthrough below began unproven in this round. BOSS is not live and is not processing funds.

The R5-3 bounded preview check found a working loopback public page, a login redirect for protected pages, and only the managed SSH port 22 portal. The environment supplied neither an owner-visible HTTP URL nor a hosted synthetic backend with signed sessions. Reproduction starts at the attempted preview: protected routes require a signed session, and the cloud portal lists only SSH. The workflow actions below identify where each hosted replay resumes. A blocked run is a failed acceptance item, with no product failure inferred from missing infrastructure. The checks used synthetic data.

| Pack and workflow | Closing status | Replay and supplemental local evidence |
| --- | --- | --- |
| 1. Event creation, RSVP capacity and waitlist promotion | Still failing, hosted session unavailable | Create a team event with capacity one, RSVP as two eligible participants, then decline as the first and verify the second is promoted. The local Team Coordination SQL fixture checks the capacity and promotion transitions. |
| 1. Time change with push record | Still failing, hosted session and isolated push subscription unavailable | Enable push as a participant, reschedule as organizer, then verify delivery history and device notification separately. The local fixture exercises the delivery record with a simulated provider outcome. |
| 1. Poll | Still failing, hosted session unavailable | Post a two-choice poll, vote as a participant, change the vote and verify the tally. The local fixture exercises poll voting. |
| 1. Photo and file post | Still failing, hosted session and isolated storage unavailable | Post a synthetic PNG and text file, open both as a teammate, and verify denial as an unrelated user. The local fixture checks storage authorization. |
| 1. Outdoor event weather | Still failing, hosted session unavailable | Set coordinates for a future outdoor event and compare its hourly forecast with an unconfigured event. Local application tests verify selection of the forecast period. |
| 1. Calendar subscription | Still failing, hosted session and reachable subscription URL unavailable | Create the private ICS URL, subscribe from a calendar client, change the event time, refresh and verify the same event updates. Local tests cover feed identity, cancellation, all-day dates and SQL token access. |
| 2. Offline quarter scoring and reconnect | Still failing, hosted session unavailable | Open a quarter as an authorized scorekeeper, go offline, record plays, reconnect and verify Game Center reflects the queued plays once. Local tests exercise queue replay, and SQL checks the 4–2 score projection and stale-version rejection. |
| 2. Background-check gate | Still failing, hosted session unavailable | Attempt the protected assignment before clearance, enter a valid synthetic clearance as the authorized operator, and retry. Local SQL covers pending denials, independence from unrelated clearance, and successful assignment after correct clearance. |
| 2. Bracket winner reaches schedule | Still failing, hosted session unavailable | Finalize a bracket game and check the winner in the next scheduled match. Local SQL checks finalized-result propagation into the final bracket match. |
| 2. Officials and scorekeeper feed Game Center | Still failing, hosted session unavailable | Assign separate synthetic officials and scorekeepers, then verify the assignment and score projection in Game Center. Local SQL covers active official projection, scorekeeper entry and rejection of an official lacking scorekeeper authority. |
| 2. Embed renders on an external page | Still failing, hosted widget and external parent origin unavailable | Configure a synthetic widget and place it in an iframe on the exact approved HTTPS origin. Observe rendering there and denial on another origin. Local tests exercise HTML response, exact frame-ancestor policy and denial behavior. |
| 2. Achievement on a player profile | Still failing, hosted session unavailable | Award a synthetic player a qualifying achievement, then view the profile with eligible access. Local SQL checks recognition creation and its link to the synthetic athlete achievement. |
| Video Doors. Separate team feeds and non-member denial | Still failing, hosted sessions and synthetic provider feeds unavailable | Set distinct feeds for two teams. Enter each team's Watch Live page as a dual-tag viewer and then as a non-member. Local SQL verifies the exact per-team URLs, cross-tenant denial, revocation and denial to an organization user lacking team access. |

## Provider verdicts

| Provider | Closing verdict and evidence |
| --- | --- |
| Veo | **FAIL for embed closure.** BOSS recognizes native Veo links and provides an external open link. Veo describes opening its match-share links in its own player and uses an RTMP ingest destination for custom website streaming. This supports the native-link fallback. It does not establish a universal iframe prohibition for the provider or demonstrate in-space play. Native provider headers could not be observed because the workspace proxy returned HTTP 403 on CONNECT. [Veo match sharing](https://support.veo.com/hc/en-us/articles/5312170523665-Live-match-notifications-and-sharing-in-the-Veo-app) · [Veo custom-destination setup](https://support.veo.com/hc/en-us/articles/27024186793745-How-to-livestream-to-a-custom-destination-using-Veo-Live) |
| Pixellot | **FAIL for embed closure.** Pixellot publishes a supported WebSDK iframe endpoint, which the application accepts for a project ID and an approved SDK media URL. It uses external open for consumer share pages. The local parser checks both forms. No synthetic provider project and media source were supplied for a hosted playthrough. The published iframe contract precludes a provider-wide forced-external verdict. [Pixellot WebSDK IFrame API](https://pixellot-web-sdk.pixellot.tv/v3/docs/guide/iframe-api/index.html) |

## Local verification

The existing Engage application tests passed 21/21 with
`node --import tsx --test tests/engage-parity.test.ts tests/engage-video.test.ts tests/engage-widget.test.ts`.
An additional 24/24 passed with
`node --import tsx --test tests/offline-score.test.ts tests/tournaments.test.ts tests/achievements.test.ts`.

Fresh PostgreSQL 17.11 ran with networking disabled and applied all 138
migrations. The local runner selected the suites below and exited after their
assertions. The ephemeral database was removed.

| SQL fixture | Passed assertions |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase6d_tournament.sql` | 22 |
| `phase6e_achievements.sql` | 28 |
| Total | 106 |

The local checks reproduced no defect requiring a build change.
