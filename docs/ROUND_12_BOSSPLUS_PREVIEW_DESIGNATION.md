# Round 12 bossplus preview designation

BOSS is not live and is not processing funds.

This package supersedes the bossplus designation package on `build/r11-4`
at `f8abecd320b4e3ae7ba0d9247705014e53fcec7a`. It carries the pinned host
and refreshes the designation request for the final Round 12 candidate.
[Round 11 bossplus designation](https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_BOSSPLUS_PREVIEW_DESIGNATION.md)

## Host and visitor access

The proposed separate host is `boss-round10-bossplus-preview.netlify.app`.
It retains the host already pinned in the protected build. David confirms
availability and control at designation. In its dedicated Netlify project,
set **Private** visibility for production and preview deploys where Project
visibility is available. On a plan that uses Password Protection, select
**Team login** for all deploys. Restrict membership and visitor access to
David. Set the hosting perimeter before a build is served so generated
assets, adapters and deploy aliases are protected. Configure a distinct
32-byte base64url token via the app's server-only
`BOSS_PREVIEW_OWNER_TOKEN` runtime variable to enable a second HTTP Basic
owner gate on the exact host. [Netlify access controls](https://docs.netlify.com/manage/security/secure-access-to-sites/overview/)

The existing bossplus published pointer is deploy `6ac65a86ff66630008c4f254`
from `build/approved-homepage` at
`2956a394c6025009560ce969d75fea8e5d5f4f03`. It is retained pending David's
separate word. The proposed project hosts the reconstructed
website-to-platform route set from the nested candidate pipeline. The held
R3-8 website package stays outside this preview. This verification uses
GET requests and makes no form submission. [Current bossplus deploy](https://app.netlify.com/projects/bossplus/deploys/6ac65a86ff66630008c4f254)

## Nested build and served-build proof

Configure the dedicated preview project's base as `apps/platform`.
Set the following project-scoped values for its preview build and runtime.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_BOSS_PREVIEW_SURFACE` | `bossplus` |
| `BOSS_PLATFORM_ORIGIN` | `https://boss-round10-bossplus-preview.netlify.app` |
| `NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF` | Exact ref of the separate Bossplus Synthetic project |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<designated bossplus project ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key dedicated to the Bossplus Synthetic project |
| `BOSS_PREVIEW_OWNER_TOKEN` | Bossplus-only owner token in runtime secret scope |

Provision the **Bossplus Synthetic** project separately from the platform
preview's backend and all operational services. The six anonymous route
checks require zero Auth users and zero business fixture rows. If schema
initialization is needed, use candidate migrations on the empty project.
Keep public Auth signup and provider integrations off.

The nested build wrapper verifies the clean checkout and requires Netlify
to supply its matching `COMMIT_REF` and valid `DEPLOY_ID`. Record the exact
GitHub candidate SHA, Netlify deploy metadata and the owner-gated
`GET /preview-build` read-back together. The run pack verifies the Netlify
perimeter and both application credential denials before checking the
read-back, its no-store policy and the six known routes. It expects HTTP 200
and the Account link on `/boss-bucks-account`, and an exact same-origin
sign-in redirect for each of the other five routes.
[Round 12 route execution and one-pass pack](ROUND_12_PREVIEW_EXECUTION.md#one-pass-run-packs)

| Preparation | State |
| --- | --- |
| App gate and build recorder | The separate bossplus loopback build checks owner denials and SHA read-back. Hosted perimeter and candidate deploy read-back need the designated private Netlify project and its deploy ID. |
| Fixtures | The route pack defines six anonymous requests with no app Auth session or test business rows. Isolated empty project configuration needs the dedicated preview's synthetic project ref. |
| Hosted route run | The committed pack checks the gate, build record and six routes once provided the designated origin, owner visitor session, owner token, candidate SHA and deploy ID. The original historical route manifest and original home-redirect trace are separately missing. |

**David ask.** Designate boss-round10-bossplus-preview.netlify.app as the separate owner-only bossplus preview for Round 12, use the nested platform build with its own synthetic Supabase project, and retain the existing bossplus pointer at 2956a394.
