# N6-1 round base build record

BOSS is not live and is not processing funds.

The ordered local build ran once on the `build/next6-1` base source `2ec23c7906f998dfaf59fca873b368f349f2e25f` before adding this round's Markdown evidence. This source is the GitHub-verified boss-next5 candidate. The branch's documentation additions leave executable inputs identical to the tested source. [Lineage](NEXT6_1_ESTABLISHMENT.md#round-base-assembly)

From `apps/platform`, Node `v24.22.3` and npm `11.19.1` used the configured lockfile. `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 and reported `added 201 packages in 5s`. The local run used the checked-in validation workflow's format-only fixture and placeholder origin with telemetry disabled. [Validation workflow](../.github/workflows/platform-validation.yml)

## Typecheck

`npm run typecheck` exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

## Lint

`npm run lint` exited 0.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

## Build

`npm run build` exited 0.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 20ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.0s
  Running TypeScript ...
  Finished TypeScript in 7.5s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 195ms
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /api/engage-push
├ ƒ /api/payments/webhooks/[accountId]
├ ƒ /app
├ ƒ /app/access
├ ƒ /app/account
├ ƒ /app/achievements
├ ƒ /app/achievements/mutate
├ ƒ /app/admin/mutate
├ ƒ /app/announcements
├ ƒ /app/athletes
├ ƒ /app/athletes/mutate
├ ƒ /app/attendance
├ ƒ /app/attendance/mutate
├ ƒ /app/audit
├ ƒ /app/boss-bucks
├ ƒ /app/boss-bucks/deals
├ ƒ /app/boss-bucks/discounts
├ ƒ /app/boss-bucks/discounts/delivery
├ ƒ /app/boss-bucks/discounts/mutate
├ ƒ /app/boss-bucks/discounts/near-me
├ ƒ /app/boss-bucks/mutate
├ ƒ /app/calendar
├ ƒ /app/calendar/mutate
├ ƒ /app/calendar/preview
├ ƒ /app/communications/download
├ ƒ /app/communications/mutate
├ ƒ /app/communications/upload
├ ƒ /app/competitions
├ ƒ /app/competitions/mutate
├ ƒ /app/families
├ ƒ /app/fundraising
├ ƒ /app/fundraising/allocation
├ ƒ /app/fundraising/allocation/mutate
├ ƒ /app/fundraising/mutate
├ ƒ /app/games
├ ƒ /app/games/mutate
├ ƒ /app/merchant-sales
├ ƒ /app/merchants
├ ƒ /app/merchants/mutate
├ ƒ /app/messages
├ ƒ /app/notifications
├ ƒ /app/notifications/mutate
├ ƒ /app/organizations
├ ƒ /app/partners
├ ƒ /app/partners/discovery
├ ƒ /app/partners/mutate
├ ƒ /app/payments
├ ƒ /app/payments/mutate
├ ƒ /app/people
├ ƒ /app/registrations
├ ƒ /app/registrations/download
├ ƒ /app/registrations/mutate
├ ƒ /app/registrations/sensitive
├ ƒ /app/registrations/upload
├ ƒ /app/statistics
├ ƒ /app/statistics/mutate
├ ƒ /app/teams
├ ƒ /app/teams/[teamId]/engage
├ ƒ /app/teams/[teamId]/engage/files
├ ƒ /app/teams/[teamId]/engage/mutate
├ ƒ /app/teams/[teamId]/watch
├ ƒ /app/teams/[teamId]/watch/source
├ ƒ /app/tournaments
├ ƒ /app/tournaments/mutate
├ ƒ /app/volunteers
├ ƒ /app/volunteers/background-checks
├ ƒ /app/volunteers/mutate
├ ƒ /app/website-widgets
├ ƒ /auth/login
├ ƒ /auth/logout
├ ○ /boss-bucks-account
├ ƒ /fundraise/[path]
├ ƒ /fundraise/[path]/board
├ ƒ /fundraise/[path]/candidate
├ ƒ /fundraise/[path]/cart
├ ƒ /fundraise/[path]/discounts
├ ƒ /fundraise/[path]/qr
├ ƒ /fundraise/[path]/support
├ ƒ /health
├ ƒ /login
├ ƒ /merchant-directory
├ ƒ /preview-build
├ ƒ /recruiting/[token]
├ ○ /shop
├ ƒ /shop/cart
├ ○ /shop/checkout
├ ƒ /shop/products/[slug]
├ ƒ /team-calendar/[token]
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

Application, PostgreSQL, replay, preview-guard and hosted suites were **NOT RUN** in this handoff. The assembly retained the verified candidate and added documentation only. The prior check figures are cited on their actual scopes and sources in the [establishment record](NEXT6_1_ESTABLISHMENT.md).
