# BOSS staging parity checklist

Step 2B is complete. The owner verified the hosted and local ledgers at 160/160 on 2026-12-15. Keep that history intact. BOSS remains offline with funds processing disabled. This checklist covers the protected synthetic preview. No hosted configuration, deployment or signed hosted check was performed in this round.

## 1. Confirm the destination

- [x] **done in code** — The ordinary build pins the canonical project. Changing the URL alone fails validation. The protected preview checks a separate project ref, its HTTPS origin and its Auth issuer. See `apps/platform/src/lib/env/validation.ts`, `src/lib/auth/verified-identity.ts` and `src/lib/preview-gate.ts`.
- [ ] **needs owner action** — In `apps/platform`, run `npm run preview:staging -- plan` offline. Match the Step 2B project privately to the designated Platform Synthetic project and exact site in `scripts/preview/hosted-staging.ts` and `src/lib/preview-surfaces.ts`. Confirm it is disposable before adding synthetic identities. Stop if the project or intended use differs. Keep the public sites untouched.
- [ ] The proof runner requires **the exact Platform Synthetic and Bossplus Synthetic refs** in `scripts/preview/hosted-staging.ts`, even for a single site. Confirm both site assignments before hosted checks. Platform app configuration itself only needs its own project. Keep the companion empty, with no migrations, fixtures, users or business data. Use separate signing keys, credentials, tokens and site identities.

## 2. Check Supabase from the owner's machine

- [ ] **needs hosted access** — Verify project health and database TLS. On Platform, enable the Data API and expose only `public`. Keep `boss_private`, the other helper schemas, `auth` and `storage` outside that list. Check the migration-defined grants, role-specific RPC access and RLS. In particular, signed checks need filtered reads of `organizations`, `people`, `households`, `guardian_relationships` and `participants`. Do not grant blanket access. Disable the Data API on Bossplus.
- [ ] **needs hosted access** — Set each Auth Site URL to its designated app's exact HTTPS origin. Leave additional redirects empty. Disable public signup, anonymous sign-in and third-party providers. Enable email/password on Platform for admin-created, confirmed users only. Disable it on Bossplus. Confirm the managed issuer matches the project origin with the `/auth/v1` suffix. Sensitive RPCs check an active account and a matching unexpired Auth session. App permissions come from database relationships and roles.
- [ ] **needs owner action** — Keep external email and guardian enrollment/recovery outside the password-only proof. Later guardian email tests would require approved delivery to controlled inboxes, the exact `/auth/guardian-email/callback` redirect, PKCE exchange and verified email provenance. Enrollment that creates new users also requires a signup decision. See `src/lib/auth/guardian-email.ts`.
- [x] **done in code** — The migrations supply catalog data, including the inactive Emerald Coast market. There is no general `supabase/seed.sql`. No Supabase Edge Function, Realtime publication or database cron setup is required for this proof.

### Private Storage buckets

| Status | Bucket provisioned by migration | Limit | Allowed MIME types | Version |
| --- | --- | ---: | --- | --- |
| done in code | `boss-registration-documents` | 10 MiB | `application/pdf`, `image/jpeg`, `image/png` | `20261001231224` |
| done in code | `boss-communication-attachments` | 5 MiB | `application/pdf`, `image/jpeg`, `image/png` | `20261002062020` |
| done in code | `boss-engage-team-files` | 5 MiB | `image/jpeg`, `image/png`, `application/pdf`, `text/plain`, `text/csv` | `20261129143031` |
| done in code | `boss-private-media` | 5 MiB | `image/jpeg`, `image/png`, `video/mp4` | `20261202154010` |

- [ ] **needs hosted access** — No manual bucket creation is expected after Step 2B. Verify the four private entries, a global maximum of at least 10 MiB, `storage.allow_only_operation`, RLS on `storage.objects` and the nine authenticated policies (four INSERT, five SELECT). Investigate missing entries or broader access before proceeding. With appropriate test permissions, verify real Storage HTTP uploads, authorized downloads and denial to unrelated users. Clean up only test objects via Storage. Local metadata checks cannot establish byte delivery.
- [ ] **needs owner action** — Private media remains in `awaiting_scan` until an authorized scanner verifies the immutable object hash. No scanner or worker grant ships with the result function. Keep that restriction in place.

### Platform fixture

