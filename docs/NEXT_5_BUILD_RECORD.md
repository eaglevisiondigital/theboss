# N-5 final candidate build record

BOSS is not live and is not processing funds.

This record supersedes the N-1 build record for the final candidate.
The build ran on `build/next-5` source
`864d12dc6e3e365fd9552ecd7b58718c501f3d51` from `apps/platform` using
Node `v24.22.3` and npm `11.19.1`. It used the repository validation
workflow's format-only environment fixtures with telemetry disabled.
`npm ci --cache /workspace/work/npm-cache --ignore-scripts --no-audit --no-fund`
exited 0 and printed `added 201 packages in 6s`.
[N-1 build record][base-build] · [Tested candidate source][source]

## Consolidation lineage

GitHub advertised these inputs before consolidation.

| Branch | Head | Disposition |
| --- | --- | --- |
| `build/next-1` | `e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a` | Round base |
| `build/next-2` | `c5dc7af2aeea9978c1800356bb391c8375d90d89` | Merged at `dbe6dd634f605f91b8ca5deaf309300b09a4ed67` with the SQL assertion and evidence |
| `build/next-3` | `2afbe4fc52ce2c8f15074c214bbd6b1df048db8c` | Merged at `864d12dc6e3e365fd9552ecd7b58718c501f3d51` with the application, regression test and evidence |
| `build/next-4` | `57afbcdca6d15d107adfa389a3aad92f2e1123d1` | Package-only addition carried by reference |

Both merges reported `Merge made by the 'ort' strategy.` Ancestry checks
for N-1, N-2 and N-3 exited 0. The N-4 change from N-1 was the addition of
`docs/NEXT_4_DAVID_PACKAGE.md` alone. The approval-denied-or-absent
alternative at `05c297aef5693a8cc41da894711adc50753de383` returned 1 from
`git merge-base --is-ancestor` against the tested candidate. The preview
preparation at `7079c8fa67f1631cb5ed85b84252da9b37813e90` was already in
N-1's ancestry and remains evidence of preparation. The N-5 consolidation
changed zero migration files relative to N-1. N-1's documented draft
migration exclusion and website hold carry by reference.
[Round base lineage and exclusions][base] · [N-2 decision record][decisions] ·
[N-4 package][package]

## Typecheck

`npm run typecheck` ran once, first, and exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

## Lint

`npm run lint` ran once, second, and exited 0.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

## Build

`npm run build` ran once, third, and exited 0.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 19ms

  Creating an optimized production build ...
✓ Compiled successfully in 5.3s
  Running TypeScript ...
  Finished TypeScript in 8.0s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
✓ Generating static pages using 4 workers (17/17) in 175ms
  Finalizing page optimization ...
```

The route-table output ended with these lines.

```text
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Consolidation regression attribution

The changed source path from N-3's tested SHA outside documentation is
`supabase/tests/phase7e_membership_foundation.sql`. The application, test
scripts and snapshot of all database migrations remained identical to the
N-3 run. From N-2's tested SHA, the only changed application sources are
`apps/platform/src/app/app/families/page.tsx`,
`apps/platform/src/components/fundraising/console.tsx`, and
`apps/platform/tests/family-hub.test.ts`. The full `supabase` tree, workflow
and all three app-side expected type inputs loaded by the SQL runner
remained identical to the N-2 run.

```text
App inputs: identical to N-3 tested source
SQL inputs: identical to N-2 tested source
```

| Scope | Exact input comparison | Evidence |
| --- | --- | --- |
| N-3 application suite | `git diff --exit-code` from `f28dd17e1dc82638589ddf170e831399a93fcbac` over `apps/platform`, `supabase/migrations` and `.github/workflows/platform-validation.yml` exited 0 with no diff. | The N-3 run on that tree carries by reference. Its extra placement regression belongs to the changed current suite. The historical scope reconciliation is N1 and N19–N21 in the N-2 record. [Application run][app] · [Historical scope][n2] |
| N-2 SQL replay and Phase 7E reconciliation | `git diff --exit-code` from `6880972db209b42c7edb898dd4e5ccd5b329ae4c` over `supabase`, `.github/workflows/platform-validation.yml` and the `apps/platform/src/lib/{partners,money-board,fundraising-allocation}/database.types.ts` inputs exited 0 with no diff. | The N-2 run on that scope carries by reference. [SQL replay][sql] |
| Historical and hosted evidence | No original historical selection, fixtures or source artifacts arrived during consolidation. The designated preview prerequisites and existing pointer stand per the owning records. | [N-2 closing record][n2] · [C-4 hosted record][hosted] · [N-4 owner package][package] |

Consolidation ran zero additional application, SQL, historical or hosted
checks beyond the final candidate typecheck, lint and build above.
The evidence-only successor commits preserve the tested source inputs.

[base-build]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/NEXT_1_BUILD_RECORD.md
[base]: https://github.com/eaglevisiondigital/theboss/blob/e2419b4ba2032ef3705dd0a0d539cb1e09c83f1a/docs/NEXT_1_ESTABLISHMENT.md#verified-closure-refs-and-round-base
[source]: https://github.com/eaglevisiondigital/theboss/commit/864d12dc6e3e365fd9552ecd7b58718c501f3d51
[decisions]: https://github.com/eaglevisiondigital/theboss/blob/c5dc7af2aeea9978c1800356bb391c8375d90d89/docs/NEXT_2_DECISION_RECORDS.md
[n2]: https://github.com/eaglevisiondigital/theboss/blob/c5dc7af2aeea9978c1800356bb391c8375d90d89/docs/NEXT_2_CLOSING_RECORD.md
[sql]: https://github.com/eaglevisiondigital/theboss/blob/c5dc7af2aeea9978c1800356bb391c8375d90d89/docs/NEXT_2_CLOSING_RECORD.md#current-sql-replay-and-phase-7e-diagnosis
[app]: https://github.com/eaglevisiondigital/theboss/blob/2afbe4fc52ce2c8f15074c214bbd6b1df048db8c/docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#affected-checks
[hosted]: https://github.com/eaglevisiondigital/theboss/blob/23104418773d62b2cfab0b88c2ecf6bc576a56c5/docs/CLOSURE_4_HOSTED_EXECUTION.md#hosted-item-record
[package]: https://github.com/eaglevisiondigital/theboss/blob/57afbcdca6d15d107adfa389a3aad92f2e1123d1/docs/NEXT_4_DAVID_PACKAGE.md
