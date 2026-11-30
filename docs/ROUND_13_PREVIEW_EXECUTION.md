# Round 13 preview execution

BOSS is not live and is not processing funds.

R13-4 branched from the GitHub-verified `build/r13-1` head
`786bbd98afabbe928364fe6d1520294a2549fec6`. The Round 13 build record at that commit covers the consolidated
application. R13-4's protected build and focused runner verification apply
to `8e27d656e4c47f6e16250c8e93ac6c9ef6cfb774` on this branch. The protected builds supersede the normal
build record only for the two preview selectors on the R13-4 tested source.
[Round 13 build record][build]

## Round 12 owning evidence

GitHub advertised `build/r12-4` at
`dcfc75474454c60a38b1d41ab42bf1ac2939fe28`, and both the GitHub commit
connector and local Git resolved that exact SHA. Its two packages used the
same exact origins as this round. The owning record's results were:

| Item | Round 12 owning result |
| --- | --- |
| Application owner gate for each surface | Harness-local 4/4 per surface. Missing credential 401 with private cache control, incorrect credential 401, owner permitted at the configured host, and missing configuration or wrong host fail closed. [R12 owning result][r12] |
| Additional isolation | Harness-local 2/2. Separately pinned issuer, and embedded bossplus selector without runtime credentials closed at 503. [R12 owning result][r12] |
| Build read-back and credential challenges | Fresh harness-local 3/3 per surface at `196ecd92ce57acc1cb2388f95dca3337bcb1ae28`. The missing and incorrect app credentials returned 401 and the owner read the exact commit with `Cache-Control: no-store`. [R12 quoted output][r12-local] |
| Six current routes | Fresh harness-local 6/6 per surface. `/boss-bucks-account` returned 200, Account heading and link, and no `Location`. Each of the five app routes returned 307 with the expected same-origin sign-in location. The exact per-route output is in the owning record. Hosted route execution was 0/6 each. [R12 quoted output][r12-local] |
| Synthetic access and finance fixtures | Harness-local 6/6 access fixture assertions and 27/27 focused financial SQL assertions. [R12 owning result][r12] |
| Original guards and signed assertions | NOT RUN, 0/4 original guards and 0/9 original signed hosted assertions. Each guard lacks callable case, expected output and runner configuration. The signed source findings are carried individually below. [R12 historical rows][r12-historical] |
| Original route manifest and home trace | NOT RUN. The exact route manifest, expected responses, and home-redirect response trace and listener identity are absent. [R12 historical rows][r12-historical] |
| Current hosted perimeter, SHA and routes | NOT RUN, 0/4 perimeter/app gate/read-back and 0/6 route checks per surface. The then-pending designations needed separate hosting perimeter access and exact served candidate builds. [R12 designation rows][r12-hosted] |
| Current signed synthetic platform cases | NOT RUN, 0/2. Needed platform's isolated synthetic issuer and provisioned fixture. [R12 designation rows][r12-hosted] |
| Preparation | Local application gate, nested build wrapper, build-record route, fixture and hosted run packs existed. Both owner-only hosting projects, exact candidate deploys and hosted synthetic inputs had yet to be confirmed or used. [R12 inventory][r12-prep] |

The two R12-4 packages are committed at the verified R12-4 head. The original
one-line asks appear as historical quotes in the updated
[platform designation](ROUND_13_PLATFORM_PREVIEW_DESIGNATION.md) and
[bossplus designation](ROUND_13_BOSSPLUS_PREVIEW_DESIGNATION.md).
R13-1 establishes both designations as **GIVEN BUT NOT EXECUTED** in Round
12. Both owner-only designations are MADE by David on November 29, 2026,
at 8:44 p.m. CST. This round records execution under those decisions. [R13-1 establishment][establish]

## Current surface evidence

On November 30, 2026, Netlify Get Projects with search `boss` returned
`thebossplatform`, `boss-money-board-design-preview`, `bossplus` and
`thebossplus`. Exact-name searches for `boss-round10-platform-preview`
and `boss-round10-bossplus-preview` each returned `[]`. The connected
Supabase List Projects returned neither Platform Synthetic nor Bossplus
Synthetic. The three current pointer IDs matched individual Netlify Get
Deploy records:

