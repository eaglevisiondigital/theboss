# Round 12 platform preview designation

BOSS is not live and is not processing funds.

This package supersedes the platform designation package on `build/r11-4`
at `f8abecd320b4e3ae7ba0d9247705014e53fcec7a`. It carries the pinned host
and refreshes the designation request for the final Round 12 candidate.
[Round 11 platform designation](https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PLATFORM_PREVIEW_DESIGNATION.md)

## Host and visitor access

The proposed host is `boss-round10-platform-preview.netlify.app`. It retains
the host already pinned in the application and protected build wrapper.
David confirms availability and control of the hostname at designation.
Use a dedicated Netlify project with **Private** visibility scoped to
production and preview deploys where Project visibility is available. On a
plan that uses Password Protection, use **Team login** for all deploys. In
either case, project access is restricted to David, with no reviewers or
additional project members. Set the hosting perimeter before any build is
served so Netlify also protects adapter responses, static assets and deploy
aliases. [Netlify access controls](https://docs.netlify.com/manage/security/secure-access-to-sites/overview/)

The application applies a second HTTP Basic owner gate on the exact host.
Provide a distinct 32-byte token encoded as base64url through the server-only
`BOSS_PREVIEW_OWNER_TOKEN` runtime variable. Keep this token, the Netlify
visitor session and synthetic app session credentials separate.

## Build and synthetic issuer

Configure the dedicated project's base as `apps/platform` to load the
nested lockfile and `netlify.toml`. Set the following project-scoped values
in the contexts used by the preview build and runtime.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_BOSS_PREVIEW_SURFACE` | `platform` |
| `BOSS_PLATFORM_ORIGIN` | `https://boss-round10-platform-preview.netlify.app` |
| `NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF` | Exact ref of the designated Platform Synthetic project |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<designated platform project ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key dedicated to that same project |
| `BOSS_PREVIEW_OWNER_TOKEN` | Platform-only owner token in runtime secret scope |

Use a newly provisioned **Platform Synthetic** Supabase project with its own
database, Auth users and signing keys. Record its exact ref at designation.
Initialize from the candidate migrations and committed access fixture. Keep
signup disabled and exclude operational data, database restores and payment,
email and push provider credentials. After the safe database target has been
confirmed, create the nine distinct, confirmed `.invalid` personas by the
project's Auth administration workflow and seed the mappings and access rows
via the committed SQL fixture. The app pins the project ref and rejects
the canonical project in preview mode. [Synthetic preview fixture](../supabase/tests/preview/round10_access_fixtures.sql)

The proposed compatible issuer is the designated project's Supabase Auth
service at `https://<designated platform project ref>.supabase.co/auth/v1`.
The app validates cryptographic claims through the Supabase SDK and requires
a matching issuer, an authenticated nonanonymous identity and an unexpired
session. Archived issuer `8bb1ec9` and record `07705e5` both returned
GitHub HTTP 422 again in Round 12. The fresh issuer's hosted compatibility
must be demonstrated in the designated project. [JWT documentation](https://supabase.com/docs/guides/auth/jwts) [Round 12 evidence](ROUND_12_PREVIEW_EXECUTION.md)

## Served-build proof and verification sequence

The nested build wrapper verifies a clean checkout matching Netlify's
`COMMIT_REF` and a valid `DEPLOY_ID`. The build embeds these identifiers.
The owner-gated `GET /preview-build` must respond with
`{ surface, commit, deploy }` and `Cache-Control: no-store`. Match the
read-back to the independently obtained Netlify deploy metadata and the exact
GitHub candidate SHA. [Protected build wrapper](../apps/platform/scripts/build-protected-preview.sh)

In the dedicated project, use the route pack with the exact HTTPS origin,
the owner Netlify visitor cookie, the platform-only token, the candidate SHA
and the actual deploy ID. The pack checks the Netlify perimeter, the two app
owner credential denials, the authorized build read-back and all six
anonymous Account and Discounts routes. Then the fresh signed pack uses
the dedicated Auth issuer and the three synthetic credentials. It checks
Org A's own-row control and Org B denial, and merchant denial of household,
guardian and youth data with guardian positive controls. See the verification
record for commands, counts and exact remainders. [Round 12 verification sequence](ROUND_12_PREVIEW_EXECUTION.md#one-pass-run-packs)

| Preparation | State |
| --- | --- |
| App owner gate and local build proof | Local validation is recorded in the execution record. The hosting perimeter and recorded deploy ID await the designated Netlify project. |
| Synthetic access fixtures | Committed fixture and disposable verification are recorded. Managed Auth personas and fixture provisioning await the designated project's ref and administration. |
| Six routes and two fresh signed behavior checks | Run packs are committed. Hosted execution needs the private project, visitor session and candidate deploy metadata. Signed checks also need the matching Auth issuer and provisioned fixture. |
| Four historical guards and nine historical signed assertions | Exact guard inventory, six signed assertion definitions and the historical runner are source gaps. The archived issuer is unavailable. The known finance separation behavior has a focused local SQL check. Its exact hosted workflow and financial fixture are unavailable. The designation provides authorized hosting and a fresh issuer, and historical replay still requires the missing sources. |

**David ask.** Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview for Round 12, bind a dedicated synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.