- [ ] **needs hosted access** — Check for existing seed data first. If already populated, verify the mappings below and investigate differences without deleting or reseeding. A fresh fixture requires empty `public.people` and `public.organizations`. Through managed Auth administration, ensure exactly nine distinct confirmed, active, nonanonymous email/password users. Use the exact synthetic addresses in `supabase/tests/preview/round10_access_fixtures.sql` for org-a, org-b, dual-org, merchant, guardian, youth, outsider, member-a and member-b. Retain org-a, guardian and merchant passwords privately. Stop on unexpected users or rows.
- [ ] **needs hosted access** — For a pristine, explicitly designated disposable Platform project only, run the following once in a single verified staging `psql` session from the repository root. The guard is a PostgreSQL session setting. Never run the local bootstrap, the local Auth placeholder verifier or the platform administrator bootstrap on this project for the fixture.

```sql
\set ON_ERROR_STOP on
SET boss.preview_environment = 'round10-throwaway';
\i supabase/tests/preview/round10_access_fixtures.sql
RESET boss.preview_environment;
```

- [ ] **needs hosted access** — Verify nine active account-to-person links, two organizations, eight organization memberships, one merchant staff assignment, one household with two members, one active guardianship and a youth participant. The fixture creates no financial transactions or administrator grants.

## 3. Configure the protected app

Paths below are relative to `apps/platform`. Keep secrets out of Git, logs, screenshots, public variables and PRs.

