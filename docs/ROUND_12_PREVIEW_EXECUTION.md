# Round 12 preview execution and designation remainders

BOSS is not live and is not processing funds.

## Source and candidate

The owning Round 11 branch was verified on GitHub as `build/r11-4` at
`f8abecd320b4e3ae7ba0d9247705014e53fcec7a`. R12-4 branched from the verified
`build/r12-1` head `196ecd92ce57acc1cb2388f95dca3337bcb1ae28`. That head
includes R11-4. From the R11-4 tested source
`b65528e7b43b6e145834f7dca459d816089cd15d` to the R12-1 head, the
path-limited Git diff is empty for `apps/platform`, `supabase` and
`.github/workflows`. Their tree SHAs on R12-1 are
`18e20c9f4cd0860a9cdca8e1185dc5e5f053876d`,
`4b02808de7b902219206903aed2c4e8c08ed904c`, and
`005653929a1d3b17c566a41fc3700cc59619627c` respectively.
[R11-4 execution][r11] · [R12-1 build record][base-build]

R11-4's local application, issuer and SQL fixture checks carry on their
own quoted output and the unchanged runtime inputs. The served-SHA check
has a new subject at the consolidated head, so the protected wrapper and
its loopback route pack were invoked for both surfaces at the exact R12-1
SHA. The protected build is branch-specific evidence for those modes. The
R12-1 record governs the regular consolidated build.
[R11-4 local execution][r11-local] · [R12-1 build record][base-build]

## Round 11 establishment

| Item | Round 11 result at the owning record |
| --- | --- |
| Platform application gates | Harness-local 4/4. Missing credential and incorrect credential returned 401, configured host admitted its owner, and missing configuration and wrong host failed closed. [Run][r11-local] |
| Bossplus application gates | Harness-local 4/4, with the same four controls against the separate bossplus selector. [Run][r11-local] |
| Additional isolation controls | Harness-local 2/2. The new issuer was separately pinned and the embedded bossplus selector without runtime credentials returned HTTP 503. [Run][r11-local] |
| Protected build proof | Harness-local 3/3 per surface. The build URL challenged missing and improper app owner credentials and returned the tested SHA with `Cache-Control: no-store` for the owner. [Run][r11-local] |
| Known six routes | Harness-local 6/6 per surface. `/boss-bucks-account` returned HTTP 200, heading and account link, with no `Location`. The other five returned the exact sign-in redirects recorded below. Hosted 0/6 per surface. [Run][r11-local] |
| Original four guards | 0/4. Each callable case, expectations and runner configuration was missing at discovery. [Slots][r11-history] |
| Original signed hosted cases | 0/9. Three behavior descriptions and six unidentified slots. The original runner, exact signed cases and applicable fixtures were missing. [Slots][r11-history] |
| Current signed synthetic pack | 0/2 hosted. Each needs the designated platform issuer and provisioned access fixtures. [Pack][r11-pack] |
| Disposable access and financial fixtures | Harness-local 6/6 in the focused synthetic access SQL verifier and 27/27 in the rollback-only financial SQL suite. [Runs][r11-local] |
| Preparation inventory | The app gate, nested protected wrapper, committed fixtures, build-record route, and ordered hosted route and signed packs were present. Netlify visitor access, isolated managed Auth, candidate deploy IDs and hosted verification awaited their specific designations. [Platform package][r11-platform] · [Bossplus package][r11-bossplus] |

The two Round 11 asks were worded as follows in their respective owning
packages. Round 12 reissues each package with the same pinned host and
updates the request to the final Round 12 candidate.
[R11-4 platform][r11-platform] · [R11-4 bossplus][r11-bossplus]

> Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview for Round 11, bind a dedicated synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.

> Designate boss-round10-bossplus-preview.netlify.app as the separate owner-only bossplus preview for Round 11, use the nested platform build with its own synthetic Supabase project, and retain the existing bossplus pointer at 2956a394.

## Current surface metadata

Fresh read-only Netlify Get Projects filtered by `boss` returned four projects,
including the three rows below and the separate `thebossplus` project.
Neither proposed owner-only preview appeared in the connected projects.
The current deploy IDs joined to their individual Get Deploy records.
The pointers and SHA attribution agree with the R11-4 owning record. No
application request was made to any hosted origin. [R11-4 surface record][r11]

