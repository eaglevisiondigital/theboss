# BOSS December 5, 2026 decision finish record

BOSS is not live and is not processing funds.

David Fowler approved the 22 decisions with clear DT recommendations at 8:36 a.m. CST. The implementation branch was created from verified `build/next-1` at `559a8d7817d6775551cf915562109dce2c1417e7`. The verified `main` head was `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4`. Both matched the execution bundle. The draft targets `build/next-1`.

## Decision record

| Decision | Disposition and evidence |
| --- | --- |
| 1 · AC1 | Issued in the project record to the Round 3 application execution record custodian. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#1-ac1-round-3-application-test-selection) |
| 2 · AC2 | Issued in the project record to the Round 3 database replay record custodian. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#2-ac2-round-3-database-replay) |
| 3 · AC3 | Issued in the project record to the Round 3 preview guard suite record custodian. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#3-ac3-round-3-preview-guard-suite) |
| 4 · AC4 | Issued in the project record to the historical preview route execution record custodian. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#4-ac4-historical-preview-routes-and-home-redirect) |
| 5 · AC5 | Issued in the project record to the Round 3 signed hosted integration record custodian. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#5-ac5-round-3r3-2-signed-hosted-runner) |
| 6 · AC6 | Issued in the project record to the Round 7 opening-brief source-record owner. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#6-ac6-round-7-partial-run) |
| 7 · AC13 | Issued to the Round 3 application execution record custodian. First unmatched position, ready in one private forwarding copy with 8 and 9. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#7-ac13-first-unmatched-test) |
| 8 · AC14 | Issued to the same custodian. Second unmatched position, ready in one private forwarding copy with 7 and 9. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#8-ac14-second-unmatched-test) |
| 9 · AC15 | Issued to the same custodian. Third unmatched position, ready in one private forwarding copy with 7 and 8. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#9-ac15-third-unmatched-test) |
| 10 · AC17 | Issued in the project record to the bossplus notification and QA evidence custodian and specified provider-side holders. Ready for private forwarding. [Request](BOSS_EVIDENCE_REQUESTS_20261205.md#10-ac17-november-29-bossplus-form-notification) |
| 11 · AC7 | Protected site staged. The designated Netlify project is empty and requires the owner's team login on all deploys. Git linking, an exact ready deploy, the isolated synthetic issuer, and app owner access are pending. [Platform designation](CLOSURE_4_PLATFORM_PREVIEW_DESIGNATION.md) |
| 12 · AC8 | Separate protected site staged. The designated Netlify project is empty and independently requires the owner's team login on all deploys. Git linking, an exact ready deploy, the empty synthetic backend and its issuer, and separate app owner access are pending. [Bossplus designation](CLOSURE_4_BOSSPLUS_PREVIEW_DESIGNATION.md) |
| 13 · AC9 | One platform route run authorized, pending AC7. Zero of six executed. [Per-check evidence](#hosted-preview-checks) |
| 14 · AC10 | One bossplus GET run authorized, pending AC8. Zero of six executed. [Per-check evidence](#hosted-preview-checks) |
| 15 · AC11 | Synthetic sessions and fixtures authorized, pending the isolated, issuer-pinned environment and completed AC7 and AC9. Org A, guardian, and merchant sessions and Org A/B and family hosted fixtures were unavailable. Zero of two signed checks executed. [Fixture](../supabase/tests/preview/round10_access_fixtures.sql) · [Signed runner](../apps/platform/scripts/verify-preview-signed-access.ts) |
| 18 · E7 | YouTube access approval recorded for account ownership verification. Provider verification needs the organization, selected channel, and access from its authorized account holder. Native streaming and its pricing, setup fee, and rights terms stay gated. Four focused archive tests passed. [Status and evidence](CURRENT_BUILD_STATE.md#boss-engage-youtube-channel-access-december-5-2026) |
| 19 · D08 | Home-address profile, geocoder adapter, and Near Me ranking implemented on the candidate. The adapter uses the U.S. Census Geocoder when the holder explicitly chooses their saved address. Live provider access and the server setting remain pending. [Configuration and tests](BOSS_DISCOUNTS_APPROVED_20261205.md#decision-19--home-address-for-near-me) |
| 20 | Opted-in expiry delivery code and server-only configuration implemented on the candidate. The five-minute scheduled worker rechecks consent before sending, and re-enrollment preserves each cadence slot's delivery receipt. The authorized deployment needs its project-pinned worker credential and VAPID key pair. Hosted configuration and delivery are pending. Renewal stays gated under decision 34. [Configuration](../apps/platform/README.md#discounts-expiry-push-configuration) · [App tests](../apps/platform/tests/discounts-expiry-push.test.ts) · [Database assertions](../supabase/tests/phase8a_discounts_expiry_push.sql) |
| 23 · #72 | Fifteen minutes from issuance for both organization-contact and household-viewer invitations, using the recorded prototype timing. Existing invitations use original issuance, reissue starts a new window, acceptance checks expiry after locking, and expired codes are hidden. Focused suites passed 77 SQL assertions and 10 application tests. [Prototype record](https://github.com/eaglevisiondigital/theboss/blob/4b12eced1e1aa76fde2e7225abd5a89224a1d20d/docs/NEXT5_1_ESTABLISHMENT.md#approved-decision-72) · [Migration](../supabase/migrations/20261205150000_invitation_expiration.sql) |
| 32 · D10 | Emerald Coast approved and seeded as the launch and reviewer market on the candidate. Owner-approved one- or two-city names, merchant locations, offer terms, and reviewer access are pending. [Catalog status and checks](BOSS_DISCOUNTS_APPROVED_20261205.md#decision-32--emerald-coast-launch-and-reviewer-catalog) |
| 33 | Branch consolidation recorded and used for this round. Future processing PRs branch from and target the single `build/next-1` integration line. [Standing branch record](NEXT22_4_DAVID_RECORD.md#future-round-branch-structure) |
| 34 | Gate state recorded. Certified provider, configured agreements, and operational rails are absent. Every funds capability stays gated. [Full gate state](#funds-activation) |

Eight forwarding copies cover decisions 1–10. Private delivery and receipt remain pending through the named holders' established channels. [Evidence request register](BOSS_EVIDENCE_REQUESTS_20261205.md)

## Candidate validation

- Platform `npm run validate` passed type checking, zero-warning lint, all 847 application tests, and the Next.js build using format-only Supabase fixtures.
- The full `supabase/tests/run-local.sh` run passed on pinned PostgreSQL 17.11 with networking disabled. It applied all 160 migrations and passed the authorization, bootstrap, SQL, and concurrency suites. The disposable cluster was removed at completion.
- Focused PostgreSQL 17.11 checks passed 77 invitation assertions, 11 home-address and launch-market assertions, and 11 expiry delivery assertions. The existing membership foundation suite passed 156 assertions with the exact scoped routine grants checked.

## Hosted preview checks

Both exact Netlify projects were created empty. Independent Netlify readbacks confirmed all-deploy team login on each, a team with one owner member, both exact HTTPS origin and surface settings, and zero current deploys. Git linking and build triggering are unavailable through the connected Netlify tools. The dashboard was unreachable under the Cloud network allowlist. The owner identified Eagle Vision Digital as the Supabase organization. Each new project is quoted at $10 per month, and provisioning awaits cost approval. The one-pass runs remain unused. Both sites require the exact candidate GitHub SHA and ready Netlify deploy ID, independent app owner credentials, and separately pinned synthetic issuers with public signups disabled before checks can start. The bossplus backend needs zero Auth users and business rows. [Governing check and fixture record](CLOSURE_4_HOSTED_EXECUTION.md#hosted-item-record)

| Check | Platform | Bossplus |
| --- | --- | --- |
| Anonymous visitor denied by Netlify perimeter | Not run | Not run |
| Missing app owner credential denied | Not run | Not run |
| Incorrect app owner credential denied | Not run | Not run |
| `/preview-build` no-store readback matches exact SHA and deploy ID | Not run | Not run |
| `GET /boss-bucks-account` returns 200 with expected account content | Not run | Not run |
| `GET /app/boss-bucks/discounts` redirects 307 to sign-in with exact return path | Not run | Not run |
| `GET /app/boss-bucks/deals` redirects 307 to sign-in with exact return path | Not run | Not run |
| `GET /app/boss-bucks/discounts/near-me` redirects 307 to sign-in with exact return path | Not run | Not run |
| `GET /app/boss-bucks/discounts?surface=favorites` redirects 307 and preserves query | Not run | Not run |
| `GET /app/boss-bucks/discounts?surface=account` redirects 307 and preserves query | Not run | Not run |
| Signed Org A positive control and Org B denial | Not run | Platform only |
| Signed merchant family-record denial and guardian positive controls | Not run | Platform only |

## Funds activation

There is no certified provider, no configured agreement, and no operational payment rail. Funds activation remains fully gated, including all of the following.

- Production payment, payout execution, recurring collection, and paid product activation using operational card, ACH, or recurring collection.
- Phase 2 Money Board family allocations, posted credits, reversal, and fan visibility.
- D04 retained seller renewal credit and withdrawals, and Discounts renewal execution.
- E5 family team-gear Wallet tender and the grandparent carve-out.
- Merchant billing, paid placements, external CRM and outbound sales, and rep commission execution.
- Partner revenue recognition, rep compensation, commission settlement, and payouts.

Each part needs a separate future owner ruling once its provider and agreement prerequisites are in place. BOSS is not live and is not processing funds.

## Open decisions

The 12 unapproved decisions are untouched and open. They are 16, 17, 21, 22, 24, 25, 26, 27, 28, 29, 30, and 31.

## Post-PR #61 local completion evidence

The focused application run passed 31 tests. The focused database runs used the pinned PostgreSQL 17.11 image, no network, and a disposable cluster that applied all 160 migrations before each test file. Each cluster was removed after its run.

| Decision | Local work completed and evidence | Outstanding input |
| --- | --- | --- |
| 18 · E7 | Verified the existing channel selection, upload provenance and archive provider request with four synthetic tests. [YouTube archive tests](../apps/platform/tests/engage-youtube-archive.test.ts) | Organization, selected channel and account-holder access for provider ownership verification. |
| 19 · D08 | The adapter explicitly sends four address fields to the fixed Census endpoint. Eleven Discounts discovery tests passed, including a mocked request for allowlisted fields and failure handling. Eleven SQL assertions passed across home address and market setup, covering signed ownership, coverage and removal. [Application tests](../apps/platform/tests/discounts-discovery.test.ts) · [SQL assertions](../supabase/tests/phase8a_discounts_home_address.sql) | Designated instance with the server setting and provider connectivity. |
| 20 | Six app tests passed, including mocked transient, expired-subscription and permanent provider failures. Fourteen SQL assertions passed, covering consent and deduplication, delayed retry on the same receipt, lease rotation, retry exhaustion and removal of an expired device. [Application tests](../apps/platform/tests/discounts-expiry-push.test.ts) · [SQL assertions](../supabase/tests/phase8a_discounts_expiry_push.sql) | Scoped project credential, VAPID configuration and hosted delivery evidence. |
| 23 · #72 | Reverified 15-minute invitation expiration in 10 app tests and 77 SQL assertions. The database replay covers 32 organization-contact and 45 Engage-family assertions, including denial after expiry and the organization reissue window. [Organization app tests](../apps/platform/tests/wave-two-invitations.test.ts) · [Household app tests](../apps/platform/tests/engage-family-access.test.ts) · [Organization SQL](../supabase/tests/phase2b_wave_two_invitations.sql) · [Household SQL](../supabase/tests/phase4b_engage_family_access.sql) | Local work complete. |
| 32 · D10 | Replayed the market seed and verified one inactive `US / FL / Emerald Coast` anchor with zero merchant locations within the 11 home-address and market assertions. [SQL assertions](../supabase/tests/phase8a_discounts_home_address.sql) | Owner-approved city names, merchant locations, offer terms and reviewer access. |
| 33 | Verified `build/next-1` at `559a8d7817d6775551cf915562109dce2c1417e7` and confirmed it is the upstream base of PR #61 at `4fd57bcd18f004aa3090d4f882f7f668cb467522`. The follow-on draft starts from that PR head. [Branch record](NEXT22_4_DAVID_RECORD.md#future-round-branch-structure) | PR #61 merge remains David's decision. |

Decisions 1–10 have lodged request copies and await private forwarding and attributable returns from their custodians. Decisions 11–15 advance through [staging preparation](../apps/platform/scripts/verify-preview-hosted.ts) and require the designated preview infrastructure and the associated hosted proof runs. Decision 34 records the existing [funds activation gates](#funds-activation).
