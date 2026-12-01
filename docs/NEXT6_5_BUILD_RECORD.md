# N6-5 final candidate build record

BOSS is not live and is not processing funds.

The ordered local build ran once on candidate source `1cba040bb526b93c5e44956cd4a753238e6289c8`. This record supersedes [N6-1's base build record](https://github.com/eaglevisiondigital/theboss/blob/1a26057e0708d6cbf2359ce0c966a105d6fa81a5/docs/NEXT6_1_BUILD_RECORD.md) for the final candidate. The candidate contains the N6-1 base and N6-2 ownership record by ancestry.

Node `v24.22.3` and npm `11.19.1` ran from `apps/platform` with the checked-in [validation workflow](../.github/workflows/platform-validation.yml)'s format-only fixture, placeholder origin and disabled telemetry. The lockfile install `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 and reported `added 201 packages in 5s`.

## Typecheck

`npm run typecheck` exited 0.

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

## Lint

`npm run lint` exited 0.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0

npm notice
npm notice New major version of npm available! 11.19.1 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

## Build

`npm run build` exited 0.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 20ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.1s
  Running TypeScript ...
  Finished TypeScript in 7.8s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 215ms
  Finalizing page optimization ...
```

## Check scope

The consolidation changed Markdown evidence. This comparison exited 0 with empty output:

```text
git diff --exit-code 1a26057e0708d6cbf2359ce0c966a105d6fa81a5 1cba040bb526b93c5e44956cd4a753238e6289c8 -- apps/platform supabase .github netlify.toml netlify
```

The application, PostgreSQL, replay, preview guard and hosted checks had the same consolidation inputs. They were **NOT RUN** here. The landed Money Board build and its app and SQL run attribution are in [N6-3's verification](https://github.com/eaglevisiondigital/theboss/blob/7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0/docs/NEXT6_3_LANDED_VERIFICATION.md#ordered-build-and-test-attribution). The owner-only preview execution record remains in [N6-2](https://github.com/eaglevisiondigital/theboss/blob/1cba040bb526b93c5e44956cd4a753238e6289c8/docs/NEXT6_2_CLOSING_RECORD.md#approval-and-designation-execution-record).
