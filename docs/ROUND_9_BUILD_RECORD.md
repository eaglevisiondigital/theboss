# Round 9 consolidated build record

BOSS is not live and is not processing funds.

## Round 8 candidate integrity finding

The committed [Round 8 gate record](ROUND_8_FINAL_GATE.md) names
`b785519a35322ba0f7ef4e8c57ea9a2a303dca8e` as the cumulative code
candidate on `build/r8-6`. It states that GitHub advertised this SHA
when the integrated commit was first pushed. The Round 8 final message's
candidate SHA matches that named code commit. The record does not document
the composition of the final message.

GitHub currently advertises `build/r8-6` at
`8c8305e76728dd925a45df4a5e6b208384a757fe`. Fetching that branch
retrieved both commits. The earlier code commit is the direct parent of
the current tip, and the only changed path between them is
`docs/ROUND_8_FINAL_GATE.md`. No ref in the GitHub advertisement
pointed directly at the parent. The discrepancy is between the
historical code SHA named in the final message and the later branch tip
that added the gate record. Git history establishes their relationship.
The initial push timing is attributed to the Round 8 record.

## Consolidation

All six GitHub refs matched the bundle before branching. Every listed
head is an ancestor of or identical to the tested Round 9 base,
`8c8305e76728dd925a45df4a5e6b208384a757fe`. No additional merge was
required. `git diff --check 39465f23..8c8305e7` exited 0.
The inherited exclusions for R3-5 and R3-8 remain in force. Round 9
introduced neither excluded item.

| Round 8 branch | Verified head |
| --- | --- |
| `build/r8-1` | `39465f23f02bcba1fa65e5b54fa6a3930fbd8a30` |
| `build/r8-2` | `2d4e884c8214839e109d396dcc555a4278fd390d` |
| `build/r8-3` | `d4325e252c74ac9a85e73319444d237171ccc709` |
| `build/r8-4` | `282d383fa3d209cc6f0d1afc17bc49bee7935166` |
| `build/r8-5` | `dd2fa18e5ba3442b7f6ab0a182076d6000b813fe` |
| `build/r8-6` | `8c8305e76728dd925a45df4a5e6b208384a757fe` |

## Executed application build checks

The commands ran in `apps/platform` with Node `v24.22.3`, npm
`11.19.1`, telemetry disabled, umask 022, a loopback app origin and
the repository CI's format-only Supabase fixtures. Dependency setup
initially failed when npm could not create its default cache. Locked
dependency installation then succeeded using a writable workspace cache.
The checks ran once each in the order below.

### Typecheck

`npm run typecheck` exited 0.

```text
> next typegen && tsc --noEmit

Generating route types...
✓ Types generated successfully
```

### Lint

`npm run lint` exited 0 with no findings.

```text
> @boss/platform@0.1.0 lint
> eslint . --max-warnings=0
```

### Build

`npm run build` exited 0.

```text
Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 7.9s
  Finished TypeScript in 11.7s ...
✓ Generating static pages using 4 workers (17/17) in 319ms
  Finalizing page optimization ...
```

The route table included `├ ○ /boss-bucks-account` and ended with the
following output.

```text
└ ƒ /widgets/engage/[widgetId]

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
