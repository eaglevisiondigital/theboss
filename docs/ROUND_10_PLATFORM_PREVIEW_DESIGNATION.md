# Round 10 platform preview designation

BOSS is not live and is not processing funds.

Proposed host `boss-round10-platform-preview.netlify.app`. This is a proposed
name. David must confirm availability and control in Netlify at designation.
Use a dedicated private Netlify project with owner-only visitor access across
all deploys. In the Netlify dashboard, set Project configuration → General →
Visitor access → Project visibility → Private. On plans using Password
Protection, use Team login protection across all deploys in a project accessible
only to David. Keep the hosting perimeter in place for generated functions,
assets, deploy aliases and adapter responses. The application applies a second
HTTP Basic gate across Next routes at the exact proposed host and binds the owner
credential to the selected preview. Generate a separate 32-byte token for this
project and supply its base64url encoding in the server-only
`BOSS_PREVIEW_OWNER_TOKEN` runtime secret. Keep Netlify visitor credentials,
the owner token and synthetic app credentials separate.

Select base and package directory `apps/platform`. In the designated project
only, bind `NEXT_PUBLIC_BOSS_PREVIEW_SURFACE=platform`,
`BOSS_PLATFORM_ORIGIN=https://boss-round10-platform-preview.netlify.app`,
`NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF`,
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the
dedicated **Round 10 Platform Synthetic** Supabase project. The exact project
reference must be provided at designation. It must be allocated independently
from any existing BOSS service, with its own Auth users and signing keys,
empty data stores initialized only from candidate migrations and fixture files,
no copied customer or operational data and no payment, email or push provider
credentials. Keep public signup disabled and create the confirmed synthetic
`.invalid` Auth subjects listed in
[`round10_access_fixtures.sql`](../supabase/tests/preview/round10_access_fixtures.sql).
The application requires the scoped URL to match the independently supplied
preview project ref and rejects the canonical project in either preview mode.
Each app session uses that Supabase Auth service's `<project URL>/auth/v1`
issuer. The app still requires a cryptographically verified, nonanonymous,
unexpired `authenticated` identity. The archived issuer `8bb1ec9` and
configuration record `07705e5` remain supply gaps per the owning
[Round 9 record](ROUND_9_PREVIEW_HOSTED_RECORD.md). The isolated project Auth
service is a proposed issuer for the fresh checks and its deployed compatibility
remains unverified. Round 5's test-only SQL issuer cannot issue browser sessions.

The scoped Netlify build command invokes
[`build-protected-preview.sh`](../apps/platform/scripts/build-protected-preview.sh).
The script resolves the clean checkout SHA and matches it to Netlify's
`COMMIT_REF` and valid `DEPLOY_ID`. The build embeds both through
`next.config.ts` and the owner-only `GET /preview-build` returns
`{ surface, commit, deploy }` with no-store. Record the candidate GitHub head,
Netlify metadata and HTTP read-back together. Run
[`verify-preview-routes.ts`](../apps/platform/scripts/verify-preview-routes.ts)
first with the exact platform host, visitor session, distinct owner token,
candidate SHA and deploy ID. It checks denied anonymous hosting access, missing
and invalid application owner credentials, the authorized build record and the
six current app routes without app session cookies.

The two prepared signed checks use synthetic Org A, guardian and merchant
sessions against the designated project's Data API. They cover Org A's own row
and denial of Org B, and denial of protected family and youth records to the
merchant with guardian controls. The known hosted economics separation case
also needs approved synthetic campaign and Wallet fixture provisioning and a
hosted workflow. Recovering the historical guard cases, six remaining signed
assertions and original runner is a separate prerequisite. See
[the preparation and execution record](ROUND_10_PREVIEW_EXECUTION.md).

**David ask:** Designate boss-round10-platform-preview.netlify.app as the owner-only platform preview, bind the dedicated Round 10 Platform Synthetic Supabase project and its Auth issuer, and require the candidate SHA and Netlify deploy ID to be recorded and read back.
