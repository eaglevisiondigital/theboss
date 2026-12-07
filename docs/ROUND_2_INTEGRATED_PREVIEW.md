# Round 2 integrated preview verification

November 29, 2026 (America/Chicago). Candidate base `f9bbeef7273074f68aa9270dff1bb276a1f95a22`. The integration branch contains both Engage packs, team video, the Commerce storefront, and the corrective handoffs for fundraising, Family Hub, and Money Board/Discounts. Its team space renders Watch Live only when the video read grants access. The integration keeps the widget, video, and location policies scoped to their respective routes.

| Source handoff | Branch head applied |
| --- | --- |
| R2-2 fundraising economics | `a28e04896f1dc361aefe1f08afbfb9563b016cc0` |
| R2-3 Family Hub | `ed78da7a8d3889cfb9ea18f5546f126e80ce45b7` |
| R2-4 Engage Pack 1 | `3b010691c822eab8cbe41017198a6fb5afd507b5` |
| R2-5 Engage Pack 2 | `d2fc4f2fe9c5db09ba5e94f616984153bdbba88a` |
| R2-6 Watch Live | `fee080ed10221ea20a9ebf7fad642621755e8409` |
| R2-7 Commerce | `208f88e302226f8640aafd856921bc095e0a14ee` |
| R2-9 Money Board and Discounts | `f79354c22226ef096a761016d07329761af71f40` |

**Hosted acceptance blocked.** The selected Cloud environment advertises an SSH portal and has no HTTP preview URL. Existing Netlify deploys identify earlier revisions and cannot serve as this candidate's evidence. The protected app also requires a synthetic backend for signed-in walkthroughs. Its normal environment validation and verified-identity code pin the canonical Supabase origin. A preview must connect to isolated test data through a preview-specific configuration. No hosted acceptance runs or production changes were made. BOSS is not live and is not processing funds.

The following steps describe the first replay once the cumulative build has an owner-only hosted URL and signed synthetic fixtures. All hosted statuses are **blocked**, with no execution result assigned. The last column records implementation facts visible at the integrated revision.

| Function | Hosted walkthrough | Candidate evidence or gap |
| --- | --- | --- |
| Fundraising | Open `/app/fundraising`, open a synthetic campaign and participant, follow the share and QR links, and inspect the participant and campaign leaderboards. | Candidate has campaign administration and the public `/fundraise/<path>` projection. |
| BOSS Bucks cards and tier payouts | Open `/app/fundraising/allocation` for the fixture campaign and exact team. Verify $24 rejection, a $25 card, all five tier rates, both configured tier methods, commission defaults, and the four payout review gates. | Native price guard and sandbox allocation quote installed. The quote does not initiate a payout. |
| Digital Money Board | Open `/fundraise/<board-path>`, add distinct tiles, use Spin, create the 10-minute hold, inspect zero claims while held, and record the claims after trusted synthetic settlement evidence. | The grouped fixture covers unique tiles and trusted evidence. The current base did not contain the reported `7a25c583` commit. The replacement footer link points to `/app/boss-bucks/deals`. |
| BOSS Bucks Discounts | From `/app/boss-bucks/discounts` reach Home, `/app/boss-bucks/deals`, `/app/boss-bucks/discounts/near-me`, Favorites and Account. Exercise each coverage filter, the approximate nearest-30 boundary, saving/removing a favorite, and the Money Board Deals link. | Separate routes and signed discovery projection are present. Approved-image comparison remains pending. |
| Merchant Network and portal | Open `/merchant-directory`, `/app/merchants`, and `/app/merchant-sales` as the approved test roles. Verify that merchant operational and sales/territory permissions cannot be substituted. | Distinct directory, operations and sales entry points are present. |
| BOSS Engage | Open `/app/teams/<team-id>/engage`, `/app/calendar`, `/app/messages`, and `/app/volunteers`. Exercise the Pack 1 team workflow, Pack 2 assignment and score flow, and the two-team Watch Live scope. | Added team room, widget, and Watch Live routes need configured auth, files, provider sources, browser push and weather access for complete walkthroughs. |
| BOSS Sports hierarchy | Inspect Global, Organization, Program, Season, Division, Team, Household and Participant using the synthetic hierarchy and check navigation and visibility across each edge. | Organization, competition, team, family and people views are present. The full hierarchy chain has no integrated hosted record. |
| Family Hub | Open `/app/families`, select each synthetic household and verify the unified calendar with two organizations. Repeat with separate households sharing a surname and separate households sharing a mailing address. | Household identity, schedule and wallet scope have targeted SQL coverage. |
| BOSS Wallet | Open the selected family's Wallet and `/app/boss-bucks`. Apply synthetic noncash credit to an approved expense and check that unrelated expenses are denied and organization settlement is reported separately. | Wallet and settlements use independent projections. |
| Fan Experience | Locate the dedicated fan flow as a synthetic spectator and exercise the accessible game/schedule journey. | No dedicated fan route was located. The candidate Game Center architecture still describes fan delivery as future work. |
| Sponsors and advertising | Locate the sponsor placement and ad surfaces as a synthetic authorized organization and verify visibility and separation from organic discovery. | No dedicated sponsor or ad route was located. The candidate's Partner Network documentation describes paid placement as a future boundary. |
| Commerce | Open `/shop`, choose a product, add two different variants, verify cart lines and subtotal, and reach the checkout status page. | The storefront uses a synthetic catalog and native cart projections. Checkout offers no payment or order action. |
| Financial separation | On the allocation, Wallet and settlement surfaces, collect the proceeds, commissions, platform revenue, refund, recognition and Wallet values independently. Verify there is no combined balance. | The synthetic allocation fixture emits separate fields, including explicit Wallet and recognition values. |

Source files for the fan delivery and sponsorship findings are [Game Center architecture](GAME_CENTER_ARCHITECTURE.md) and [Partner Network integration boundary](PARTNER_NETWORK_INTEGRATION_BOUNDARY.md).

## Local verification record

Application and database source at `6eda519e65edf4acfbbfc85494b969e84a52dcea` passed strict typecheck, zero-warning lint, all **753 application tests**, and the Next.js build through `npm run validate`. The run used the format-only CI Supabase key, a loopback application origin, and `umask 022` for the existing diagnostic permissions test.

Disposable PostgreSQL 17.11 applied **137 migrations** and passed **143 targeted assertions** across eight suites. The CI-pinned image ran with networking disabled. A temporary copy of `supabase/tests/run-local.sh` selected the eight existing test files in a single database and left bootstrap, checks, fixture execution, and cleanup intact.

| SQL suite | Passed |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase3a_family_hub.sql` | 12 |
| `phase8a_discounts_discovery.sql` | 17 |
| `global_fundraising_card_economics.sql` | 27 |
| `money_board_grouped_core.sql` | 31 |

Loopback Chromium exercised the platform's merch link, catalog, product and variant selection, $38 sample subtotal for two lines, persistence on reload, quantity update, item removal, mobile layout, unknown-product 404 and checkout status without payment controls. Anonymous HTTP requests to Engage, Watch Live, Family Hub, Deals, Near Me, background checks, and widget administration redirected to login with `no-store`. An invalid public widget returned 404 with `no-store` and `frame-ancestors 'none'`. These runs support local readiness. Hosted acceptance remains blocked.
