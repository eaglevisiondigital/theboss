# Round 10 preview preparation and execution

BOSS is not live and is not processing funds.

The GitHub-verified R10-1 base is `build/r10-1` at
`34efe40392ccb3cd3d4b19fc90c8c802437c6ef5`. Its
[build record](ROUND_10_BUILD_RECORD.md) governs that candidate.
Both proposed previews use the nested platform source. Their
[platform designation](ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md) and
[bossplus designation](ROUND_10_BOSSPLUS_PREVIEW_DESIGNATION.md) are separate.

## Round 9 source establishment

I resolved `build/r9-4` as `13f061011ae3bd52d32cd599f1167d6d99a80367` on
GitHub and read the [owning record](ROUND_9_PREVIEW_HOSTED_RECORD.md).
Its cited R8-3 route record `d4325e252c74ac9a85e73319444d237171ccc709`,
R8-4 hosted record `282d383fa3d209cc6f0d1afc17bc49bee7935166`,
R7-3 guard record `cacd4f3b253e545f9d27caf8721d9a2e84932108` and R7-4
signed record `ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde` also resolved
as the named GitHub branch tips. Relevant closing results follow.

- Four historical guards executed **0/4**. R9-4 names four unidentified
  inventory slots, each blocked at test discovery.
- The current anonymous loopback routes passed **6/6**. R8-3 established
  `/boss-bucks-account` originally returned 404 before the Account entry
  fix `a2e54dfc13abae59ec38a04e5de96edfdbeafbe0`. R9-4 re-ran all
  six and observed HTTP 200 with the Account link on that route and the
  five expected 307 sign-in redirects. The original historical route
  manifest and home redirect trace remain unlocated.
- Historical signed hosted assertions executed **0/9**. Only three
  behavior descriptions are available, and the archived issuer
  `8bb1ec9` and source record `07705e5` returned HTTP 422 in the
  owning record. Nine historical execution dispositions are itemized below.

