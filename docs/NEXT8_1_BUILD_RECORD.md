# N8-1 round base build record

BOSS is not live and is not processing funds.

Ordered typecheck, lint and build ran on exact assembly source `8f129f7591ff8d076a5130c767315350af4922f2`, then the local working tip of `build/next8-1`, before recording the evidence. Node `v24.22.3` and npm `11.19.1`. From `apps/platform`, a lockfile install with `npm ci --ignore-scripts --no-audit --no-fund` and a writable workspace cache exited 0 and printed `added 201 packages in 5s`. The initial dependency setup attempted the unwritable default cache, failed before any check, and was recovered by selecting the workspace cache. The checks used the checked-in workflow's format-only configuration, reserved `.invalid` origin and telemetry disabled. The application and SQL suites, hosted previews and production surfaces were not run or used for this record.

## npm run typecheck

Exit 0.

~~~text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
~~~

## npm run lint

Exit 0.

~~~text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
~~~

## npm run build

Exit 0.

~~~text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 20ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.9s
  Running TypeScript ...
  Finished TypeScript in 7.4s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 175ms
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
~~~
