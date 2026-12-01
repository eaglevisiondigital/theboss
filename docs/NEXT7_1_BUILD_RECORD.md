# N7-1 round-base build record

BOSS is not live and is not processing funds.

The ordered local build ran once on `build/next7-1` source `03356c614f30167b47ab1ec34ae9068b684edb61`. This source contains the inherited PR #17 candidate and the N7-1 work table. The establishment record and this record add Markdown evidence after that checked source.

Node `v24.22.3` and npm `11.19.1` ran from `apps/platform` in an isolated worktree. The lockfile install ran `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` and reported `added 201 packages in 6s`. The checks used a format-only publishable key, a fabricated separately pinned preview project, the `.invalid` placeholder origin and disabled telemetry. The environment was supplied only for these local commands.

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
✓ Compiled successfully in 5.2s
  Running TypeScript ...
  Finished TypeScript in 7.4s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 176ms
  Finalizing page optimization ...

Route (app)
ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Check scope

The executable-input comparison from the GitHub PR #17 candidate to the checked source exited 0 with empty output:

```text
git diff --exit-code 78fe45f9bdb116a7a736d7e273476d34222e24ab 03356c614f30167b47ab1ec34ae9068b684edb61 -- apps/platform supabase .github netlify.toml netlify
```

This is the ordered round-base build reference. Application, database, preview guard and hosted checks were **NOT RUN** on this branch. The work table and evidence do not change their executable inputs. [N6-5 inherited candidate build and scope](https://github.com/eaglevisiondigital/theboss/blob/e0da8a1a426cf2b38c0701a4e7177db20aa0da91/docs/NEXT6_5_BUILD_RECORD.md)
