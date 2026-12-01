# N4-5 final candidate build record

BOSS is not live and is not processing funds.

The final candidate checks ran once on `build/next4-5` at source `78f2189ef5495255606aab329d0aad9069fcc5d1`, the GitHub-verified N4-2 head. The [N4-1 round base build record][n4-1-build] is superseded by this record for the final candidate. The closing statement and this build record are the only files added to the checked source.

Node `v24.22.3` and npm `11.19.1` ran the commands in order from `apps/platform` with the validation workflow's format-only synthetic settings. The dependency install ran as `npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund`, exited 0, and reported `added 201 packages in 5s`. [Validation workflow](../.github/workflows/platform-validation.yml)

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
✓ Running next.config.ts took 19ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.0s
  Running TypeScript ...
  Finished TypeScript in 8.0s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 207ms
  Finalizing page optimization ...

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Consolidation input check

The N4-2 owner record is the only change between the N4-1 base and the checked candidate. The complete tree comparison excluding the record returned exit 0 with empty output. The explicit verification follows.

```text
git rev-parse HEAD
exit 0
78f2189ef5495255606aab329d0aad9069fcc5d1

git diff --name-only origin/build/next4-1 HEAD
exit 0
docs/NEXT4_2_CLOSING_RECORD.md

git diff --exit-code origin/build/next4-1 HEAD -- . :(exclude)docs/NEXT4_2_CLOSING_RECORD.md
exit 0
(empty)

git diff --name-only origin/build/next3-5 HEAD
exit 0
docs/NEXT4_1_BUILD_RECORD.md
docs/NEXT4_1_ESTABLISHMENT.md
docs/NEXT4_1_WORK_TABLE.md
docs/NEXT4_2_CLOSING_RECORD.md

git diff --name-only origin/build/next4-1 origin/build/next4-4
exit 0
docs/NEXT4_4_DAVID_PACKAGE.md

git merge-base --is-ancestor origin/build/next-5 HEAD
exit 0
(empty)

git merge-base --is-ancestor origin/build/next3-5 HEAD
exit 0
(empty)

git merge-base --is-ancestor origin/build/next4-1 HEAD
exit 0
(empty)

git merge-base --is-ancestor origin/build/next4-2 HEAD
exit 0
(empty)

git merge-base --is-ancestor origin/build/r13-4 HEAD
exit 0
(empty)

git merge-base --is-ancestor origin/build/next-3 HEAD
exit 1
(empty)

git merge-base --is-ancestor origin/build/next3-4 HEAD
exit 1
(empty)

git merge-base --is-ancestor origin/build/next4-4 HEAD
exit 1
(empty)

git merge-base --is-ancestor origin/build/r11-3-approval-denied-or-absent HEAD
exit 1
(empty)
```

No supplementary application, SQL, database replay, preview guard, or hosted check had a changed input. Those suites were **NOT RUN** for the final candidate. Their prior execution and current scope facts are incorporated by reference from N4-1's establishment and N4-2's owner record. The independent PR #8 scoped build belongs to the separately cited N4-3 head. [Prior run and hosted evidence][n4-1-runs] · [N4-2 verification][n4-2] · [N4-3 Money Board record][n4-3]

[n4-1-build]: https://github.com/eaglevisiondigital/theboss/blob/3b37424d3037273f70cc1edd3d339f8d3691e358/docs/NEXT4_1_BUILD_RECORD.md
[n4-1-runs]: https://github.com/eaglevisiondigital/theboss/blob/3b37424d3037273f70cc1edd3d339f8d3691e358/docs/NEXT4_1_ESTABLISHMENT.md#remainders-prior-execution-and-hosted-state
[n4-2]: https://github.com/eaglevisiondigital/theboss/blob/78f2189ef5495255606aab329d0aad9069fcc5d1/docs/NEXT4_2_CLOSING_RECORD.md
[n4-3]: https://github.com/eaglevisiondigital/theboss/blob/0b6d6eee6be110a9d5bf4fcbeed4e34f8f56c406/docs/NEXT4_3_PR8_RECORD.md
