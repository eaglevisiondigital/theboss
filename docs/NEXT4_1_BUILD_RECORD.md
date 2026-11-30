# N4-1 round base build record

BOSS is not live and is not processing funds.

The round base check ran on the content of the verified `build/next3-5` candidate commit `905e5884eeb8eff5d55c845c817c10230929da13`, checked out on `build/next4-1` before this round's three evidence documents were added. The [establishment](NEXT4_1_ESTABLISHMENT.md#round-base) identifies each ancestor and exclusion. The checked project files were unchanged when the evidence was staged.

Node `v24.22.3` and npm `11.19.1` ran the three commands once in order from `apps/platform`. The pinned dependency installation `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 and reported `added 201 packages in 5s`. Each check ran in an isolated environment using the workflow's format-only synthetic credentials and placeholder origin. [Platform validation fixtures](../.github/workflows/platform-validation.yml)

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
✓ Running next.config.ts took 19ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.7s
  Running TypeScript ...
  Finished TypeScript in 7.8s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
✓ Generating static pages using 4 workers (17/17) in 214ms
  Finalizing page optimization ...

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

This is the round base evidence. Application tests, PostgreSQL, historical replay and hosted checks were **NOT RUN**. The base assembly did not change their inputs, and the bundle limits the fresh base run to the three commands above. [Established prior executions](NEXT4_1_ESTABLISHMENT.md#remainders-prior-execution-and-hosted-state)
