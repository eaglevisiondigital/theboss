# N2-5 final candidate build record

BOSS is not live and is not processing funds.

This record supersedes the [N2-1 round base build][base-build] for the
final candidate. Typecheck, lint and build ran once in that order from
`apps/platform` on source `8af2d78c03a62707718a565b72358d2ba99aa0a4` of
`build/next2-5`. The environment used Node v24.22.3, npm 11.19.1, the
repository validation workflow's format-only fixtures, and disabled telemetry.

`npm ci --ignore-scripts --no-audit --no-fund` exited 0 and printed
`added 201 packages in 6s`. The preflight `npm run check:env` exited 0
and printed `Platform public and server environment validation passed.`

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
✓ Running next.config.ts took 18ms

  Creating an optimized production build ...
✓ Compiled successfully in 6.2s
  Running TypeScript ...
  Finished TypeScript in 8.0s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 204ms
  Finalizing page optimization ...

[Route table abbreviated]
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

## Consolidation and changed inputs

`git merge --no-edit --ff-only origin/build/next2-2` printed the following.

```text
Updating b56d1ef..8af2d78
Fast-forward
 docs/NEXT2_2_CLOSING_RECORD.md | 328 +++++++++++++++++++++++++++++++++++++++++
 1 file changed, 328 insertions(+)
 create mode 100644 docs/NEXT2_2_CLOSING_RECORD.md
```

The source comparison from the verified N2-1 head to the tested source
emitted the single new `docs/NEXT2_2_CLOSING_RECORD.md` path. Both
comparisons over nondocumentation paths and over the application, SQL
and workflow directories returned exit 0 with empty output. N2-4's head
contains the single current David package document and is referenced
separately. PR #8 follows its own freshly checked branch. The inherited
prior PR #8 changes are recorded in the [N2-1 lineage finding][lineage].

| Scope | Exact source comparison result | Run evidence |
| --- | --- | --- |
| Application suite | From `f28dd17e1dc82638589ddf170e831399a93fcbac`, `git diff --exit-code` over `apps/platform`, `.github/workflows` and `supabase/migrations` returned 0 with empty output. | [Boss-next N-3 app run][prior-app] on `build/next-3` `2afbe4fc52ce2c8f15074c214bbd6b1df048db8c`. |
| Current SQL replay | From `6880972db209b42c7edb898dd4e5ccd5b329ae4c`, `git diff --exit-code` over `supabase`, `.github/workflows` and the partner, Money Board and fundraising allocation `database.types.ts` files returned 0 with empty output. | [Boss-next N-2 current SQL replay][prior-sql] on `build/next-2` `c5dc7af2aeea9978c1800356bb391c8375d90d89`. |
| Historical app, SQL and hosted suites | The consolidation brings in a closing record for original source gaps, with no original test inputs or hosted targets added. | [N2-2 gap and run record][n2-2] on `build/next2-2` `8af2d78c03a62707718a565b72358d2ba99aa0a4`. |
| PR #8 app and affected PostgreSQL scopes | `git diff --name-status` from `bdf9fcffa6a32671be6fe57a250b21aa70b58565` over `apps/platform`, `supabase` and `.github/workflows` identified `apps/platform/src/app/app/families/page.tsx` and `supabase/tests/phase7e_membership_foundation.sql`. The two branches have separately attributable checks. | [N2-3 affected checks][n2-3] on `build/next-3` `b03650a1f1bbd8a0d0a5e640790e4015be46a010`. |

The consolidation changed no input for a supplemental check. Application
suites, SQL replays and hosted checks were not remeasured in N2-5. Counts
stand by reference to the committed run records above.

[base-build]: https://github.com/eaglevisiondigital/theboss/blob/b56d1ef2e3c0a5e016150af285133ea3c0ca1897/docs/NEXT2_1_BUILD_RECORD.md
[lineage]: https://github.com/eaglevisiondigital/theboss/blob/b56d1ef2e3c0a5e016150af285133ea3c0ca1897/docs/NEXT2_1_ESTABLISHMENT.md#base-composition-and-scope
[prior-app]: https://github.com/eaglevisiondigital/theboss/blob/2afbe4fc52ce2c8f15074c214bbd6b1df048db8c/docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md#affected-checks
[prior-sql]: https://github.com/eaglevisiondigital/theboss/blob/c5dc7af2aeea9978c1800356bb391c8375d90d89/docs/NEXT_2_CLOSING_RECORD.md#current-sql-replay-and-phase-7e-diagnosis
[n2-2]: https://github.com/eaglevisiondigital/theboss/blob/8af2d78c03a62707718a565b72358d2ba99aa0a4/docs/NEXT2_2_CLOSING_RECORD.md#run-evidence-and-related-decisions
[n2-3]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md#fresh-local-checks
