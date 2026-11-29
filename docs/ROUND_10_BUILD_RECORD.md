# Round 10 consolidation build record

BOSS is not live and is not processing funds.

The checks ran once in order on the consolidated source commit
`5f2e802fa6b70b10a9990f2d2cd1dac03d3cf630`. The source lineage is in the
[Round 9 establishment record](ROUND_10_R9_ESTABLISHMENT.md). The successor
commit on `build/r10-1` adds only this record and the establishment record.

The working directory was `apps/platform`. Node reported `v24.22.3` and npm
reported `11.19.1`. The run used the repository workflow's format-only
fixtures, a loopback app origin, disabled Next.js telemetry and umask 022.
`npm ci --ignore-scripts --no-audit --no-fund` exited zero with
`added 201 packages in 7s`.

## Typecheck

`npm run typecheck` exited zero.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

## Lint

`npm run lint` exited zero with no findings.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

## Build

`npm run build` exited zero. Relevant output:

```text
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
```

```text
✓ Compiled successfully in 10.6s
  Running TypeScript ...
  Finished TypeScript in 12.2s ...
```

```text
✓ Generating static pages using 4 workers (17/17) in 259ms
  Finalizing page optimization ...
```

```text
├ ○ /boss-bucks-account
```

The route table ends with the following output.

```text
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
