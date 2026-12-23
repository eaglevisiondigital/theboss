# BOSS portal development preview

This is a standalone development entry point in the platform project. It never mounts a route in the Next application. There is no Netlify production target, Supabase connection, external merchant, processor, redemption, notification or live payment adapter. Use fictional test files only.

## Start

From `apps/platform`, use the pinned project dependencies with Node 24 and npm 11.

```sh
npm ci --ignore-scripts
npm run preview:portal
```

The default origin is `http://127.0.0.1:3000` on the machine running the process. An owner-only Cloud HTTP preview can supply its exact hostname in `CODEX_PREVIEW_HOST`. The server then also listens for the configured HTTPS origin. No wildcards are accepted. Never expose this development process publicly. It refuses production mode, Netlify and Vercel.

Use a test account ID and its one-time-generated code from `.next/portal-preview/accounts.json` in the working directory. Set `PORTAL_KEYS_DIR` to a private directory outside source control to keep the file separate from Next build output. Do not commit that file or include it in evidence. A session lasts one hour. Signing out removes it. Restart for fresh credentials and a clean fixture set.

| Account ID | What to check |
| --- | --- |
| parent | Mia on two teams and Leo on a third. Open Kids for registration and documents. |
| parent-empty | No child or spouse on file. Family Hub is absent. |
| spouse | Linked serving spouse, no child management rights. |
| coach | Owls and Hawks. Try both rosters, Stats, team funds and a release form. |
| team-admin | Owls only. Record an offline method and note after the parent signs. |
| school-admin | North High and its teams. |
| org-admin | Lake District, its teams and the disconnected merchant design. |
| platform-admin | Eagle Vision merchant deals and separate vendor samples. |
| supporter | No Discounts tag. |
| supporter-bucks | Discounts from a qualifying sample gift. |
| kid | Mia’s two teams, schedules and Engage. |

The server derives all permissions on every request. Browser forms never supply a role, a balance or a price for an existing fee. Role sets, event ordering and access grants are evaluated against the fixture clock on December 22, 2026. In the local adapter, uploaded bytes, signoffs, replies, favorite deals and fund entries live only in memory. This development file store checks size and file signatures. It is unsuitable for real documents and does not provide malware scanning.

## Draft PR preview

Only the designated platform project's deploy-preview context can build this branch’s review function. The build checks the PR head, deployment ID, Git revision and HTTPS preview origin. This draft has a dedicated preview-context override in netlify.toml. Keep it out of integration and production branches. No Next app route, production setting or account migration is required. The local HTTP server still refuses production and Netlify.

The function serves the same role checks, forms, original art and HTML as the local adapter. Preview codes are independently generated random values. Only one-way verifiers are in source control. Keep the corresponding code file private. A deploy-specific store holds the disposable sample state and attachments. Concurrent edits against a stale snapshot fail with a conflict. A new deployment starts clean. This is a demonstration with simulated fees. It does not provide financial storage or processing.

Open Fundraising as a parent and select the Owls Fall drive to see the Money Board. The board is separate from the discount wallet. It displays the unchanged website artwork with accessible links for the amount grid and menus. Donate and Spin show a selection only. No one can claim a tile, pay a fee by card, start a payout or redeem an offer.

## Boss Bucks Discounts

Open the platform admin dashboard and choose **Discount catalog**. Create a sample merchant deal, edit its savings, then pause and resume it. Each update checks the deal version. If a previous form is refused, reload to see the current record. The four sample merchants from the wallet artwork start in the editable BOSS list. When those offers change, Home uses current listings to avoid showing obsolete artwork.

The vendor catalog contains separate read-only samples. Changing vendor visibility only affects those samples. For example, a BOSS lodging discount stays available when Travel is hidden in vendor settings. No merchant data is sent to a vendor. In Deals and Favorites the two sources appear side by side on desktop and stack on narrow screens. Both use the existing one-year access grant from a Discounts purchase or at least $25 in support.

Run `node scripts/portal/discounts-walkthrough.mjs` against a fresh portal with the browser settings below. Use its own empty output directory. The walk requires platform-admin, supporter-bucks, parent and supporter test codes. It checks desktop and mobile layout, creates and updates a sample, exercises status and visibility independently, and saves screenshots and a revision report. The script accepts loopback or the exact PR #66 preview host. For a hosted walk supply the full expected head SHA and the private codes for that preview. Never publish the code file.

## Test

```sh
node --import tsx --test tests/portal-*.test.ts
node scripts/portal/walkthrough.mjs
```

For the walkthrough, start a fresh preview and set `BOSS_TEST_PLAYWRIGHT_MODULE` to the installed Playwright Core module directory and `BOSS_TEST_BROWSER_EXECUTABLE` to a Chromium executable. Use the same port, key directory and configured preview host as the server. Set `BOSS_TEST_OUTPUT` to a fresh private output directory. The walk uses separate browser contexts, makes synthetic changes, checks access on direct requests and captures the served pages. It records the actual origin. A loopback result cannot establish hosted acceptance. The walkthrough cannot cross an owner login screen without an authenticated hosting session.

Run the staff checks after the main walkthrough, using a separate output directory and the same running instance. The command is `node scripts/portal/staff-walkthrough.mjs`. For a PR preview set `CODEX_PREVIEW_HOST` to the official deploy preview host, `EXPECTED_PORTAL_REVISION` to the full head SHA, and `PORTAL_KEYS_DIR` to the private folder for the PR accounts. Each check verifies the revision header before credentials are submitted.

The image sources are the published website revision `2956a394c6025009560ce969d75fea8e5d5f4f03`. The original brand PNG and four Inter files already in the platform are reused without conversion. The illustration and offer views use the existing website artwork by reference within the original proportions.
