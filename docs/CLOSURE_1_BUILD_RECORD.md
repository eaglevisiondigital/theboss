# Closure round C-1 build record

BOSS is not live and is not processing funds.

The local build ran once in the `build/closure-1` worktree at exact source
`6e09bfb3008842bf02218b1f27eab73c19b868b4`, independently verified as the
GitHub `build/r13-6` tip. The companion evidence commit changes only this
record and the comparison. [Closure establishment](CLOSURE_1_ESTABLISHMENT.md)

Runs used Node v24.22.3, npm 11.19.1, and the checked-in validation workflow's
format-only settings with telemetry disabled. Offline dependency setup found
an uncached `yocto-queue` tarball. The lockfile-based registry setup then
exited 0 with `added 201 packages in 5s`; lifecycle scripts were disabled
for both dependency attempts. No verification command had run before
dependency setup succeeded. [Validation workflow](https://github.com/eaglevisiondigital/theboss/blob/6e09bfb3008842bf02218b1f27eab73c19b868b4/.github/workflows/platform-validation.yml)

The three commands ran once each in the order below. The output excerpts
omit npm upgrade notices and the build's route inventory.

## Typecheck

`npm run typecheck` exited 0.

~~~~text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
~~~~

## Lint

`npm run lint` exited 0. ESLint allowed zero warnings.

~~~~text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
~~~~

## Build

`npm run build` exited 0. Next.js generated 17/17 static pages.

~~~~text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 18ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.1s
  Running TypeScript ...
  Finished TypeScript in 8.1s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 195ms
  Finalizing page optimization ...

[route inventory omitted]

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
~~~~