| Surface | Last established pointer and observed source | Candidate verification remainder |
| --- | --- | --- |
| Platform preview | No independently designated, protected platform preview. R9-4's read-only Netlify inspection found the related platform project's production deploy `6acb788162318600085314a2` at `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. The design preview `6ac966a0db28a6fe94bf4eed` was a drop with no build or source ref. | The platform designation binds a separate owner-only project, synthetic Auth backend and exact candidate build recording. Hosted perimeter and build read-back **NOT RUN**. |
| Bossplus | R9-4's read-only Netlify inspection identified current deploy `6ac65a86ff66630008c4f254`, context `deploy-preview`, branch `build/approved-homepage`, source `2956a394c6025009560ce969d75fea8e5d5f4f03`. R9-4's direct HEAD stopped at the shell proxy with HTTP 403. | The independent protected bossplus designation provides the website candidate preview. Hosted perimeter, served-build proof and current route replay **NOT RUN**. |

The source attribution comes from R9-4's joined pointer and deploy metadata.
No new active candidate URL was designated and no surface was changed.
No payment activation or form submission occurred.

## Engineer-side preparation and local evidence

| Item | Result and remaining condition |
| --- | --- |
| Platform and bossplus access controls | App-level gate, pinned host and no-store response implemented in `db4cc0b240c2bb130f8a840fba311f22e9db0185`. Four new local gate checks per surface passed. Hosted perimeter validation requires the corresponding separate private project and owner visitor session. |
| Platform synthetic fixture | `supabase/tests/preview/round10_access_fixtures.sql` at `8348077e9edeae99dbcfa077e419af7590122883` covers nine named synthetic Auth mappings, tenant data and family controls. Hosted provisioning requires the platform designation's dedicated project and its confirmed Auth subjects. The separate financial case needs a hosted seed and workflow before execution. |
| Bossplus synthetic fixture | `apps/platform/scripts/verify-preview-routes.ts` at `143aa32319db28be533a8ad7f480ac526c340538` fixes the route fixture and explicitly uses no app session, provider or database records. Both designated project credentials and a candidate deploy ID are missing for the hosted run. |
| Served SHA recording | Shell build wrapper and gated `GET /preview-build`; protected local builds read back exact code/config commit `8ea5adc7b7d337e60b4d762274d2859ac0266553` for each mode. Local deploy ID is `local`. Hosted verification waits for each project and its actual Netlify deploy metadata. |
| Hosted perimeter and routes pack | `node --import tsx scripts/verify-preview-routes.ts` from `apps/platform`. Supply `BOSS_PREVIEW_CHECK_SURFACE`, `BOSS_PREVIEW_CHECK_ORIGIN`, `BOSS_PREVIEW_OWNER_TOKEN`, `BOSS_PREVIEW_VISITOR_COOKIE`, `BOSS_PREVIEW_EXPECTED_COMMIT` and `BOSS_PREVIEW_EXPECTED_DEPLOY`. Run owner-only build read-back and six current routes per designated surface. Exact historical guard and route sources are additional supply gaps. |
| Fresh signed access pack | `node --import tsx scripts/verify-preview-signed-access.ts` from `apps/platform`, after the platform owner read-back. Supply the scoped preview selector, URL, project ref and publishable key named in the platform package, and the three synthetic persona passwords `BOSS_PREVIEW_ORG_A_PASSWORD`, `BOSS_PREVIEW_GUARDIAN_PASSWORD` and `BOSS_PREVIEW_MERCHANT_PASSWORD`. The maintained Auth SDK signs in on the pinned synthetic Auth project and verifies the Org A and merchant Data API checks. This is a new run pack with two cases. It has not issued a hosted session. |
| Financial case preparation | The known protected projection is `public.boss_fundraising_allocation_read` and route `/app/fundraising/allocation`, with fixture-level evidence and separate expected fields in `supabase/tests/global_fundraising_card_economics.sql`. The signed historical hosted sequence, campaign/Wallet seed and compatible hosted provisioning remain prerequisites. The local economics SQL uses rollback-only synthetic payment evidence and was not applied to a hosted service. |

### Branch-only build record

Typecheck and lint at `8ea5adc7b7d337e60b4d762274d2859ac0266553` exited
zero. The affected checks supersede R10-1's build record for this handoff
only. Later fixture and documentation changes preserve the tested application tree. The app uses format-only keys for the local builds. The Netlify TOML parsed
locally as the expected configuration types. Pulling the remote JSON schema
returned HTTP 403, so validation against that hosted schema was not run. No hosted backend was contacted for app verification.

```text
> next typegen && tsc --noEmit
✓ Types generated successfully
> eslint . --max-warnings=0
```

```text
Building platform preview from 8ea5adc7b7d337e60b4d762274d2859ac0266553
✓ Compiled successfully in 1341ms
  Finished TypeScript in 2.5s ...
✓ Generating static pages using 4 workers (17/17) in 286ms
├ ƒ /preview-build
```

```text
Building bossplus preview from 8ea5adc7b7d337e60b4d762274d2859ac0266553
✓ Compiled successfully in 933ms
  Finished TypeScript in 2.5s ...
✓ Generating static pages using 4 workers (17/17) in 264ms
├ ƒ /preview-build
```

### Fresh application gate and route execution

`node --import tsx scripts/verify-preview-local.ts` returned the lines
below. Four checks per surface are newly defined preparation checks.

```text
PASS platform missing owner credential yields private 401
PASS platform incorrect owner credential yields 401
PASS platform owner credential admits configured host
PASS platform missing configuration and incorrect host fail closed
PASS bossplus missing owner credential yields private 401
PASS bossplus incorrect owner credential yields 401
PASS bossplus owner credential admits configured host
PASS bossplus missing configuration and incorrect host fail closed
PASS preview configuration and application identity require the separately pinned synthetic issuer
PASS embedded bossplus selector with absent runtime selector and owner secret returned HTTP 503
```

`node --import tsx scripts/verify-preview-routes.ts` checked a canonical
build on `localhost:3186` at app commit `db4cc0b240c2bb130f8a840fba311f22e9db0185`
and builds with each preview mode enabled on `localhost:3187` and
`localhost:3188` at app/config commit `8ea5adc7b7d337e60b4d762274d2859ac0266553`.
All three sets passed **6/6**. Each protected build recorded application
owner access rejections and matching SHA read-back before the route assertions.

```text
PASS platform build record owner challenge HTTP 401
PASS platform invalid app owner credential HTTP 401
PASS platform 8ea5adc7b7d337e60b4d762274d2859ac0266553 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
PASS bossplus build record owner challenge HTTP 401
PASS bossplus invalid app owner credential HTTP 401
PASS bossplus 8ea5adc7b7d337e60b4d762274d2859ac0266553 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

