# N3-1 round base build record

BOSS is not live and is not processing funds.

Typecheck, lint and build ran once in that order from `apps/platform` on the round base source `38983c0897cc81b697bfeec9136f33fd5f91a15c` on `build/next3-1`. The [establishment](NEXT3_1_ESTABLISHMENT.md#round-base) identifies the inherited sources and exclusions. The N3-1 evidence commit adds only these three documentation records. The app, SQL and workflow trees are identical to the tested source.

Runtime was Node `v24.22.3` and npm `11.19.1`. The lockfile install used `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` and exited 0 with `added 201 packages in 6s`. Compilation used the repository workflow's format-only synthetic values and local build origin with telemetry disabled. No hosted or funds-processing check ran.

## Typecheck

`npm run typecheck` exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

## Lint

`npm run lint` exited 0, with no warnings or errors printed.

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
✓ Running next.config.ts took 17ms
✓ Compiled successfully in 4.9s
  Finished TypeScript in 7.7s ...
  Collecting page data using 4 workers ...
✓ Generating static pages using 4 workers (17/17) in 182ms
  Finalizing page optimization ...
```

The output ends with the route legend.

```text
ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

The record serves as the reference for the round base. Application test suites, PostgreSQL and database replay, and hosted checks were not rerun in this handoff. Their inherited dispositions are cited in the establishment.
