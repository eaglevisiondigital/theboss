# N5-5 final candidate build record

BOSS is not live and is not processing funds.

The ordered candidate build ran once on `build/next5-5` at `39b50dce484fd4cd417848c12717530a90e9c3a2`, the exact verified `build/next5-2` head and a descendant of the original `build/next5-1` head `1ebd4f1da9c3309b2ac3304479240a92c4e54d77`. This record supersedes the [N5-1 round base build record](NEXT5_1_BUILD_RECORD.md) for the final candidate. The subsequent local integration of the N5-1 owner-approved decision supplement at `4b12eced1e1aa76fde2e7225abd5a89224a1d20d` produced `438ee3d5ea0b783f9608a8f9244fa30230a50595`. That integration retained the exact tested inputs. Its entire path delta was:

```text
M	docs/NEXT5_1_ESTABLISHMENT.md
M	docs/NEXT5_1_WORK_TABLE.md
```

`git diff --exit-code 39b50dce484fd4cd417848c12717530a90e9c3a2 438ee3d5ea0b783f9608a8f9244fa30230a50595 -- .github apps supabase` exited 0 with no output. The branch evidence commits add only this build record and the closing statement. PR #8's separate merge did not change the candidate's source. The application, PostgreSQL, replay, preview-guard and hosted suites had unchanged inputs and were **NOT RUN** in N5-5. The recorded original results remain in the [N5-1 establishment](NEXT5_1_ESTABLISHMENT.md) and the [N5-2 closing record](NEXT5_2_CLOSING_RECORD.md). The [N5-3 record](https://github.com/eaglevisiondigital/theboss/blob/5cf2469011e0d1e2c845f0a9dbf589fb08812ef9/docs/NEXT5_3_PR8_RECORD.md) separately governs the PR #8 source and its applicable by-record checks.

Node `v24.22.3` and npm `11.19.1` ran the three commands in order from `apps/platform`, using the [validation workflow's](../.github/workflows/platform-validation.yml) format-only public fixtures and placeholder origin with telemetry disabled. `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 and printed `added 201 packages in 5s`.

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
✓ Running next.config.ts took 15ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.6s
  Running TypeScript ...
  Finished TypeScript in 7.8s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
✓ Generating static pages using 4 workers (17/17) in 223ms
  Finalizing page optimization ...

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
