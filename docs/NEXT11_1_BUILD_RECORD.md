# N11-1 round base build record

BOSS is not live and is not processing funds.

The ordered checks ran once at exact assembled source `build/next11-1` @ `01b466b415362dc2ec8b1b2e4b550b40be51f744`, from `apps/platform` on Node v24.22.3 and npm 11.19.1. The checked-in compilation-only configuration and reserved `.invalid` origin supplied format validation, with telemetry disabled. The checked-in workflow specifies nonworking API fixtures. The N10-3 cherry-pick added its single documentation path and left the runnable tree equal to N10-5. This is the round's base build record.

## `npm ci --ignore-scripts --no-audit --no-fund`

Exit 0.

```text
added 201 packages in 4s
npm notice
npm notice New major version of npm available! 11.19.1 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## `npm run typecheck`

Exit 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
npm notice
npm notice New major version of npm available! 11.19.1 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## `npm run lint`

Exit 0.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0

npm notice
npm notice New major version of npm available! 11.19.1 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## `npm run build`

Exit 0.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 18ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.5s
  Running TypeScript ...
  Finished TypeScript in 7.4s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 170ms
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

npm notice
npm notice New major version of npm available! 11.19.1 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```
