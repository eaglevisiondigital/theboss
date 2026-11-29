# Round 6 hosted acceptance remainder

BOSS is not live and is not processing funds. This handoff used synthetic fixtures on the Round 5 candidate at `8fdde93b796338d9e04c3d598eafe8c3d429650b`. GitHub resolved the owning Round 5 record at `1ed24c61f47bd3371902b75ebacb389545cc2e19`. The Round 5 bundle reports 6/6 host facts, 30/30 build gates, and 24/24 smoke checks closed.

## Signed hosted assertions

[The Round 5 hosted record](ROUND_5_HOSTED_ACCEPTANCE.md) says the attempt “stops at preview portal discovery: refreshing environment status after the local listener responds yields only SSH port 22. No hosted assertion reached a signed application request.” It also records the application's canonical authentication issuer pin and the separate test-only SQL issuer.

The Round 3 baseline supplied for Round 6 records nine synthetic authenticated sessions against PostgreSQL RLS, including cross-organization and merchant denials, and a distinct fresh nine-assertion hosted integration run. The cited issuer `8bb1ec9`, R3-2 record `07705e5`, and cumulative candidate `6a64675e` each returned GitHub API HTTP 422, “No commit found for SHA,” on November 29. They are absent from the available Git objects as well. The original hosted assertion names and exact machinery are a supply gap. Round 6 has a reconstructed local SQL issuer and a shared Chrome surface with anonymous access. It lacks a retrievable hosted issuer and an isolated backend reachable through the enforced restricted egress policy. The shell proxy returned HTTP 403 on CONNECT to the configured Supabase hostname. The local preview used the format-only CI configuration without signing in or connecting to a real backend.

The Round 5 record names the following hosted workflow assertions. All stopped before a signed application request. Baseline hosted replays require a reachable isolated synthetic backend with application-compatible signed sessions and an authenticated preview surface. Rows with additional prerequisites identify them below.

| Round 5 assertion | Round 6 closing state |
| --- | --- |
| Fundraising | NOT RUN. The synthetic organization operator could not obtain a hosted signed session to publish a campaign and inspect participant page, QR, share and leaderboards. |
| BOSS Bucks cards and tiers | NOT RUN. No hosted signed campaign operator session to exercise fixed price, tier methods, tier rates, commissions, and payout approval prerequisites through allocation. |
| Digital Money Board | NOT RUN. No hosted synthetic campaign and signed fixture workflow for Donate, Spin, distinct holds and settlement-gated claims. |
| BOSS Bucks Discounts | NOT RUN. No hosted signed member session for discovery range, favorite save/removal and membership projection. |
| Merchant Network and portal | NOT RUN. No hosted synthetic merchant and public personas on an isolated backend for role separation and family/youth denial. |
| BOSS Engage | NOT RUN. No hosted signed coordinator session for communications, event scheduling and volunteer signup. |
| BOSS Sports hierarchy | NOT RUN. No hosted signed hierarchy personas for adjacent scope and cross-organization RLS checks. |
| Family Hub | NOT RUN. No hosted signed guardian session for the multi-organization calendar and same-surname/address household separation. |
| BOSS Wallet | NOT RUN. No hosted signed household session for approved noncash expense application, scope denial and separate organization settlement projection. |
| Fan Experience | NOT RUN. The Round 5 candidate tree lacks the dedicated route in addition to the missing hosted signed spectator session. The Round 5 record cites missing implementation head `49ee1d6`. |
| Sponsors and Advertising | NOT RUN. The Round 5 candidate tree lacks the dedicated route in addition to the missing hosted signed organization operator session. The Round 5 record cites missing implementation head `49ee1d6`. |

## Owner-visible preview

One bounded attempt showed **The Boss Platform** landing page in shared Cloud Chrome, tab 1, marked for review. Chrome loaded `http://localhost:3000/` inside this environment from the application at `8fdde93b796338d9e04c3d598eafe8c3d429650b`. The page displayed “Your Boss connection.” and the sign-in link. Loopback verification returned HTTP 200 for `/` and `/merchant-directory` and HTTP 307 to `/login?next=%2Fapp%2Ffundraising` for anonymous `/app/fundraising`. The anonymous surface remains limited to this cloud session. The environment reported only `{"port":22,"protocol":"ssh"}` after the app loaded. No independent HTTP URL was issued, and the client exposed no SSH forwarding tool. Independent access requires a configured owner-authenticated HTTP preview for the app port or supported SSH forwarding.

## Round 5 Netlify build

**NOT FOUND.** The Round 5 records supply no deploy ID. The five latest Netlify deployment records for [thebossplatform](https://app.netlify.com/projects/thebossplatform/deploys) all named `build/boss-platform-v1`, with the newest dated October 12, 2026. The five latest accessible records for `bossplus`, `thebossplus`, and `boss-money-board-design-preview` also contained neither `build/r5-3-hosted-acceptance` nor `build/r5-6-cumulative-candidate`. The newest `bossplus` record on November 29 was for `codex/engage-ai-stats-phase1-contracts`. GitHub returned no combined commit statuses for either Round 5 head. The most recent commits on both Round 5 heads carry `[skip netlify]`. No outcome, artifact, head attribution, or preview URL can be assigned to the build described in the finish summary.

## Local verification

Fresh focused replays on the exact candidate used disposable PostgreSQL 17.11
in the CI-pinned image (`sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`)
with networking disabled. All 138 migrations and three portable schema/type
probes completed on each replay.

| Focused suite | Result | Evidence and hosted remainder |
| --- | --- | --- |
| `round5_signed_sessions.sql` | PASS, 14/14 | Nine fixture subjects passed signed subject and organization RLS assertions under the `authenticated` role. “Org A sees its row and Org B is filtered at RLS” and “merchant is denied youth, participant, household and guardian rows” passed. The guardian positive control passed, and expired and modified signatures were rejected. Hosted Org A and merchant checks remain NOT RUN because no compatible hosted synthetic sessions could be issued. |
| `global_fundraising_card_economics.sql` | PASS, 27/27 | The after-refund projection returned distinct fields for team proceeds (1,000 cents), sales representative commission (100), regional manager commission (50), platform revenue before costs (1,350), confirmed refunds (2,500), recognition (false), and noncash Wallet value (0). Payout review eligibility remained false in that fixture. End-to-end hosted separation remains NOT RUN because the isolated signed campaign/Wallet workflow could not start. |
| `phase7b_wallet.sql` | PASS, 268/268 | The noncash Wallet SQL checks passed. The approved-expense and scope checks through the hosted application remain NOT RUN because no compatible hosted household session could be issued. |

Reproduction uses the same read-only, network-disabled PostgreSQL container as
the [repository CI workflow](../.github/workflows/platform-validation.yml), with
`supabase/tests/run-local.sh --test` and each filename above in turn.