| Surface | Current pointer evidence | Owner-only target |
| --- | --- | --- |
| Platform | Related `thebossplatform` deploy `6acb788162318600085314a2`, ready, context `production`, branch `build/boss-platform-v1`, build ID `6acb788162318600085314a0`, commit `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. The design drop `6ac966a0db28a6fe94bf4eed` is ready with source `drop`, no build ID and no Git commit. [Platform deploy][netlify-platform] [Design drop][netlify-design] | Exact candidate SHA on `boss-round10-platform-preview.netlify.app`, private perimeter, dedicated synthetic Auth issuer and matched owner-only build read-back. [Platform decision and execution](ROUND_13_PLATFORM_PREVIEW_DESIGNATION.md) |
| Bossplus | Existing `bossplus` deploy `6ac65a86ff66630008c4f254`, ready, context `deploy-preview`, branch `build/approved-homepage`, build ID `6ac65a86ff66630008c4f252`, commit `2956a394c6025009560ce969d75fea8e5d5f4f03`. [Bossplus deploy][netlify-bossplus] | Exact candidate SHA through the nested pipeline on `boss-round10-bossplus-preview.netlify.app`, private perimeter and separate synthetic project. The existing pointer continues serving `2956a394` pending David's separate word. [Bossplus decision and execution](ROUND_13_BOSSPLUS_PREVIEW_DESIGNATION.md) |

The inventory establishes what the connected accounts can see. Hosting and
data-plane configuration were inspected through read-only metadata. There
was no HTTP request to either hosted app.

## Hosted execution under the designations

The hosting input owner is **DAVID**, as the owner of preview access. For
PLATFORM PREVIEW the required deployment input is the exact Netlify site ID
for `boss-round10-platform-preview.netlify.app`, its configured owner-only
visitor gate, and the ready preview deploy ID and exact GitHub SHA it serves.
App requests also require owner-authorized visitor and app authentication
through a private channel. The separate Platform Synthetic project ref and
verified compatible issuer must match that deploy's configuration. The
signed cases additionally require confirmed synthetic identities and fixture
rows. For BOSSPLUS PREVIEW the equivalent inputs are independent and must
match `boss-round10-bossplus-preview.netlify.app`, its separate owner-bound
access, ready deploy and SHA, and its own empty synthetic backend. The
designation authorizes the named scope. The connected metadata supplies
neither site and no ready deploy for either designated origin.

| Current item | PLATFORM PREVIEW exact input, owner DAVID | BOSSPLUS PREVIEW exact input, owner DAVID |
| --- | --- | --- |
| Anonymous hosting perimeter | NOT RUN. Exact platform site ID and its configured owner-only visitor gate on the designated origin. | NOT RUN. Exact separate bossplus site ID and its configured owner-only visitor gate on the designated origin. |
| Missing app owner credential | NOT RUN. Protected platform deployment and owner visitor session reaching the app. | NOT RUN. Protected bossplus deployment and its independent owner visitor session reaching the app. |
| Incorrect app owner credential | NOT RUN. Protected platform deployment, owner visitor access and enabled platform app owner gate. | NOT RUN. Protected bossplus deployment, separate owner visitor access and enabled bossplus app owner gate. |
| Authorized no-store SHA read-back | NOT RUN. Exact ready platform candidate deploy ID, served GitHub SHA, owner visitor and platform app access. | NOT RUN. Exact ready bossplus candidate deploy ID, served GitHub SHA, separate visitor and bossplus app access. |
| `/boss-bucks-account` | NOT RUN. Verified platform perimeter, ready candidate deploy ID and SHA, and platform owner access. | NOT RUN. Verified bossplus perimeter, ready candidate deploy ID and SHA, and separate bossplus owner access. |
| `/app/boss-bucks/discounts` | NOT RUN. Platform perimeter and exact candidate deploy with platform owner access and anonymous app session. | NOT RUN. Bossplus perimeter and exact candidate deploy with bossplus owner access and anonymous app session. |
| `/app/boss-bucks/deals` | NOT RUN. Platform perimeter and exact candidate deploy with platform owner access and anonymous app session. | NOT RUN. Bossplus perimeter and exact candidate deploy with bossplus owner access and anonymous app session. |
| `/app/boss-bucks/discounts/near-me` | NOT RUN. Platform perimeter and exact candidate deploy with platform owner access and anonymous app session. | NOT RUN. Bossplus perimeter and exact candidate deploy with bossplus owner access and anonymous app session. |
| `/app/boss-bucks/discounts?surface=favorites` | NOT RUN. Platform perimeter and exact candidate deploy with platform owner access and anonymous app session. | NOT RUN. Bossplus perimeter and exact candidate deploy with bossplus owner access and anonymous app session. |
| `/app/boss-bucks/discounts?surface=account` | NOT RUN. Platform perimeter and exact candidate deploy with platform owner access and anonymous app session. | NOT RUN. Bossplus perimeter and exact candidate deploy with bossplus owner access and anonymous app session. |
| Current signed Org A own-row and Org B denial | NOT RUN. Platform Synthetic project ref, matched issuer, Org A synthetic session and provisioned Org A/B access fixture. | Outside the bossplus pack. |
| Current signed merchant denial with guardian positive controls | NOT RUN. Platform Synthetic project ref, matched issuer, confirmed merchant and guardian synthetic sessions and the access fixture mapping both personas. | Outside the bossplus pack. |

| Current set | Platform executed / total | Platform remaining | Bossplus executed / total | Bossplus remaining |
| --- | --- | --- | --- | --- |
| Hosted perimeter, app gate and read-back | 0/4 | 4 | 0/4 | 4 |
| Hosted anonymous app routes | 0/6 | 6 | 0/6 | 6 |
| Signed synthetic access | 0/2 | 2 | Outside the pack | Outside the pack |

## Historical source remainders

The archived issuer and assertion source returned
`HTTP 422, No commit found for SHA: 8bb1ec9` and
`HTTP 422, No commit found for SHA: 07705e5`. A remote head-name scan
found the known Round 7 preview guard evidence branch and unrelated
Round 3 Engage Stats branches, consistent with the source search in the
owning record. The legacy source requirements below remain with **ENGINEER**,
`build/r13-4`, for attributable runnable evidence. The hosted prerequisites
in the preceding section will still apply to a recovered runner. [R12 owning source audit][r12-historical]

| Original item | Execution | Engineer-owned missing input |
| --- | --- | --- |
| Guard 1 of 4 | NOT RUN | Callable case, expected output and runner configuration. |
| Guard 2 of 4 | NOT RUN | Callable case, expected output and runner configuration. |
| Guard 3 of 4 | NOT RUN | Callable case, expected output and runner configuration. |
| Guard 4 of 4 | NOT RUN | Callable case, expected output and runner configuration. |
| Historical route manifest and original home redirect | NOT RUN | Exact named manifest, expected responses, and home-redirect response trace and listener identity. |
| Signed Org A denial of Org B | NOT RUN | Original signed case and runner or attributable equivalent. Current pack covers the known behavior with its own synthetic fixture. |
| Signed merchant denial of guardian, household and youth rows | NOT RUN | Original signed case and runner or attributable equivalent. Current pack covers the known behavior with guardian controls against its own synthetic fixture. |
| Signed separation of proceeds, commissions, platform revenue, refunds, recognition and Wallet value | NOT RUN | Exact signed workflow and runner with reviewed synthetic campaign and Wallet seed. Focused local SQL output covers the known financial separation behavior. |
| Signed unidentified inventory entry 1 of 6 | NOT RUN | Exact case, role, expectation, fixture and runner. |
| Signed unidentified inventory entry 2 of 6 | NOT RUN | Exact case, role, expectation, fixture and runner. |
| Signed unidentified inventory entry 3 of 6 | NOT RUN | Exact case, role, expectation, fixture and runner. |
| Signed unidentified inventory entry 4 of 6 | NOT RUN | Exact case, role, expectation, fixture and runner. |
| Signed unidentified inventory entry 5 of 6 | NOT RUN | Exact case, role, expectation, fixture and runner. |
| Signed unidentified inventory entry 6 of 6 | NOT RUN | Exact case, role, expectation, fixture and runner. |

Historical guards remain 0/4 executed, with 4 remaining. Historical signed
hosted assertions remain 0/9 executed, with 9 remaining. The original route
manifest remains a source gap with an unestablished baseline denominator.

## Engineer preparation and focused verification

| Preparation | Evidence |
| --- | --- |
| App owner gate and isolation | Local verifier re-runs the missing/incorrect credential, owner admission, missing configuration/wrong host and pinned issuer controls. The built bossplus loopback mode separately checks the missing runtime selector and owner secret. See quoted output below. [Local verifier](../apps/platform/scripts/verify-preview-local.ts) |
| Platform synthetic seed and verifier | The fixture and opt-in SQL verifier remain tracked. The SQL verification inputs match the tested Round 12 final candidate; carry its 6/6 fresh focused fixture run and the targeted 27/27 local financial assertions. Managed platform personas and fixture rows await the confirmed separate managed project. [Fixture](../supabase/tests/preview/round10_access_fixtures.sql) [SQL run][r12-final-sql] |
| Bossplus anonymous fixture definition | Six documented GETs with no application Auth users or business fixture rows. They ran in loopback below. The dedicated empty managed backend ref remains a hosting input. |
| Deployment recording | Both protected builds use the exact branch SHA. Their read-back tests check missing/invalid credential and expected SHA with no-store. Hosted read-back requires the actual deploy metadata identified above. [Build wrapper](../apps/platform/scripts/build-protected-preview.sh) [Read-back route](../apps/platform/src/app/preview-build/route.ts) |
| Perimeter and route run pack | The existing hosted anonymous check now runs first, before sending owner visitor or app credentials. The script stops on a failed perimeter preflight. Local fetch mocks verify ordering and failure without making network requests. Both protected loopback builds verify the existing route pack behavior. [Route pack](../apps/platform/scripts/verify-preview-routes.ts) |
| Signed access run pack | Inspecting the unchanged pack and fixture gives the exact platform selector, bound issuer, three synthetic personas and two checks. Execution requires the managed platform inputs above. [Signed pack](../apps/platform/scripts/verify-preview-signed-access.ts) |
| Historical packs | Exact cases, fixture inputs and runner gaps remain in the item table above. |

The current one-pass commands and environment inputs remain in the Round
12 execution record. The cited reference is for the run commands; the
current execution status is recorded here. [Run commands][r12-pack]

### Local gate and preflight output

The local gate verifier and the embedded-selector loopback each exited 0. The
two mocked perimeter scenarios intercept all fetch calls in process.
The valid anonymous denial fixture completed the configured pack with exit 0.
The unexpected HTTP 200 fixture stopped before any credential-bearing request
and returned the expected exit 1. These mock results verify run-pack behavior.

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
PASS mocked denied perimeter allowed credential-bearing checks only after the anonymous request
PASS mocked open perimeter stopped after one anonymous request before either credential was sent
```

