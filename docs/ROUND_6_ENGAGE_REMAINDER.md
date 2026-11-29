# Round 6 Engage remainder

## Named Round 5 items and closing status

The GitHub head of `build/r5-5-engage-closure` resolves to `2026adc290b535575be5281cbf05984cedcdcb7f`. Its [walkthrough record](ROUND_5_ENGAGE_WALKTHROUGHS.md) names the following 13 open walkthroughs. The middle column preserves that record’s stated cause.

| Round 5 walkthrough | Round 5 cause | Round 6 closing record |
| --- | --- | --- |
| 1. Event creation, RSVP capacity and waitlist promotion | hosted session unavailable | Still gated. Needs signed synthetic organizer and participant sessions on a reachable preview. Local Engage Parity SQL replay covers capacity and promotion. |
| 1. Time change with push record | hosted session and isolated push subscription unavailable | Still gated. Needs signed synthetic sessions and an isolated browser push subscription and delivery endpoint. Local Engage Parity SQL uses a simulated provider result. |
| 1. Poll | hosted session unavailable | Still gated. Needs signed synthetic organizer and participant sessions. Local Engage Parity SQL exercises voting. |
| 1. Photo and file post | hosted session and isolated storage unavailable | Still gated. Needs signed synthetic sessions and isolated storage for upload and teammate read. Local Engage Parity SQL covers file authorization. |
| 1. Outdoor event weather | hosted session unavailable | Still gated. Needs a signed synthetic session and an accessible forecast provider or fixture in preview. Local Engage Parity application tests cover forecast selection. |
| 1. Calendar subscription | hosted session and reachable subscription URL unavailable | Still gated. Needs a signed synthetic session to create the feed and a URL the calendar client can reach. Local Engage Parity application tests and SQL cover feed behavior and token access. |
| 2. Offline quarter scoring and reconnect | hosted session unavailable | Still gated. Needs a signed synthetic scorekeeper session with browser offline and reconnect. Local offline-score tests exercise queue replay, and Engage Pack Two SQL checks score projection and stale-version rejection. |
| 2. Background-check gate | hosted session unavailable | Still gated. Needs signed synthetic assignment and clearance operator sessions. Local Engage Pack Two SQL covers the assignment gate and clearance scope. |
| 2. Bracket winner reaches schedule | hosted session unavailable | Still gated. Needs a signed synthetic tournament operator session. Local Tournament SQL covers result propagation. |
| 2. Officials and scorekeeper feed Game Center | hosted session unavailable | Still gated. Needs signed synthetic organizer, official and scorekeeper sessions. Local Engage Pack Two SQL covers scoped roles and score projection. |
| 2. Embed renders on an external page | hosted widget and external parent origin unavailable | Still gated. Needs a preview widget and a reachable approved HTTPS parent origin. Local Engage Widget application tests and SQL cover the widget response and frame-ancestor policy. |
| 2. Achievement on a player profile | hosted session unavailable | Still gated. Needs signed synthetic operator and eligible viewer sessions. Local Achievements SQL covers the linked recognition record. |
| Video Doors. Separate team feeds and non-member denial | hosted sessions and synthetic provider feeds unavailable | Still gated. Needs signed synthetic eligible and ineligible users and a synthetic feed for each team. Local Engage Video SQL verifies the per-team projection, cross-tenant denial and revocation. |

**Supply gap.** The Round 5 record and its owning commit do not identify the 20 gated tests, two unclosed groups, or one unclosed Playwright item described in the Round 6 bundle. It provides no mapping of those counts to these 13 walkthroughs or executable Playwright case. Those counts remain unverified. The 13 named walkthroughs above were all reviewed once against the available evidence. The hosted replay awaits an application-compatible synthetic session issuer and preview capability, coordinated with R6-2.

## Provider verdicts

| Provider | Round 6 evidence and remaining gate |
| --- | --- |
| Veo | The native shared-link external-open path passes the local parser check. Veo documents browser and app playback for shared links and a separate RTMP custom-destination setup. That documentation establishes the supported share flow and leaves iframe policy unspecified. The workspace proxy returned HTTP 403 on CONNECT to both `live.veo.co` and `app.veo.co`, before provider headers were available. In-space playback needs a synthetic Veo stream and a reachable signed preview. A forced-external verdict for the native link needs provider framing-policy evidence for that link. [Veo match sharing](https://support.veo.com/hc/en-us/articles/5312170523665-Live-match-notifications-and-sharing-in-the-Veo-app) · [Veo custom-destination setup](https://support.veo.com/hc/en-us/articles/27024186793745-How-to-livestream-to-a-custom-destination-using-Veo-Live) |
| Pixellot | The local parser check passes for the supported SDK iframe URL and the consumer-share external-open path. Pixellot publishes an iframe player that uses a project ID and a media source. The workspace proxy returned HTTP 403 on CONNECT to the WebSDK host. In-space playback needs a reachable SDK endpoint, a provisioned synthetic SDK project, a player-compatible synthetic media URL and a signed preview where the Watch Live team workflow can execute. [Pixellot WebSDK IFrame API](https://pixellot-web-sdk.pixellot.tv/v3/docs/guide/iframe-api/index.html) |

Both embed closures remain incomplete. The available evidence supports the configured paths but cannot establish either required final verdict.

## Fresh local replay

Application and database source came from the verified cumulative base `8fdde93b796338d9e04c3d598eafe8c3d429650b`. BOSS is not live and is not processing funds. Only synthetic fixtures were used. This handoff adds the verification record.

Application dependencies installed with `npm ci` and a workspace-local cache. From `apps/platform`, the following replay passed **45/45**, with zero failures and zero skips.

```sh
node --import tsx --test tests/engage-parity.test.ts tests/engage-video.test.ts \
  tests/engage-widget.test.ts tests/offline-score.test.ts tests/tournaments.test.ts \
  tests/achievements.test.ts
```

The CI-pinned PostgreSQL 17.11 image ran with networking disabled. A temporary copy of `supabase/tests/run-local.sh` selected the six existing Engage suites below and stopped after the assertion loop. Bootstrap, schema probes, all **138 migrations**, fixture execution, and cluster cleanup ran in the disposable container. The command exited zero.

| Existing SQL suite | Passed assertions |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase6d_tournament.sql` | 22 |
| `phase6e_achievements.sql` | 28 |
| **Total** | **106** |