| Status | Action |
| --- | --- |
| needs owner action | Generate a distinct random 32-byte, unpadded base64url owner token per site and retain it privately. |
| needs hosted access | Verify the exact Netlify site ID and HTTPS origin against `scripts/preview/hosted-staging.ts`. Confirm Team login on every deploy, only the designated owner admitted, repository and candidate SHA, base `apps/platform`, nested `netlify.toml`, executable `scripts/build-protected-preview.sh` and publish directory `.next`. The app owner challenge is a second gate. |
| needs hosted access | Scope `NEXT_PUBLIC_BOSS_PREVIEW_SURFACE`, `NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF`, `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the selected site at build and runtime. Match the surface, noncanonical project ref, bare HTTPS project origin and modern publishable key to the same project. Public inputs are compiled in. Changing them requires a fresh approved build. |
| needs hosted access | Set `BOSS_PLATFORM_ORIGIN` at build and runtime to that site's exact bare HTTPS origin. Set `BOSS_PREVIEW_OWNER_TOKEN` only on the server where the proxy runs. Keep database passwords, service-role keys and all private credentials out of public inputs. The app needs no database connection string. |
| done in code | `netlify.toml` supplies `NODE_VERSION`, `NPM_FLAGS` and `NEXT_TELEMETRY_DISABLED`. Leave `NODE_ENV` and `npm_lifecycle_event` to the framework and scripts. Netlify supplies `NETLIFY`, `COMMIT_REF` and `DEPLOY_ID`. The wrapper checks a clean checkout, matching SHA and deploy ID. `next.config.ts` derives `BOSS_DIAGNOSTIC_COMMIT` and `BOSS_DIAGNOSTIC_DEPLOY`. |
| needs owner action | Keep optional external services off. Leave `BOSS_DISCOUNTS_GEOCODER` unset to disable Census geocoding. Weather and third-party video feeds may make external requests when exercised. Exclude those features from this proof. Keep Engage push inputs `BOSS_ENGAGE_VAPID_PUBLIC_KEY`, `BOSS_ENGAGE_VAPID_PRIVATE_KEY`, `BOSS_ENGAGE_PUSH_SUPABASE_KEY` and `BOSS_ENGAGE_PUSH_WORKER_TOKEN` unset. |
| needs owner action | Leave the scheduled Discounts worker disabled. Omit `BOSS_DISCOUNTS_EXPIRY_PUSH_ENABLED`, `BOSS_DISCOUNTS_EXPIRY_SUPABASE_PROJECT_REF`, `BOSS_DISCOUNTS_EXPIRY_VAPID_PUBLIC_KEY`, `BOSS_DISCOUNTS_EXPIRY_VAPID_PRIVATE_KEY` and `BOSS_DISCOUNTS_EXPIRY_WORKER_JWT`. Keep external email, payment connections and paid add-ons unconfigured. Leave all funds capabilities disabled. |

## 4. Verify from the owner's machine

Run commands from `apps/platform`. Keep proof inputs in a private runner environment separate from the app configuration. A new hosted build requires separate approval. No deploy is authorized here.

| Status | Action |
| --- | --- |
| done in code | `npm run check:env` validates app configuration offline. `npm run preview:staging -- plan` shows the designated pair. The health route checks configuration only. It does not contact Auth or the database. |
| needs owner action | Supply `BOSS_STAGING_CANDIDATE_SHA`, `BOSS_STAGING_PLATFORM_PROJECT_REF` and `BOSS_STAGING_BOSSPLUS_PROJECT_REF`. Use the full approved SHA and independently verified project refs. |
| needs owner action | For Platform, supply `BOSS_STAGING_PLATFORM_SITE_ID`, `BOSS_STAGING_PLATFORM_DEPLOY_ID`, `BOSS_STAGING_PLATFORM_PUBLISHABLE_KEY`, `BOSS_STAGING_PLATFORM_OWNER_TOKEN`, `BOSS_STAGING_PLATFORM_VISITOR_COOKIE`, `BOSS_STAGING_PLATFORM_ORG_A_PASSWORD`, `BOSS_STAGING_PLATFORM_GUARDIAN_PASSWORD` and `BOSS_STAGING_PLATFORM_MERCHANT_PASSWORD`. Use one `nf_jwt` visitor cookie for the selected site. The runner rejects extra cookies, duplicate names and application sessions. |
| needs owner action | Only for the separate Bossplus checks, supply `BOSS_STAGING_BOSSPLUS_SITE_ID`, `BOSS_STAGING_BOSSPLUS_DEPLOY_ID`, `BOSS_STAGING_BOSSPLUS_PUBLISHABLE_KEY`, `BOSS_STAGING_BOSSPLUS_OWNER_TOKEN` and `BOSS_STAGING_BOSSPLUS_VISITOR_COOKIE`. Keep all per-site inputs distinct. |
| done in code | The wrapper passes `BOSS_PREVIEW_CHECK_SURFACE`, `BOSS_PREVIEW_CHECK_ORIGIN`, `BOSS_PREVIEW_EXPECTED_COMMIT`, `BOSS_PREVIEW_EXPECTED_DEPLOY`, `BOSS_PREVIEW_OWNER_TOKEN` and `BOSS_PREVIEW_VISITOR_COOKIE` to route checks. Signed checks get the four public inputs plus `BOSS_PREVIEW_ORG_A_PASSWORD`, `BOSS_PREVIEW_GUARDIAN_PASSWORD` and `BOSS_PREVIEW_MERCHANT_PASSWORD`. No additional site variables are needed for these scripts. |
| needs owner action | Run `npm run check:env` with the intended app inputs. Check the exact preview host and owner token separately because that command does not validate them. Then run `npm run preview:staging -- check platform` offline with the private proof inputs. Use `npm run preview:staging -- check bossplus` for the companion site. These validate inputs only. |
| needs hosted access | When approved and ready, independently match site, commit SHA, ready deploy ID, project and issuer. Run `npm run preview:staging -- run platform` once. Expect hosting perimeter denial, two owner-gate denials, a no-store `/preview-build` match, six route checks, then two signed Data API checks (Org A isolation and merchant denial with guardian controls). Stop on failure. The separate `npm run preview:staging -- run bossplus` omits signed checks. Retain redacted evidence against the deploy and commit. |

### Local tooling only

- [x] **done in code** — Local and CI inputs that require no manual staging configuration include `GITHUB_WORKSPACE`, `PG_BINDIR`, `PGHOST`, `PGPORT`, `PGUSER`, `PGDATABASE`, `PGAPPNAME`, `PGPASSFILE`, `GLOBAL_FUNDRAISING_CAPTURE_TYPES`, `BOSS_GROUP_TEST_SOCKET`, `BOSS_LOCAL_UI_ORIGIN`, `BOSS_LOCAL_TLS_DIR`, `BOSS_TEST_LOCAL_BUILD`, `BOSS_TEST_OUTPUT`, `BOSS_TEST_PLAYWRIGHT_MODULE`, `BOSS_TEST_BROWSER_EXECUTABLE`, `BOSS_TEST_ORCA_LOG`, `NODE_OPTIONS`, `TZ`, `PATH`, `LANG` and `LC_ALL`.
