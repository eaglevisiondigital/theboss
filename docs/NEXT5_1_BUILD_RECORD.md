# N5-1 round base build record

BOSS is not live and is not processing funds.

The source checked on `build/next5-1` was the GitHub-verified `build/next4-5` candidate `b33e074453f0a3dacba40e6715c6b71d8193e0f1`. The three added round records are documentation only. The [establishment](NEXT5_1_ESTABLISHMENT.md#round-base-and-source-limitations) records the included lineage and separately scoped branches.

Node `v24.22.3` and npm `11.19.1` ran the commands once in order from `apps/platform`. `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 with `added 201 packages in 5s`. Each check used the platform workflow's format-only synthetic public settings and placeholder origin, with telemetry disabled. [Platform validation workflow](../.github/workflows/platform-validation.yml)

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
✓ Running next.config.ts took 21ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.9s
  Running TypeScript ...
  Finished TypeScript in 7.8s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
✓ Generating static pages using 4 workers (17/17) in 185ms
  Finalizing page optimization ...

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

Application, PostgreSQL, replay, preview-guard and hosted suites were **NOT RUN**. Their inputs were unchanged. The scope here is the ordered round base build. [Earlier item-level execution evidence](NEXT5_1_ESTABLISHMENT.md#approval-states-and-replay-remainders)
