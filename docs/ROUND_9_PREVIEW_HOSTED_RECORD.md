# Round 9 preview and hosted verification

BOSS is not live and is not processing funds.

## Sources verified on GitHub

| Branch | SHA | Governing record |
| --- | --- | --- |
| `build/r9-1` | `c7222154af2c62d00caaac4eaab2af39dc3e7f4f` | [Candidate and build record](ROUND_9_BUILD_RECORD.md) |
| `build/r8-3` | `d4325e252c74ac9a85e73319444d237171ccc709` | [Preview routes](ROUND_8_PREVIEW_ROUTES.md) |
| `build/r8-4` | `282d383fa3d209cc6f0d1afc17bc49bee7935166` | [Hosted state](ROUND_8_HOSTED_RECORD.md) |
| `build/r8-5` | `dd2fa18e5ba3442b7f6ab0a182076d6000b813fe` | [Historical gaps](ROUND_8_HISTORICAL_GAPS.md) |
| `build/r7-3-preview-guards` | `cacd4f3b253e545f9d27caf8721d9a2e84932108` | [Preview guards](ROUND_7_PREVIEW_GUARDS.md) |
| `build/r7-4-signed-hosted` | `ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde` | [Signed hosted assertions](ROUND_7_SIGNED_HOSTED_ASSERTIONS.md) |

## Four historical preview guards

The R7-3 and R8-5 records report zero executions and no recovered guard cases or runner configuration. The R9-1 file inventory contains the Wallet policy preview SQL and separate synthetic layout preview scripts. Neither supplies the historical suite. Available Git history search returned the Round 7 guard evidence commit. The four inventory slots have no established ordering.

| Guard inventory slot | Closing result | Blocked step and requirement |
| --- | --- | --- |
| 1 of 4 | NOT RUN | Test discovery. Supply the callable case for this slot, its expected result and compatible preview runner configuration. |
| 2 of 4 | NOT RUN | Test discovery. Supply the callable case for this slot, its expected result and compatible preview runner configuration. |
| 3 of 4 | NOT RUN | Test discovery. Supply the callable case for this slot, its expected result and compatible preview runner configuration. |
| 4 of 4 | NOT RUN | Test discovery. Supply the callable case for this slot, its expected result and compatible preview runner configuration. |

## Six anonymous loopback routes

R8-3 records 6/6 passes on its fresh anonymous route set. Its recorded pre-fix Account request returned HTTP 404 with no Location because the candidate lacked the public page. Fix `a2e54dfc13abae59ec38a04e5de96edfdbeafbe0` added the public entry page with a link into the existing sign-in flow. The historical route manifest and original reported home-redirect trace are still missing. Historical equivalence is NOT RUN at route selection and requires that manifest and expected outcomes. The six known current routes are reproducible independently on loopback.

I used the candidate's platform validation workflow's format-only variables, set the app origin to `http://localhost:3184`, ran `npm ci`, `npm run build` and `npm run start -- --hostname 127.0.0.1 --port 3184` in `apps/platform`, and ran clean HTTP GETs with manual redirect handling and no session state. The test checked the Account heading and membership link, and each protected path's HTTP status, same-origin login location and exact decoded `next`. The build rerun was needed to start the local server with this test origin and supersedes the build evidence for this handoff only. Its HTML and redirects are the evidence for the six cases.

```text
✓ Compiled successfully in 10.0s
  Finished TypeScript in 13.0s ...
✓ Generating static pages using 4 workers (17/17) in 518ms
├ ○ /boss-bucks-account
✓ Ready in 157ms
```

| Route | R8-3 result | R9-4 observed output |
| --- | --- | --- |
| `/boss-bucks-account` | PASS, 200 | `PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered` |
| `/app/boss-bucks/discounts` | PASS, 307 | `PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts` |
| `/app/boss-bucks/deals` | PASS, 307 | `PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals` |
| `/app/boss-bucks/discounts/near-me` | PASS, 307 | `PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me` |
| `/app/boss-bucks/discounts?surface=favorites` | PASS, 307 | `PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites` |
| `/app/boss-bucks/discounts?surface=account` | PASS, 307 | `PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount` |

```text
PASS 6/6 fresh anonymous loopback route checks
```

## Nine historical signed hosted assertions

R8-4 and R8-5 record 0/9 executions and no authorized isolated hosted target. Fresh GitHub connector lookups returned HTTP 422 `No commit found for SHA: 8bb1ec9` and HTTP 422 `No commit found for SHA: 07705e5` for the archived issuer and historical assertion record respectively. Local Git could resolve neither object. Available records preserve three assertion descriptions and no exact inventory of the other six. Closing execution is **0/9**. No signed request was sent.

