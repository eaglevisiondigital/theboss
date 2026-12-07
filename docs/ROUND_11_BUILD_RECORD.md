# Round 11 consolidation build record

BOSS is not live and is not processing funds.

The build ran on `build/r11-1` with a clean worktree at
`36dccb2c0a92862d8420c6bf577e8338ff8d1387`. The
[source establishment record](ROUND_11_R10_ESTABLISHMENT.md) lists the six
verified Round 10 heads and their existing ancestry. This record and the
source establishment record are the only paths added to the tested tree.

The working directory was `apps/platform`. The runtime reported Node
`v24.22.3` and npm `11.19.1`, within the package manifest's supported ranges.
The repository's version suggestions are Node `24.20.0` in `.nvmrc` and
npm `11.19.0` in `package.json`. The run used the validation workflow's
format-only fixture environment, disabled Next.js telemetry and umask 022.
A writable per-worktree npm cache was used with
`npm ci --ignore-scripts --no-audit --no-fund`. Dependency installation
exited 0.

```text
added 201 packages in 7s
```

The following steps ran once, in order. The selected output excerpts omit
npm's informational version-update notices.

## Typecheck

`npm run typecheck` exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

## Lint

`npm run lint` exited 0. ESLint's warning budget was zero and no lint
findings were printed.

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
✓ Running next.config.ts took 37ms

  Creating an optimized production build ...
✓ Compiled successfully in 8.0s
  Running TypeScript ...
  Finished TypeScript in 12.4s ...
```

```text
✓ Generating static pages using 4 workers (17/17) in 303ms
  Finalizing page optimization ...
```

The route table included the account and preview build endpoints. Its
closing lines were as follows.

```text
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
