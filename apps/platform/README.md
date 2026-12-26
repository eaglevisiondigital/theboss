# Boss platform foundation

Independent Next.js App Router shell. Phase 1A adds authentication plumbing only;
no business schema or product module exists. Root website files and feature
branches are not moved or modified.

## Local setup

Use Node `24.20.0` and npm 11 from this package directory:

```sh
npm ci --ignore-scripts
cp .env.example .env.local
# Supply the canonical project's authorized publishable key in .env.local.
npm run check:env
npm run dev
```

The example key is a placeholder and intentionally fails validation. Do not
commit `.env.local`. Required configuration is
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; no server
secret is required. Server-only `BOSS_PLATFORM_ORIGIN` is a non-secret, approved
application origin required in production. Use the actual HTTPS platform origin
on Netlify or the example loopback origin locally; do not derive it from forwarded
headers. The URL must identify the dedicated Boss project. Both public
variables must be available for the build and server runtime, and changing
public values requires a rebuild. Never introduce privileged browser variables.

`dev` validates development configuration. `build`, `start` and `check:env`
validate production configuration; explicit test mode uses `.env.test`. A
working development file must not mask missing production configuration. The
validator loads Next.js environment files and prints safe configuration errors.

## Routes and behavior

| Route | Behavior |
| --- | --- |
| `/` | Public text-branded foundation landing. |
| `/login` | Password login entry; no signup/OAuth or provider setup. |
| `/app` | Authenticated Home shell. |
| `/app/account` | Signed-in account and current platform role. |
| `/app/ledger?org=<uuid>` | Read-only organization ledger for an authorized account. |
| `/app/finance?org=<uuid>` | Read-only finance report for an authorized account. |
| `/api/finance?org=<uuid>` | Authenticated GET for one organization, subject to payment read permissions. |
| `/auth/login` | Same-origin POST password sign-in; safe local redirect. |
| `/auth/logout` | Same-origin POST local-browser sign-out. |
| `/health` | Local configuration readiness: 200 or 503, without upstream calls. |

Session refresh runs in `src/proxy.ts`. Protected layouts and pages independently
verify identity. The account page checks the active platform role. Each report
checks permissions for the selected organization. Supabase clients use
publishable configuration.

## Protected portal review

On the `thebossplatform` deploy preview, compare the protected `/preview-build`
response with the pull request head and Netlify deploy ID. The surface must
be `platform` and the origin must match the review URL. Verify the staging
destination separately from an observed Supabase request. A build label or
signed-out redirect alone cannot establish the connection.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
# Or npm run validate with authorized configuration available.
```

ESLint 10 uses explicit supported TypeScript and Next.js plugins rather than
the current `eslint-config-next` dependency bundle, whose React/import plugins
are incompatible with ESLint 10. Tests use Node's built-in runner and tsx import
support; no test framework or fake product behavior is added. Exact packages and
transitive dependencies are recorded in `package-lock.json`.

Offline validation may use synthetic publishable-key fixtures; those establish
compilation/guard behavior only and must not be deployed as real configuration.
No test should submit real credentials, create users or mutate the backend.

### Local Merchant and Sales accessibility

With Playwright and Chromium installed, run the harness from `apps/platform`.

```sh
node --import tsx scripts/phase8a-merchant-accessibility.mjs
```

Set `BOSS_TEST_PLAYWRIGHT_MODULE` and `BOSS_TEST_BROWSER_EXECUTABLE` for an
external Playwright installation or system Chromium. The harness serves the
Merchant and Sales components with synthetic data and simulated receipts on
loopback. For actual screen-reader scenarios, use an isolated X11 display with
`xdotool` and working speech output. In Orca, disable automatic Say All on web
page load so speech follows the test interactions. Capture speech as it occurs with
`script -qefc 'orca --debug-file /dev/tty' /tmp/boss-orca.log` and rerun the
harness in the same session with `BOSS_TEST_ORCA_LOG=/tmp/boss-orca.log`.

## Deployment and assets

The `thebossplatform` site's base is `apps/platform`; its nested config builds
this package and publishes `.next`. Phase 1B supplied the approved public
configuration, activated builds and published the shell at its existing Netlify
URL. Previews remain disabled. Hosted defects and test limits are tracked in
`../../docs/PHASE_1B_HOSTED_VALIDATION.md`; the Phase 1A deployment hold is historical.

Branding is plain text and fonts are system fonts because approved artwork/font
assets are absent from the selected main baseline. No logo or draft website
asset was copied. Security coverage and remaining requirements are documented
in `../../docs/SECURITY_MODEL.md`; current evidence is in
`../../docs/CURRENT_BUILD_STATE.md`. Private source handoffs remain outside this
public repository as described in `../../docs/SOURCE_PROVENANCE.md`.

### Discounts expiry push configuration

On a delivery deployment with the Discounts expiry migration applied, set the
server-only variables in `.env.example` in the Netlify Functions scope. Use a
Discounts VAPID key pair and an unexpired JWT issued for the exact configured
Supabase project with role `boss_discounts_push_worker`. The worker role can
claim, authorize and finish expiry push deliveries. The working app does not require a
service-role credential for this feature.

Netlify schedules `discount-expiry-push` every five minutes UTC on published
deploys. Delivery requires the account preference and an enrolled browser. It
uses the existing 30-day and final-week reminder cadence, and the worker exits
before contacting Supabase or a push provider when configuration is absent.
Expiry messages link to membership information in the signed Discounts account.
Removing a device or turning the preference off clears its delivery credentials.
The worker rechecks authorization before each push. A provider request that has
already started can still finish. Delivery receipts prevent the same endpoint
from receiving the same reminder slot again after re-enrollment.
