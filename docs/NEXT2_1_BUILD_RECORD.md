# N2-1 round base build record

BOSS is not live and is not processing funds.

The checks ran from `apps/platform` at the mechanical source merge
`ce9872104ae18d81d38296ef204462b7373cb7c2` on `build/next2-1`. The
[base establishment](NEXT2_1_ESTABLISHMENT.md#base-composition-and-scope)
identifies its parents. The only change from the established N-5 line is
the prior package document. The tests and application sources are identical.

Runtime was Node v24.22.3 and npm 11.19.1. A dependency setup using the default
cache exited 254 with `ENOENT: no such file or directory, mkdir '/home/agent/.npm/_cacache'`.
Setup recovered using the writable workspace cache. The successful
`npm ci --ignore-scripts --no-audit --no-fund` exited 0 and printed
`added 201 packages in 5s`.

Typecheck and lint ran once in the requested order. The initial npm build
wrapper stopped before Next.js because the synthetic URL did not identify
the project's canonical build-time hostname. The corrected invocation
used the repository validation workflow's format-only fixtures and local
build origin with telemetry disabled. It ran Next.js once. No hosted
verification or credentialed service access was part of the build.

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

## Initial build preflight

`npm run build` exited 1.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform configuration is invalid: NEXT_PUBLIC_SUPABASE_URL must identify the canonical Boss project.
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
✓ Compiled successfully in 5.5s
  Running TypeScript ...
  Finished TypeScript in 8.8s ...
  Collecting page data using 4 workers ...
  Generating static pages using 4 workers (0/17) ...
  Generating static pages using 4 workers (4/17)
  Generating static pages using 4 workers (8/17)
  Generating static pages using 4 workers (12/17)
✓ Generating static pages using 4 workers (17/17) in 234ms
  Finalizing page optimization ...

[Route table omitted]
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

This is the round-base reference. No application suite, database replay, hosted check or deployment ran in this handoff.
