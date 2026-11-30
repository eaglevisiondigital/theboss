# Round 13 platform preview designation and execution

BOSS is not live and is not processing funds.

**MADE, owner-only.** David designated the platform preview on November
29, 2026, at 8:44 p.m. CST. R13-1 verified that the designation-dependent
runs were unexecuted in Round 12. This record carries the Round 12
designation form by reference and updates its execution status with the
Round 13 evidence. [R13-1 approval establishment][establish]
[Round 12 platform package on build/r12-4 at dcfc7547][r12-platform]

## Designated setup

The exact platform preview host is
`boss-round10-platform-preview.netlify.app`. Its dedicated Netlify project
uses **Private** hosting visibility or **Team login** protection on all
deploys, with David as the sole visitor. The exact host also has the
application's HTTP Basic owner gate with its platform-specific token in
server-only runtime configuration. The Netlify visitor session reaches the
perimeter and the app token reaches the app gate. [Round 12 host and access][r12-platform]

The separately provisioned **Platform Synthetic** Supabase project
provides the database, confirmed synthetic personas and an exact project
ref. Its Auth issuer must be
`https://<designated platform project ref>.supabase.co/auth/v1`. The app
pins that project and validates the issuer through the SDK. The local
pinning and fixture checks are in the execution record. The connected
Supabase project inventory did not show the designated synthetic project.
[Round 12 synthetic backend and issuer][r12-platform]
[Round 13 focused verification](ROUND_13_PREVIEW_EXECUTION.md#engineer-preparation-and-focused-verification)

The nested build runs from `apps/platform`. It verifies the clean
GitHub candidate checkout, embeds Netlify's exact commit and deploy
identifiers, and records them through the owner-only `GET /preview-build`
with a no-store response. A matching Netlify deploy record and app
read-back prove the exact served candidate. The one-pass verification
covers independent hosting perimeter and app gates, exact SHA read-back,
six anonymous app routes, and two signed synthetic access behaviors.
[Round 12 build recording and sequence][r12-platform]
[Round 13 itemized proof](ROUND_13_PREVIEW_EXECUTION.md#hosted-execution-under-the-designations)

## Execution under the designation

**NOT EXECUTED.** The connected projects did not supply a hosted candidate,
owner access, or the separate managed issuer and synthetic fixture.

| Hosted set | Executed / total | Remaining | Required property and input |
| --- | --- | --- | --- |
| Perimeter, app gates and exact SHA read-back | 0/4 | 4 | DAVID. Exact site ID, verifiable owner-only hosting perimeter, ready candidate deploy ID and SHA, and owner-authorized visitor and platform app access. |
| Six known Account and Discounts routes | 0/6 | 6 | DAVID. Verified platform perimeter, ready candidate deploy with served GitHub SHA and private owner access. |
| Fresh signed synthetic scope | 0/2 | 2 | DAVID. Exact separate Platform Synthetic project ref, compatible issuer, privately available confirmed synthetic org-a, guardian and merchant sessions, and their provisioned access rows. |
| Original four guards and nine signed hosted cases | 0/4 and 0/9 | 4 and 9 | ENGINEER. Original cases, callable runner and configuration, and exact signed fixture inputs as itemized. The eventual hosted run additionally needs the owner-supplied platform properties above. |

Exact project search returned `[]`. The related platform and design drop
deployments have different source attribution. The platform owner-only
Netlify project and deploy, and the separate managed backend and issuer,
could not be established from the connected account. [Current surface evidence](ROUND_13_PREVIEW_EXECUTION.md#current-surface-evidence)

The existing app gate, build wrapper, and fixture and read-back machinery
were re-verified. The current hosted route pack now checks the anonymous
Netlify perimeter before sending private credentials. The two signed
checks remain prepared in the tracked script. Complete local preparation,
quoted test runs, and all exact missing inputs are recorded together.
[Preparation and focused verification](ROUND_13_PREVIEW_EXECUTION.md#engineer-preparation-and-focused-verification)

The Round 12 package's original wording is retained as historical evidence.

> Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview for Round 12, bind a dedicated synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.

[establish]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_R12_ESTABLISHMENT.md#four-round-12-execution-states
[r12-platform]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md
