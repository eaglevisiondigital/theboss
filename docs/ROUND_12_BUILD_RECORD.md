# Round 12 consolidation build record

BOSS is not live and is not processing funds.

The three commands ran once, in order, in `apps/platform` on branch
`build/r12-1` at exact source `ebd6ae41512972e51f7f6fc175786a36e4e314f5`.
All five verified Round 11 handoff heads are ancestors of this source.
The evidence commit adds only this record and the source establishment
record under `docs/`.
[Round 12 candidate lineage](ROUND_12_R11_ESTABLISHMENT.md)
[GitHub tested commit](https://github.com/eaglevisiondigital/theboss/commit/ebd6ae41512972e51f7f6fc175786a36e4e314f5)

The run used Node `v24.22.3`, npm `11.19.1`, umask 022, disabled
Next.js telemetry and the validation workflow's format-only environment.
`npm ci --ignore-scripts --no-audit --no-fund` exited 0 and reported
`added 201 packages in 7s`. The output below omits npm's informative
version check and intermediate build lines.
[Validation workflow](https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/.github/workflows/platform-validation.yml#L88)

## Typecheck

`npm run typecheck` exited 0.

```text
> @boss/platform@0.1.0 typecheck
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

## Lint

`npm run lint` exited 0 with a zero-warning allowance.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

## Build

`npm run build` exited 0 and generated 17/17 static pages.

```text
> @boss/platform@0.1.0 build
> node --import tsx scripts/check-env.ts && next build

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Running next.config.ts took 26ms

  Creating an optimized production build ...
✓ Compiled successfully in 6.7s
  Running TypeScript ...
  Finished TypeScript in 11.3s ...
```

```text
✓ Generating static pages using 4 workers (17/17) in 289ms
  Finalizing page optimization ...
```

```text
└ ƒ /widgets/engage/[widgetId]


ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
