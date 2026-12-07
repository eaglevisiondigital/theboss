# Round 10 application test scope

BOSS is not live and is not processing funds.

## Round 9 closing state

GitHub advertised `build/r9-2` at `5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1` and
`build/r10-1` at `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5` before this
handoff branched from R10-1. The owning [R9-2 application record](ROUND_9_APP_TEST_SCOPE.md)
quotes `ℹ pass 753`, `ℹ fail 0`, and `ℹ skipped 0` over the unfiltered
70-file suite and documents zero application fixes or named failing tests.
R8-2 and R8-6 each also quote zero failures. R10-1's
[gate establishment](ROUND_10_R9_ESTABLISHMENT.md) cites those records and
confirms that the three-entry difference is a comparison with the Round 3
aggregate. The records supply no named runner results supporting the
attributed three Round 8 failures or the attributed two unit failures in a
Round 7 partial run.

Git comparisons from R9-2 over the test sources, package manifest, lockfile
and platform workflow, and from R9-1 (`c7222154af2c62d00caaac4eaab2af39dc3e7f4f`)
over the entire application tree, both exited 0 with empty output.

## Fresh full-scope run

The run used R10-1's pushed SHA above, Node `v24.22.3`, npm `11.19.1`,
umask 022, the workflow's format-only synthetic URL and key, a loopback
application origin, and disabled Next.js telemetry. In `apps/platform`,
`npm ci --ignore-scripts --no-audit --no-fund` with a writable workspace
cache exited 0 and reported `added 201 packages in 5s`. The configured glob
matched 70 files. `npm test`, the same unfiltered command called by
`npm run validate`, exited 0.

```text
> @boss/platform@0.1.0 test
> node --import tsx --test tests/*.test.ts

ℹ tests 753
ℹ suites 0
ℹ pass 753
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11464.478541
```

| Scope | Round 3 baseline | Round 9 | Round 10 |
| --- | --- | --- | --- |
| Full application suite | 756 passed. Failed and skipped counts unavailable. | 753 passed, 0 failed, 0 skipped. | 753 passed, 0 failed, 0 skipped. |

The fresh run identified zero failures to diagnose or repair. No
application files or tests changed. The R10-1 [build record](ROUND_10_BUILD_RECORD.md)
at `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5` remains applicable to this
unchanged application tree.

## Historical equivalence remainder

| Entry | State | Exact remainder and owner |
| --- | --- | --- |
| First arithmetic entry | OPEN supply gap | Identity and disposition unavailable. To reconcile this entry, R10-2 needs the Round 3 named test inventory and its selection, or original runner output with per-test identities and the original selection. |
| Second arithmetic entry | OPEN supply gap | Identity and disposition unavailable. The same historical source is necessary to match this entry to the current scope. R10-2 owns the reconciliation. |
| Third arithmetic entry | OPEN supply gap | Identity and disposition unavailable. The same historical source is necessary to match this entry to the current scope. R10-2 owns the reconciliation. |

The row numbers count the aggregate difference. No test ordering, failure
identity or defect classification is supported by the available records.
The separate 90-test attribution also remains unverified. Its original
runner command, selection and named output are needed to reconcile both
attributed unit failures to an identified run.
