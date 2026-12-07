# Round 13 consolidation build record

BOSS is not live and is not processing funds.

This single build record covers source `c4dabf65a2d00c369108c2d422bce9c85c655153`, verified on GitHub as
the `build/r12-6` tip before branching. The new `build/r13-1` branch took all
five Round 12 scope heads through existing ancestry. This record and its
[companion source establishment](ROUND_13_R12_ESTABLISHMENT.md) add only
documentation above the tested source.
[GitHub tested source](https://github.com/eaglevisiondigital/theboss/commit/c4dabf65a2d00c369108c2d422bce9c85c655153)

Commands ran in `apps/platform` with Node `v24.22.3`, npm `11.19.1`, umask 022,
disabled Next.js telemetry and the validation workflow's format-only settings.
`npm ci --ignore-scripts --no-audit --no-fund` exited 0 and reported
`added 201 packages in 8s`. Each check ran once in the order below.
[Validation workflow](https://github.com/eaglevisiondigital/theboss/blob/c4dabf65a2d00c369108c2d422bce9c85c655153/.github/workflows/platform-validation.yml#L85-L105)

## Typecheck

`npm run typecheck` exited 0.

~~~~~~~~text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
~~~~~~~~

## Lint

`npm run lint` exited 0 with a zero-warning allowance.

~~~~~~~~text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
~~~~~~~~

## Build

`npm run build` exited 0 and generated 17/17 static pages. The intervening
route inventory is omitted from the output excerpt.

~~~~~~~~text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 36ms

  Creating an optimized production build ...
✓ Compiled successfully in 7.7s
  Running TypeScript ...
  Finished TypeScript in 12.1s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
✓ Generating static pages using 4 workers (17/17) in 386ms
  Finalizing page optimization ...

…
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
~~~~~~~~
