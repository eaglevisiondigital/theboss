# Closure round C-6 build record

BOSS is not live and is not processing funds.

This verification supersedes the C-1 build record for the final closure candidate. The three commands ran once on tested consolidation `d408fddcd61c3ffb8b0820cdf5be81d78db39ea6` in the `build/closure-6` worktree. The later evidence commit adds only this record and the final table. [C-1 build record](CLOSURE_1_BUILD_RECORD.md)

Dependency setup used Node v24.22.3 and npm 11.19.1. The checked-in validation workflow supplied its format-only environment with telemetry disabled. Offline `npm ci` used the shared lockfile cache with lifecycle scripts disabled and exited 0.

~~~~text
added 201 packages in 5s
~~~~

The output excerpts omit npm upgrade notices. The build’s route inventory is abbreviated.

## Typecheck

`npm run typecheck` exited 0.

~~~~text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
~~~~

## Lint

`npm run lint` exited 0.

~~~~text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
~~~~

## Build

`npm run build` exited 0.

~~~~text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 19ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.4s
  Running TypeScript ...
  Finished TypeScript in 7.8s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 196ms
  Finalizing page optimization ...

[route inventory omitted]

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
~~~~

## Consolidation input verification

Compared the tested consolidation with C-1 using `git diff --exit-code 7e0dc236041262ccb3efc295efcdd44708b3058a d408fddcd61c3ffb8b0820cdf5be81d78db39ea6 -- . ':(exclude)docs/**'`. It exited 0 without output. The changed-path inventory was exactly:

~~~~text
docs/CLOSURE_4_BOSSPLUS_PREVIEW_DESIGNATION.md
docs/CLOSURE_4_HOSTED_EXECUTION.md
docs/CLOSURE_4_PLATFORM_PREVIEW_DESIGNATION.md
docs/CLOSURE_C2_APP_RECORD.md
docs/CLOSURE_C3_REPLAY.md
docs/CLOSURE_PROJECTOR_DECISION.md
docs/CLOSURE_WIDGET_SIGNATURES_DECISION.md
~~~~

Compared `apps/platform`, `supabase` and `.github/workflows` with tested Round 13 source `f7ac9b57ee79605d82f9a8de711681776680399c` using `git diff --exit-code`. It exited 0 without output. The merge changed no test, runtime, migration, fixture or validation-workflow input. Thus consolidation required zero additional test measurements. C-2’s fresh scope results, C-3’s replay dispositions and C-4’s host and preview records carry at their original verification scope. In particular, the older exact-SHA preview evidence applies to the previously served test SHA as recorded. C-4 found the designated hosted targets unavailable for a closure-candidate read-back. [C-2 app record on `build/closure-2` at `5dc1ad9e68b024e9eba6d022587351b57bf34ea5`](https://github.com/eaglevisiondigital/theboss/blob/5dc1ad9e68b024e9eba6d022587351b57bf34ea5/docs/CLOSURE_C2_APP_RECORD.md) · [C-3 replay record on `build/closure-3` at `60994c11041af29b211d85aa52e402ebe41a1bb5`](https://github.com/eaglevisiondigital/theboss/blob/60994c11041af29b211d85aa52e402ebe41a1bb5/docs/CLOSURE_C3_REPLAY.md) · [C-4 hosted execution on `build/closure-4` at `23104418773d62b2cfab0b88c2ecf6bc576a56c5`](https://github.com/eaglevisiondigital/theboss/blob/23104418773d62b2cfab0b88c2ecf6bc576a56c5/docs/CLOSURE_4_HOSTED_EXECUTION.md)