| Surface | Current deploy evidence | Verification target after designation |
| --- | --- | --- |
| Platform | Related `thebossplatform` deploy `6acb788162318600085314a2` is ready, context `production`, branch `build/boss-platform-v1`, build ID `6acb788162318600085314a0`, source `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. Related design drop `6ac966a0db28a6fe94bf4eed` is ready with source `drop`, no build ID and no Git commit. [Platform metadata](https://app.netlify.com/projects/thebossplatform/deploys/6acb788162318600085314a2) · [Design metadata](https://app.netlify.com/projects/boss-money-board-design-preview/deploys/6ac966a0db28a6fe94bf4eed) | A protected, dedicated platform host serving the exact Round 12 candidate, with the isolated synthetic Auth issuer and an owner-only deployment read-back. [Platform package](ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md) |
| Bossplus | Existing `bossplus` deploy `6ac65a86ff66630008c4f254` is ready, context `deploy-preview`, branch `build/approved-homepage`, build ID `6ac65a86ff66630008c4f252`, source `2956a394c6025009560ce969d75fea8e5d5f4f03`. [Bossplus metadata](https://app.netlify.com/projects/bossplus/deploys/6ac65a86ff66630008c4f254) | A different protected host serving the exact Round 12 candidate through `apps/platform`. The existing pointer continues to serve its recorded SHA until David authorizes any separate change. [Bossplus package](ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md) |

## Current execution

| Set | Executed / total | Evidence and remainder |
| --- | --- | --- |
| Current application gates (platform and bossplus) | 4/4 per surface | Harness-local results carried from R11-4. [Individual gate output][r11-local] |
| Additional isolation controls | 2/2 | Harness-local results carried from R11-4. [Issuer and runtime-selection output][r11-local] |
| Local build challenge, invalid credential and exact SHA | 3/3 per surface | Fresh loopback proof of two auth denials and exact SHA read-back. |
| Known six routes | 6/6 per surface | Fresh loopback pack. Account returned 200 and five protected routes returned their expected 307 redirects. |
| Synthetic SQL access fixture | 6/6 | R11-4 local SQL output proves all nine active persona mappings and the required synthetic access controls. [Run][r11-local] |
| Synthetic financial SQL | 27/27 | R11-4 local rollback-only output verifies the known separate accounting behavior. [Run][r11-local] |
| Original four guards | 0/4 | NOT RUN. Four engineer-owned callable case, expected output and runner gaps. The eventual hosted stage also needs the PLATFORM PREVIEW perimeter and served SHA. [Historical discovery][r11-history] |
| Original six-route manifest | NOT RUN | Engineer-owned manifest and expected outcomes are absent. The original home redirect also lacks a response trace and listener identity. [R8-3 source and local resolution][r8-routes] |
| Original signed hosted assertions | 0/9 | NOT RUN. Nine engineer-owned case/runner or fixture gaps detailed below. The eventual hosted stage separately needs the PLATFORM PREVIEW supported synthetic issuer. [Historical discovery][r11-history] |
| Current hosted perimeter and served SHA | 0/4 per surface | Four designation-dependent checks per surface. See the itemized table. |
| Current hosted routes | 0/6 per surface | Six designation-dependent checks per surface. See the itemized table. |
| Current signed synthetic platform pack | 0/2 | Two designation-dependent checks. See the itemized table. |

### Fresh protected loopback proof

Dependency installation with the writable npm cache reported
`added 201 packages in 7s` and exited 0. Both runs used a clean process
environment, a format-only public key and a synthetic project ref specific to
the selector. Each set `NEXT_PUBLIC_BOSS_PREVIEW_SURFACE`,
`NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF`,
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
`BOSS_PLATFORM_ORIGIN` and a separately generated ephemeral owner token.
The protected build wrapper ran from `apps/platform` at the clean Git HEAD.
After `node --import tsx scripts/check-env.ts`, the Next server listened
on `127.0.0.1` at port 39104 for platform or 39105 for bossplus. The test
ran `node --import tsx scripts/verify-preview-routes.ts` with the matching
`BOSS_PREVIEW_CHECK_SURFACE`, `BOSS_PREVIEW_CHECK_ORIGIN` and
`BOSS_PREVIEW_EXPECTED_COMMIT`. Both build and route pack invocations
exited 0. No hosted app session or form request was used.

#### Platform

```text
Building platform preview from 196ecd92ce57acc1cb2388f95dca3337bcb1ae28
✓ Compiled successfully in 17.9s
  Finished TypeScript in 13.1s ...
