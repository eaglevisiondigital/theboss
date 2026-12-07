# Round 5 hosted acceptance

**INCOMPLETE.** BOSS is not live and is not processing funds. The
[partial RECONSTRUCTION](ROUND_5_BASE_RECONSTRUCTION.md) at
`1a713356bc51b1f3dfbb3f8b55682270cf1f846c` supplied the application tree.
GitHub returned HTTP 422 for the previous signed-session issuer (`8bb1ec9`),
preview configuration (`07705e5`), and hosted-acceptance branch (`7fbdfc4f`).
Their reported results cannot be replayed from their original code or logs.

## Owner-visible preview

The selected environment exposed only `{port: 22, protocol: "ssh"}` and
offered no SSH forwarding command for this chat. Port 3000 was the only
remaining route to check for an authenticated HTTP preview without a deploy.
The one bounded attempt ran the base application with a format-only
application configuration and no user session. The listener on
`0.0.0.0:3000` returned HTTP 200 locally for `/` and
`/merchant-directory`. Anonymous requests for existing protected paths
redirected to `/login` with HTTP 307. The portal lookup after the service
responded still returned SSH port 22 only. It returned no HTTP portal or
URL. The listener was shut down after the check.

An owner-visible run needs an authenticated HTTP portal on the application
port, or supported SSH forwarding to the owner's client if local access is
acceptable. Signed hosted verification additionally requires isolated
synthetic services and sessions compatible with the application. The
available application configuration pins the canonical authentication
issuer. The local issuer below is intentionally separate from it.

## Hosted function results

All rows were examined against the base and scoped to synthetic fixtures.
**FAIL (preview unavailable)** means the hosted attempt stops at preview
portal discovery: refreshing environment status after the local listener
responds yields only SSH port 22. No hosted assertion reached a signed
application request. The replay column specifies what to run after that
prerequisite is met.

| Function | Hosted result | Replay and local evidence |
| --- | --- | --- |
| Fundraising | FAIL (preview unavailable) | Open `/app/fundraising` as the synthetic organization operator. Publish a campaign, open participant `/fundraise/<path>` and `/fundraise/<path>/qr`, follow the share link, and inspect campaign and participant leaderboard projections. The protected management route redirected anonymous HTTP locally. |
| BOSS Bucks cards and tiers | FAIL (preview unavailable) | Open `/app/fundraising/allocation` with a synthetic campaign and team. Exercise the fixed price, both configured tier methods, five tier rates, two commissions and all four payout approval prerequisites. The local economics suite below supplies the fixture-level result. |
| Digital Money Board | FAIL (preview unavailable) | Open synthetic `/fundraise/<path>`. Use Donate and Spin, hold distinct tiles, inspect availability and confirm no tile is claimed before verified synthetic settlement. The local grouped core suite supplies hold and claim assertions. |
| BOSS Bucks Discounts | FAIL (preview unavailable) | Use `/app/boss-bucks/discounts`, `/app/boss-bucks/deals`, `/app/boss-bucks/discounts/near-me` and the Discounts `surface=favorites` and `surface=account` tabs. Exercise discovery range, save and remove a favorite, and check the membership projection. The Home, Deals and Near Me routes redirected anonymous HTTP locally. |
| Merchant Network and portal | FAIL (preview unavailable) | Open `/merchant-directory`, `/app/merchants` and `/app/merchant-sales` with separate public and synthetic merchant personas. Confirm each role cannot substitute for the other. The public route returned local HTTP 200 and the protected routes returned 307. The local signed SQL merchant check proves RLS filtering of family and youth data. |
| BOSS Engage | FAIL (preview unavailable) | Use `/app/teams/<id>/engage`, `/app/messages`, `/app/calendar` and `/app/volunteers`. As the synthetic coordinator, send a communication, schedule an event and exercise volunteer signup. Local SQL covers team access, waitlist, schedule change and subscription behavior. |
| BOSS Sports hierarchy | FAIL (preview unavailable) | Follow the synthetic Global, Organization, Program, Season, Division, Team, Family and Participant scopes through `/app/organizations`, `/app/competitions`, `/app/teams`, `/app/families` and `/app/people`. Compare adjacent scope views and the cross-organization denial. Local signed SQL covers organization visibility. |
| Family Hub | FAIL (preview unavailable) | In `/app/families`, open a synthetic multi-organization household calendar and distinguish separate households with matching surname or address. Local Family Hub SQL covers scope. |
| BOSS Wallet | FAIL (preview unavailable) | In `/app/families` and `/app/boss-bucks`, apply a synthetic noncash credit to an approved expense. Verify out-of-scope expense denial and inspect the separate organization settlement projection. The focused Wallet suite passed 268 assertions, and the economics fixture verifies a separate Wallet value field. |
| Fan Experience | FAIL (preview unavailable; dedicated implementation gap) | As a synthetic spectator, locate a dedicated Fan Experience and exercise the game and schedule journey. No dedicated Fan Experience route was found in the base application tree. The Round 3 implementation head `49ee1d6` returned HTTP 422. |
| Sponsors and Advertising | FAIL (preview unavailable; dedicated implementation gap) | As a synthetic organization operator, locate sponsor placement and ad surfaces and verify separation from organic discovery. No dedicated sponsor or advertising route was found in the base application tree. The Round 3 implementation head `49ee1d6` returned HTTP 422. |

## Local signed verification

`supabase/tests/round5_signed_sessions.sql` rebuilds a test-only issuer.
It generates an ephemeral HMAC key and short-lived HS256 tokens for
nine synthetic Auth session rows. The focused run passed 14 assertions. The replay verifies each signature,
issuer, audience, authenticated role, expiry and session binding before
passing verified claims to PostgreSQL under the non-bypass
`authenticated` role. Expired and modified signatures are rejected.
A positive guardian control checks the fixture exists. The Org A
identity reads its own organization and is filtered from Org B.
The merchant identity receives no youth, participant, household or
guardianship records. This is a PostgreSQL test using an isolated signing
key. It neither exercises GoTrue nor issues browser sessions.

Reproduce with the repository's disposable PostgreSQL 17 runner:

```sh
supabase/tests/run-local.sh --test round5_signed_sessions.sql
supabase/tests/run-local.sh --test global_fundraising_card_economics.sql
supabase/tests/run-local.sh --test phase7b_wallet.sql
```

The focused PostgreSQL 17.11 runs used the pinned CI image with networking disabled.
The exact R2-2 economics suite passed 27 assertions and the noncash Wallet
suite passed 268. The partial RECONSTRUCTION gate also ran grouped board
core (31), Family Hub (12), Discounts discovery (17), Engage parity (18)
and Decision #67 (35). The economics integration is from `a28e048`, recorded in
[the integrated source record](ROUND_2_INTEGRATED_PREVIEW.md). The earnings
fixture exposes separate proceeds, sales representative and regional
manager commissions, platform revenue, confirmed refunds, recognition
and noncash Wallet value fields. A two-card synthetic projection asserts
2,200 cents in team proceeds, 200 and 100 cents in commissions, and
2,500 cents in platform revenue before costs, with refund and Wallet
values zero and recognition false. The refund replay asserts 2,500 cents
in confirmed refunds independently. The allocation UI renders individual
fields. Hosted evidence for separation across all workflows remains open.
