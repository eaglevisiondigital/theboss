# BOSS synthetic staging for AC7–AC11

BOSS is not live and is not processing funds. This configuration prepares the two designated synthetic backends and three proof packs. The current staging round uses only the offline plan and preflight. Provisioning awaits David's approval of the quoted $20/month total. The two designated Netlify sites currently require Team login on all deploys and have no ready deploy ID.

## Project configuration

Run `npm run preview:staging -- plan` from `apps/platform` for the [machine-readable configuration](../apps/platform/scripts/preview/hosted-staging.ts). The command prints the plan without requiring credentials or contacting a provider.

| Setting | Platform | Bossplus |
| --- | --- | --- |
| Supabase organization | Eagle Vision Digital | Eagle Vision Digital |
| Exact project name | `Platform Synthetic` | `Bossplus Synthetic` |
| Region and compute | `us-east-1`, Micro | `us-east-1`, Micro |
| Hosted app | `https://boss-round10-platform-preview.netlify.app` | `https://boss-round10-bossplus-preview.netlify.app` |
| Netlify site ID | `e51a835c-2b8b-4083-95d6-19b56e2e6af9` | `67ec6e84-6c58-4626-ab47-022d826c1523` |
| Auth email/password sign-in | Enabled for the nine admin-created personas | Disabled |
| Data API | Enabled, exposed schema `public` | Disabled |
| Schema and data | Candidate migrations and the tracked Round 10 access fixture only | Empty, with zero Auth users and business rows |

The plan selects AWS US East (N. Virginia) and Micro compute as staging defaults. Use one newly generated database password and project-specific signing keys per project. Enforce database TLS on both. Disable public signup, anonymous sign-in and third-party Auth providers. Set each Auth Site URL to its own HTTPS app origin with an empty additional redirect allowlist. Keep billing add-ons, external email and push services and payment connections unconfigured. Use fresh projects with new refs and publishable keys.

## Later owner-approved setup

1. After David approves the $20/month quote, use **New project** in Eagle Vision Digital for the two explicit project names, region and compute above. Record each ref and publishable key privately. Confirm that both projects are healthy and configure the listed settings before connecting them to Netlify.
2. Apply `supabase/migrations` from the exact candidate to the new Platform Synthetic database. Create and confirm the nine email/password personas in the project Auth administration workflow using the `@r10-preview.example.invalid` addresses in the manifest. Retain the Org A, guardian and merchant passwords privately. After verifying the connected database belongs to Platform Synthetic, apply `supabase/tests/preview/round10_access_fixtures.sql` with `boss.preview_environment` set to `round10-throwaway` for that database session. Leave Bossplus Synthetic empty. The [local six-assertion verification](../supabase/tests/preview/verify-round10-access-fixture.sql) checks the fixture and role isolation in disposable PostgreSQL.
3. Before deploying the approved candidate to the two designated sites, independently read back each site's Team login protection on all deploys, David's exclusive visitor access, repository and `apps/platform` base. Keep existing public sites outside this setup. Verify the project-scoped values below per site. The corresponding managed issuer is `https://<ref>.supabase.co/auth/v1`. Retain the site ID, ready deploy ID and exact deploy commit from Netlify together with the GitHub candidate SHA. The owner-only `/preview-build` response proves the served surface, deploy ID and commit. The issuer binding comes from the separate site configuration read-back and the Platform Synthetic signed identity checks.

| Netlify variable | Site-scoped value |
| --- | --- |
| `NEXT_PUBLIC_BOSS_PREVIEW_SURFACE` | `platform` or `bossplus`, according to site |
| `BOSS_PLATFORM_ORIGIN` | Exact HTTPS app origin from the configuration |
| `NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF` | Corresponding synthetic project ref |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<corresponding-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Corresponding project's publishable key |
| `BOSS_PREVIEW_OWNER_TOKEN` | Distinct server-only 32-byte base64url owner token |

The [clean-source build wrapper](../apps/platform/scripts/build-protected-preview.sh) requires Netlify's `COMMIT_REF` to match its checkout and `DEPLOY_ID` to identify the build. Retain the existing protected build and runtime scopes for the site-specific variables.

## Hosted proof commands

From `apps/platform`, load the private runtime values from the independently verified project and deploy records. Use the exact GitHub commit served by both candidate builds. The `VISITOR_COOKIE` values contain only the respective Netlify owner visitor session. The `OWNER_TOKEN` values are the separate app-gate credentials.

| Variable | Source |
| --- | --- |
| `BOSS_STAGING_CANDIDATE_SHA` | Full GitHub commit SHA for the approved candidate |
| `BOSS_STAGING_PLATFORM_PROJECT_REF`, `BOSS_STAGING_BOSSPLUS_PROJECT_REF` | The two dedicated Supabase project refs |
| `BOSS_STAGING_PLATFORM_SITE_ID`, `BOSS_STAGING_BOSSPLUS_SITE_ID` | The two site IDs read back from Netlify |
| `BOSS_STAGING_PLATFORM_DEPLOY_ID`, `BOSS_STAGING_BOSSPLUS_DEPLOY_ID` | Matching ready Netlify deploy IDs |
| `BOSS_STAGING_PLATFORM_PUBLISHABLE_KEY`, `BOSS_STAGING_BOSSPLUS_PUBLISHABLE_KEY` | The two project-specific Supabase publishable keys |
| `BOSS_STAGING_PLATFORM_VISITOR_COOKIE`, `BOSS_STAGING_BOSSPLUS_VISITOR_COOKIE` | The independent Netlify visitor sessions |
| `BOSS_STAGING_PLATFORM_OWNER_TOKEN`, `BOSS_STAGING_BOSSPLUS_OWNER_TOKEN` | The two runtime app-gate tokens |
| `BOSS_STAGING_PLATFORM_ORG_A_PASSWORD`, `BOSS_STAGING_PLATFORM_GUARDIAN_PASSWORD`, `BOSS_STAGING_PLATFORM_MERCHANT_PASSWORD` | The three confirmed Platform Synthetic identities |

Both preflights validate their proof inputs without a hosted request.

```sh
npm run preview:staging -- check platform
npm run preview:staging -- check bossplus
```

Use the one-pass proof commands after their owner-approved setup and read-backs. The platform command runs the four perimeter, gate and build checks and six route GETs, then the two signed Supabase checks after the route script succeeds. The bossplus command independently runs its four perimeter, gate and build checks and six route GETs. Both route scripts stop at the perimeter before forwarding credentials, enforce an exact site origin and verify the served deployment before testing routes. The synthetic service signs in only the three fixture accounts for the signed check. Keep the outputs privately with the matching site, deploy and commit records.

```sh
npm run preview:staging -- run platform
npm run preview:staging -- run bossplus
```

The hosted counters remain at Platform 0/4 perimeter and build, 0/6 routes, 0/2 signed access and Bossplus 0/4 perimeter and build, 0/6 routes. The [approved decision record](BOSS_APPROVED_22_FINISH_20261205.md#hosted-preview-checks) and [hosted execution record](CLOSURE_4_HOSTED_EXECUTION.md#hosted-item-record) retain the governing one-pass boundaries.