✓ Generating static pages using 4 workers (17/17) in 290ms
├ ƒ /preview-build
PASS platform build record owner challenge HTTP 401
PASS platform invalid app owner credential HTTP 401
PASS platform 196ecd92ce57acc1cb2388f95dca3337bcb1ae28 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

#### Bossplus

```text
Building bossplus preview from 196ecd92ce57acc1cb2388f95dca3337bcb1ae28
✓ Compiled successfully in 1429ms
  Finished TypeScript in 2.4s ...
✓ Generating static pages using 4 workers (17/17) in 375ms
├ ƒ /preview-build
PASS bossplus build record owner challenge HTTP 401
PASS bossplus invalid app owner credential HTTP 401
PASS bossplus 196ecd92ce57acc1cb2388f95dca3337bcb1ae28 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

The configuration checks also exited 0.

```text
PASS bash -n protected build wrapper and local SQL runner
PASS nested Netlify TOML parsed with protected selector, regular build fallback, publish path and robots header
```

## Historical source remainders

The R7-3 case search, R7-4 runner search, R8-3 route investigation, R9-4
inventory and R11-4 owning record establish the gaps below. In Round 12,
the GitHub commits connector again returned HTTP 422, `No commit found for SHA:
8bb1ec9` and `No commit found for SHA: 07705e5`, for the archived issuer and
assertion source. A remote head-name scan for `r3-`, `round3` or `round-3`
found only unrelated named Engage Stats branches. The available hosted packs
execute the currently defined cases. Historical proof requires the archived
or attributable equivalent runnable inputs.
[R7-3 guards][r7-guards] · [R7-4 signed][r7-signed] · [R8-3 routes][r8-routes] ·
[R9-4 inventory][r9] · [R11-4 historical rows][r11-history]

| Original item | Engineer-owned prerequisite (NOT RUN each) | Hosted prerequisite once the case is available |
| --- | --- | --- |
| Guard slot 1 of 4 | Callable case, expected output and runner/configuration. | PLATFORM PREVIEW protected host and served candidate build. |
| Guard slot 2 of 4 | Callable case, expected output and runner/configuration. | PLATFORM PREVIEW protected host and served candidate build. |
| Guard slot 3 of 4 | Callable case, expected output and runner/configuration. | PLATFORM PREVIEW protected host and served candidate build. |
| Guard slot 4 of 4 | Callable case, expected output and runner/configuration. | PLATFORM PREVIEW protected host and served candidate build. |
| Signed Org A denial of Org B | Original signed case and runner. The fresh signed pack implements the known behavior against its own fixture. | PLATFORM PREVIEW isolated issuer and synthetic Org A/B access rows. |
| Signed merchant denial of guardian, household and youth rows | Original signed case and runner. The fresh signed pack implements the known behavior with guardian controls against its own fixture. | PLATFORM PREVIEW isolated issuer and confirmed guardian and merchant personas. |
| Signed separate proceeds, commissions, platform revenue, refunds, recognition and Wallet value | Original signed case, runner and reviewed synthetic hosted campaign and Wallet seed. The financial SQL test covers known local behavior. | PLATFORM PREVIEW isolated candidate and compatible issuer for the scoped financial and Wallet projections. |
| Signed unidentified inventory entry 1 of 6 | Exact case, role, expectation, fixtures and runner. | PLATFORM PREVIEW compatible issuer and signed synthetic session. |
| Signed unidentified inventory entry 2 of 6 | Exact case, role, expectation, fixtures and runner. | PLATFORM PREVIEW compatible issuer and signed synthetic session. |
| Signed unidentified inventory entry 3 of 6 | Exact case, role, expectation, fixtures and runner. | PLATFORM PREVIEW compatible issuer and signed synthetic session. |
| Signed unidentified inventory entry 4 of 6 | Exact case, role, expectation, fixtures and runner. | PLATFORM PREVIEW compatible issuer and signed synthetic session. |
| Signed unidentified inventory entry 5 of 6 | Exact case, role, expectation, fixtures and runner. | PLATFORM PREVIEW compatible issuer and signed synthetic session. |
| Signed unidentified inventory entry 6 of 6 | Exact case, role, expectation, fixtures and runner. | PLATFORM PREVIEW compatible issuer and signed synthetic session. |

## Designation-dependent current checks

The surface headings name the designation needed by each check. The
[platform one-pass pack](#one-pass-run-packs) covers platform perimeter,
SHA and routes, then the signed SDK calls. The separate
[bossplus one-pass pack](#one-pass-run-packs) covers that perimeter, SHA and
routes. David owns both designations.

| Item | PLATFORM PREVIEW required property | BOSSPLUS PREVIEW required property | Status for every applicable surface |
| --- | --- | --- | --- |
| Anonymous hosting perimeter | Private Netlify gate on the exact platform host. | Private Netlify gate on the distinct bossplus host. | NOT RUN, BY DAVID DECISION PENDING |
| Missing app owner token | Owner visitor session reaching the exact platform origin. | Owner visitor session reaching the exact bossplus origin. | NOT RUN, BY DAVID DECISION PENDING |
| Incorrect app owner token | Owner visitor session and platform-specific app gate. | Owner visitor session and separately configured app gate. | NOT RUN, BY DAVID DECISION PENDING |
| Authorized no-store SHA read-back | Platform owner token and candidate deploy metadata. | Separate bossplus owner token and candidate deploy metadata. | NOT RUN, BY DAVID DECISION PENDING |
| `/boss-bucks-account` | Platform perimeter access and served candidate SHA. | Bossplus perimeter access and served candidate SHA. | NOT RUN, BY DAVID DECISION PENDING |
| `/app/boss-bucks/discounts` | Platform perimeter access, served candidate SHA and anonymous app request. | Bossplus perimeter access, served candidate SHA and anonymous app request. | NOT RUN, BY DAVID DECISION PENDING |
| `/app/boss-bucks/deals` | Platform perimeter access, served candidate SHA and anonymous app request. | Bossplus perimeter access, served candidate SHA and anonymous app request. | NOT RUN, BY DAVID DECISION PENDING |
| `/app/boss-bucks/discounts/near-me` | Platform perimeter access, served candidate SHA and anonymous app request. | Bossplus perimeter access, served candidate SHA and anonymous app request. | NOT RUN, BY DAVID DECISION PENDING |
| `/app/boss-bucks/discounts?surface=favorites` | Platform perimeter access, served candidate SHA and anonymous app request. | Bossplus perimeter access, served candidate SHA and anonymous app request. | NOT RUN, BY DAVID DECISION PENDING |
| `/app/boss-bucks/discounts?surface=account` | Platform perimeter access, served candidate SHA and anonymous app request. | Bossplus perimeter access, served candidate SHA and anonymous app request. | NOT RUN, BY DAVID DECISION PENDING |
| Fresh signed Org A own-row control and Org B denial | Pinned Platform Synthetic Auth issuer and provisioned Org A/B access fixtures. | Outside this pack. | NOT RUN, BY DAVID DECISION PENDING |
| Fresh signed merchant denial with guardian controls | Pinned Platform Synthetic Auth issuer and confirmed merchant and guardian access fixtures. | Outside this pack. | NOT RUN, BY DAVID DECISION PENDING |

## Preparation inventory

| Preparation | Re-verification and remaining input |
| --- | --- |
| Application owner gate and surface binding | `preview-gate.ts`, `preview-surfaces.ts` and local verifier are unchanged from R11-4. Its quoted controls demonstrate fail-closed behavior and issuer separation. The separate Netlify visitor gate needs each designation. [Gate output][r11-local] |
| Platform synthetic seed and verifier | The unchanged SQL fixture and opt-in SQL verifier remain tracked. The verifier's R11-4 focused run passed six assertions. Managed person creation and fixture provisioning require the PLATFORM PREVIEW's confirmable synthetic project ref. [Fixture](../supabase/tests/preview/round10_access_fixtures.sql) · [Verifier](../supabase/tests/preview/verify-round10-access-fixture.sql) · [SQL output][r11-local] |
| Bossplus anonymous fixture definition | The six GET requests in the unchanged route pack use no app Auth users or business rows. The separate empty synthetic backend needs the BOSSPLUS PREVIEW project's exact ref. [Route pack](../apps/platform/scripts/verify-preview-routes.ts) · [Bossplus package](ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md) |
| Deployment recording | Nested TOML, protected wrapper and `/preview-build` route remain tracked and unchanged. Real recorded IDs and owner read-back depend on each designation's exact candidate deploy. [Build wrapper](../apps/platform/scripts/build-protected-preview.sh) · [Route](../apps/platform/src/app/preview-build/route.ts) |
| Perimeter and route pack | Existing runner is bound to each compiled preview host and checked through the loopback route runs above. Hosted execution awaits each designation's private visitor access and candidate build. [Route pack](../apps/platform/scripts/verify-preview-routes.ts) |
| Signed access pack | The current script checks the platform selector, uses the same fixture values, and verifies its signed identities through the SDK and bound issuer. Its current assertions await the PLATFORM PREVIEW synthetic backend and confirmed accounts. [Signed pack](../apps/platform/scripts/verify-preview-signed-access.ts) |
| Historical run packs | Original cases and supporting inputs are the separate source remainders above. |

## One-pass run packs

Use these commands after the relevant designation and separate authorization
for a candidate deploy on the exact owner-only host. Check the candidate SHA
against GitHub and the deploy ID against Netlify. From `apps/platform`, provide
the matching `BOSS_PREVIEW_OWNER_TOKEN`, `BOSS_PREVIEW_VISITOR_COOKIE`,
`BOSS_PREVIEW_EXPECTED_COMMIT` and `BOSS_PREVIEW_EXPECTED_DEPLOY` via the
private environment. Stop the ordered pack on a perimeter, application gate
or build read-back failure. The pack makes GET requests.

### Platform

```sh
BOSS_PREVIEW_CHECK_SURFACE=platform \
BOSS_PREVIEW_CHECK_ORIGIN=https://boss-round10-platform-preview.netlify.app \
node --import tsx scripts/verify-preview-routes.ts
```

After the successful route pack, use the same platform selector, exact
synthetic Supabase URL, project ref and publishable key. Provide
`BOSS_PREVIEW_ORG_A_PASSWORD`, `BOSS_PREVIEW_GUARDIAN_PASSWORD` and
`BOSS_PREVIEW_MERCHANT_PASSWORD` privately for the confirmed synthetic
personas. [Platform designation](ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md)

```sh
node --import tsx scripts/verify-preview-signed-access.ts
```

### Bossplus

```sh
BOSS_PREVIEW_CHECK_SURFACE=bossplus \
BOSS_PREVIEW_CHECK_ORIGIN=https://boss-round10-bossplus-preview.netlify.app \
node --import tsx scripts/verify-preview-routes.ts
```

Use the separate owner visitor session and owner token. The pack does not
submit any form. [Bossplus designation](ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md)

## Standing designation asks

> Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview for Round 12, bind a dedicated synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.

> Designate boss-round10-bossplus-preview.netlify.app as the separate owner-only bossplus preview for Round 12, use the nested platform build with its own synthetic Supabase project, and retain the existing bossplus pointer at 2956a394.

[Platform package](ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md) · [Bossplus package](ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md)

[r11]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PREVIEW_EXECUTION.md
[r11-local]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PREVIEW_EXECUTION.md#fresh-local-execution
[r11-history]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PREVIEW_EXECUTION.md#itemized-historical-and-hosted-remainders
[r11-pack]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PREVIEW_EXECUTION.md#one-pass-run-packs
[r11-platform]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PLATFORM_PREVIEW_DESIGNATION.md
[r11-bossplus]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_BOSSPLUS_PREVIEW_DESIGNATION.md
[base-build]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_BUILD_RECORD.md
[r7-guards]: https://github.com/eaglevisiondigital/theboss/blob/cacd4f3b253e545f9d27caf8721d9a2e84932108/docs/ROUND_7_PREVIEW_GUARDS.md
[r7-signed]: https://github.com/eaglevisiondigital/theboss/blob/ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde/docs/ROUND_7_SIGNED_HOSTED_ASSERTIONS.md
[r8-routes]: https://github.com/eaglevisiondigital/theboss/blob/d4325e252c74ac9a85e73319444d237171ccc709/docs/ROUND_8_PREVIEW_ROUTES.md
[r9]: https://github.com/eaglevisiondigital/theboss/blob/13f061011ae3bd52d32cd599f1167d6d99a80367/docs/ROUND_9_PREVIEW_HOSTED_RECORD.md