| Assertion or historical inventory entry | Result | Exact blocked step and required capability |
| --- | --- | --- |
| Org A session denied Org B data at PostgreSQL RLS | NOT RUN | Before signing the Org A request. Supply the original runner, compatible synthetic issuer and an isolated endpoint with synthetic Org A and B fixtures and an own-row control. |
| Merchant sessions denied guardian, household and youth data | NOT RUN | Before signing the merchant request. Supply the original runner, compatible synthetic issuer and an isolated endpoint with synthetic protected rows and a positive control. |
| Proceeds, commissions, platform revenue, refunds, recognition and Wallet value remain separate | NOT RUN | Before signing the hosted projection requests. Supply the original runner, compatible synthetic issuer and an isolated endpoint with synthetic financial and Wallet fixtures for the permitted projections. |
| Unidentified baseline entry 1 of 6 | NOT RUN | Assertion discovery. Supply the exact entry's case, expected result, role and fixtures, plus the archived runner and isolated synthetic signed endpoint. |
| Unidentified baseline entry 2 of 6 | NOT RUN | Assertion discovery. Supply the exact entry's case, expected result, role and fixtures, plus the archived runner and isolated synthetic signed endpoint. |
| Unidentified baseline entry 3 of 6 | NOT RUN | Assertion discovery. Supply the exact entry's case, expected result, role and fixtures, plus the archived runner and isolated synthetic signed endpoint. |
| Unidentified baseline entry 4 of 6 | NOT RUN | Assertion discovery. Supply the exact entry's case, expected result, role and fixtures, plus the archived runner and isolated synthetic signed endpoint. |
| Unidentified baseline entry 5 of 6 | NOT RUN | Assertion discovery. Supply the exact entry's case, expected result, role and fixtures, plus the archived runner and isolated synthetic signed endpoint. |
| Unidentified baseline entry 6 of 6 | NOT RUN | Assertion discovery. Supply the exact entry's case, expected result, role and fixtures, plus the archived runner and isolated synthetic signed endpoint. |

## Hosted surfaces

Read-only Netlify project, current-deploy and recent-list lookups checked metadata on November 29, 2026 CST. On each named project the access metadata reported `"requiresPassword":false, "requiresSSOTeamLogin":false`. The available recent deploy lists did not show any Round 9 candidate. The direct anonymous HEAD request for the bossplus primary hostname stopped at the shell proxy with `curl: (56) CONNECT tunnel failed, response 403`. The current build evidence below is Netlify's published pointer joined to its deploy record.

| Surface | Observed pointer and build | Expected scoped verification and exact remainder |
| --- | --- | --- |
| Platform preview | Round 8 found no independent protected preview URL or deploy ID. The related `thebossplatform` project's current deploy is `6acb788162318600085314a2` with `"context":"production", "build_id":"6acb788162318600085314a0", "commit_ref":"4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b"`. The separate design-preview project reports deploy `6ac966a0db28a6fe94bf4eed` with `"context":"production", "deploy_source":"drop", "build_id":null, "commit_ref":null`. These records agree with R8-4. | R8-4 expected the integrated Round 8 SHA on a protected platform preview. The Round 9 verification target is the final integrated candidate on that same scope. **DAVID STEP:** Designate an access-gated nonproduction platform preview, bind an isolated synthetic backend with an app-compatible issuer, and provide a candidate deploy mechanism that records the exact served Git SHA. Candidate preview deployment and hosted build verification are NOT RUN, blocked at target selection. |
| `bossplus` | Current deploy `6ac65a86ff66630008c4f254` reports `"context":"deploy-preview", "branch":"build/approved-homepage", "build_id":"6ac65a86ff66630008c4f252", "commit_ref":"2956a394c6025009560ce969d75fea8e5d5f4f03", "review_id":2`. Published October 9, 2026 at 3:18:45 AM CDT. The older source is recorded at Round 7 close and confirmed by the Round 8 and Round 9 pointer checks. | R8-4 distinguishes the public website pointer from a protected candidate preview. **DAVID STEP:** Designate a protected, separately scoped bossplus candidate preview with the nested platform pipeline so it can serve and report the exact candidate SHA. A change to the primary pointer would publish to the public website and requires David's separate authorization. Candidate deployment and hosted build verification are NOT RUN, blocked at target selection. |

The two current pointers were read only. No new deploy, DNS change, payment activation, or form submission occurred.

- [Platform current deploy](https://app.netlify.com/projects/thebossplatform/deploys/6acb788162318600085314a2)
- [Design preview current deploy](https://app.netlify.com/projects/boss-money-board-design-preview/deploys/6ac966a0db28a6fe94bf4eed)
- [Bossplus current deploy](https://app.netlify.com/projects/bossplus/deploys/6ac65a86ff66630008c4f254)