`npm run typecheck`, `npm run lint` and the two `bash -n` checks exited 0.
The nested Netlify TOML parsed with protected selector, regular build
fallback, publish directory and robots header.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit
Generating route types...
✓ Types generated successfully
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

### Protected loopback output

Each invocation used a clean checkout, its own format-only configuration
and an ephemeral owner token. The protected build wrapper and each
route pack exited 0. Both builds include application TypeScript verification.

#### Platform

```text
Building platform preview from 8e27d656e4c47f6e16250c8e93ac6c9ef6cfb774
✓ Compiled successfully in 21.1s
  Finished TypeScript in 13.0s ...
✓ Generating static pages using 4 workers (17/17) in 293ms
├ ƒ /preview-build
Platform public and server environment validation passed.
PASS platform build record owner challenge HTTP 401
PASS platform invalid app owner credential HTTP 401
PASS platform 8e27d656e4c47f6e16250c8e93ac6c9ef6cfb774 deploy local served with Cache-Control: no-store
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
Building bossplus preview from 8e27d656e4c47f6e16250c8e93ac6c9ef6cfb774
✓ Compiled successfully in 1171ms
  Finished TypeScript in 1978ms ...
✓ Generating static pages using 4 workers (17/17) in 323ms
├ ƒ /preview-build
Platform public and server environment validation passed.
PASS bossplus build record owner challenge HTTP 401
PASS bossplus invalid app owner credential HTTP 401
PASS bossplus 8e27d656e4c47f6e16250c8e93ac6c9ef6cfb774 deploy local served with Cache-Control: no-store
PASS /boss-bucks-account HTTP 200, Location absent, Account heading and account link rendered
PASS /app/boss-bucks/discounts HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts
PASS /app/boss-bucks/deals HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdeals
PASS /app/boss-bucks/discounts/near-me HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me
PASS /app/boss-bucks/discounts?surface=favorites HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites
PASS /app/boss-bucks/discounts?surface=account HTTP 307 Location /login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount
PASS 6/6 current anonymous application route checks
```

[build]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_BUILD_RECORD.md
[establish]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_R12_ESTABLISHMENT.md#four-round-12-execution-states
[r12]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md
[r12-local]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md#fresh-protected-loopback-proof
[r12-historical]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md#historical-source-remainders
[r12-hosted]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md#designation-dependent-current-checks
[r12-prep]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md#preparation-inventory
[r12-pack]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md#one-pass-run-packs
[r12-final-sql]: https://github.com/eaglevisiondigital/theboss/blob/c4dabf65a2d00c369108c2d422bce9c85c655153/docs/ROUND_12_FINAL_GATE.md#final-disposable-postgresql-evidence
[netlify-platform]: https://app.netlify.com/projects/thebossplatform/deploys/6acb788162318600085314a2
[netlify-design]: https://app.netlify.com/projects/boss-money-board-design-preview/deploys/6ac966a0db28a6fe94bf4eed
[netlify-bossplus]: https://app.netlify.com/projects/bossplus/deploys/6ac65a86ff66630008c4f254