| Original or hosted run inventory | Executed / total | Exact remainder and owner |
| --- | --- | --- |
| Historical guard slot 1 | 0/1 | Callable case, expectation and runner missing. Engineer needs original source. Any hosted execution also needs the platform designation. |
| Historical guard slot 2 | 0/1 | Callable case, expectation and runner missing. Engineer needs original source. Any hosted execution also needs the platform designation. |
| Historical guard slot 3 | 0/1 | Callable case, expectation and runner missing. Engineer needs original source. Any hosted execution also needs the platform designation. |
| Historical guard slot 4 | 0/1 | Callable case, expectation and runner missing. Engineer needs original source. Any hosted execution also needs the platform designation. |
| Current hosted routes and build read-back | 0/6 routes per surface; 0/2 build records | David's separate platform and bossplus designations and an authorized exact candidate deploy. Concurrent historical route equivalence needs the original six-route manifest and home-redirect trace. |
| Signed Org A denial of Org B data | 0/1 | Historical runner and matching Auth issuer unavailable. Fresh session pack awaits the platform designation and seeded authenticated Org A and B fixture. |
| Signed merchant denial of guardian, household and youth data | 0/1 | Historical runner and matching Auth issuer unavailable. Fresh session pack awaits the platform designation and seeded synthetic guardian/merchant fixture. |
| Signed finance and Wallet separation | 0/1 | Historical hosted runner and exact financial fixture selection unavailable. The platform designation unlocks environment provisioning. Engineer still needs a hosted synthetic campaign/Wallet seed and the authorized signed workflow for each separate field. |
| Historical signed inventory entry 1 of 6 | 0/1 | Exact case, role, expectation, fixtures and runner missing. Engineer needs original source, then platform designation for hosted execution. |
| Historical signed inventory entry 2 of 6 | 0/1 | Exact case, role, expectation, fixtures and runner missing. Engineer needs original source, then platform designation for hosted execution. |
| Historical signed inventory entry 3 of 6 | 0/1 | Exact case, role, expectation, fixtures and runner missing. Engineer needs original source, then platform designation for hosted execution. |
| Historical signed inventory entry 4 of 6 | 0/1 | Exact case, role, expectation, fixtures and runner missing. Engineer needs original source, then platform designation for hosted execution. |
| Historical signed inventory entry 5 of 6 | 0/1 | Exact case, role, expectation, fixtures and runner missing. Engineer needs original source, then platform designation for hosted execution. |
| Historical signed inventory entry 6 of 6 | 0/1 | Exact case, role, expectation, fixtures and runner missing. Engineer needs original source, then platform designation for hosted execution. |

### Disposable database fixture check

The repository runner used the pinned PostgreSQL 17.11 image offline with
`--test phase3a_preview_fixture.sql`. The local test driver inserted nine
synthetic Auth placeholders, sourced the committed fixture and verified the
Auth mappings, two organization records and household/youth control rows.
The driver uses the local runner's Auth shim. It does not verify hosted Auth.

```text
Testing phase3a_preview_fixture.sql
 passed_assertions
-------------------
                 3
(1 row)

Focused SQL test passed: phase3a_preview_fixture.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```
