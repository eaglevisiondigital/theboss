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
| platform-admin | Eagle Vision catalog and vendor shells. |
| supporter | No Discounts tag. |
| supporter-bucks | Discounts from a qualifying sample gift. |
| kid | Mia’s two teams, schedules and Engage. |

The server derives all permissions on every request. Browser forms never supply a role, a balance or a price for an existing fee. Role sets, event ordering and access grants are evaluated against the fixture clock on December 22, 2026. Uploaded bytes, signoffs, replies, favorite deals and fund entries live only in memory. This development file store checks size and file signatures. It is unsuitable for real documents and does not provide malware scanning.

## Test

```sh
node --import tsx --test tests/portal-*.test.ts
node scripts/portal/walkthrough.mjs
```

For the walkthrough, start a fresh preview and set `BOSS_TEST_PLAYWRIGHT_MODULE` to the installed Playwright Core module directory and `BOSS_TEST_BROWSER_EXECUTABLE` to a Chromium executable. Use the same port, key directory and configured preview host as the server. Set `BOSS_TEST_OUTPUT` to a fresh private output directory. The walk uses separate browser contexts, makes synthetic changes, checks access on direct requests and captures the served pages. It records the actual origin. A loopback result cannot establish hosted acceptance. The walkthrough cannot cross an owner login screen without an authenticated hosting session.

The image sources are the published website revision `2956a394c6025009560ce969d75fea8e5d5f4f03`. The original brand PNG and four Inter files already in the platform are reused without conversion. The illustration and offer views use the existing website artwork by reference within the original proportions.
