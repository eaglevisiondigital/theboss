# N3-5 final candidate build record

BOSS is not live and is not processing funds.

The final candidate's checked source on `build/next3-5` is `fb2eb33ffb3f871c9ed99cd711331c27ec3b8b2c`, the verified `build/next3-2` head. It includes `build/next3-1` at `93902e203e28b1b0c655af6dbf55736f846b643d` and the previous candidate `build/next2-5` at `38983c0897cc81b697bfeec9136f33fd5f91a15c` by ancestry. There was no conflict. The only addition since the round base is `docs/NEXT3_2_CLOSING_RECORD.md`. The full-tree comparison excluding that file exited 0 with empty output. The build below supersedes N3-1's build record for the final candidate. [Round base build record][base-build] · [N3-2 evidence][n3-2]

`npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund` exited 0 with `added 201 packages in 5s`. Node `v24.22.3` and npm `11.19.1` ran the three commands below once, in order, from `apps/platform`. The build used the workflow's format-only synthetic credentials and invalid placeholder origin in an isolated process environment. [Build workflow][workflow]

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

`npm run build` exited 0. The closing build lines and route legend were as follows.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 16ms

  Creating an optimized production build ...
✓ Compiled successfully in 4.9s
  Running TypeScript ...
  Finished TypeScript in 7.5s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
```

```text
✓ Generating static pages using 4 workers (17/17) in 183ms
  Finalizing page optimization ...
```

```text
ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Check inputs and cited runs

The consolidation changed only the N3-2 owner-verification record. Application code and test selections, migration and PostgreSQL inputs, hosted configuration, and workflow inputs are identical to the round base. The application test suite, PostgreSQL checks, database replay and hosted checks were **NOT RUN** in N3-5. Candidate counts and run dispositions carry from the committed N2-5 build record on `build/next2-5` at `38983c0897cc81b697bfeec9136f33fd5f91a15c` and the N3-1 establishment on `build/next3-1` at `93902e203e28b1b0c655af6dbf55736f846b643d`. The separate PR #8 check evidence is on `build/next-3` at `9383efc05f6976334be4e98919cb6341775d0af7`. [N2-5 candidate evidence][prior-build] · [N3-1 inherited run dispositions][establishment] · [N3-3 standalone PR evidence][n3-3]

[base-build]: https://github.com/eaglevisiondigital/theboss/blob/93902e203e28b1b0c655af6dbf55736f846b643d/docs/NEXT3_1_BUILD_RECORD.md
[n3-2]: https://github.com/eaglevisiondigital/theboss/blob/fb2eb33ffb3f871c9ed99cd711331c27ec3b8b2c/docs/NEXT3_2_CLOSING_RECORD.md
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/fb2eb33ffb3f871c9ed99cd711331c27ec3b8b2c/.github/workflows/platform-validation.yml
[prior-build]: https://github.com/eaglevisiondigital/theboss/blob/38983c0897cc81b697bfeec9136f33fd5f91a15c/docs/NEXT2_5_BUILD_RECORD.md
[establishment]: https://github.com/eaglevisiondigital/theboss/blob/93902e203e28b1b0c655af6dbf55736f846b643d/docs/NEXT3_1_ESTABLISHMENT.md#historical-carries-and-prior-run-evidence
[n3-3]: https://github.com/eaglevisiondigital/theboss/blob/9383efc05f6976334be4e98919cb6341775d0af7/docs/NEXT3_3_PR8_RECORD.md
