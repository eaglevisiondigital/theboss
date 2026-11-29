# Round 10 bossplus preview designation

BOSS is not live and is not processing funds.

Proposed host `boss-round10-bossplus-preview.netlify.app`. This is a proposed
name. David must confirm availability and control in Netlify at designation.
Use a separate private Netlify project with owner-only visitor access across all
deploys. In the Netlify dashboard, set Project configuration → General →
Visitor access → Project visibility → Private. On plans using Password
Protection, use Team login protection across all deploys in a project accessible
only to David. This protects the adapter and generated assets. Use the
application's second HTTP Basic gate with a distinct 32-byte base64url-encoded
`BOSS_PREVIEW_OWNER_TOKEN` runtime secret for the exact bossplus preview host.

The current bossplus pointer serves source
`2956a394c6025009560ce969d75fea8e5d5f4f03` according to the
[Round 9 record](ROUND_9_PREVIEW_HOSTED_RECORD.md) and remains there pending a
separate decision from David. The proposed preview is independently scoped and
uses the candidate's nested `apps/platform` pipeline for the reconstructed
website-to-platform routes. R3-8's held website package stays outside the
preview. No form submission is part of this run pack.

Set only on this project's build and the relevant runtime scopes
`NEXT_PUBLIC_BOSS_PREVIEW_SURFACE=bossplus` and
`BOSS_PLATFORM_ORIGIN=https://boss-round10-bossplus-preview.netlify.app`.
Bind `NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF`,
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to a
second disposable **Round 10 Bossplus Synthetic** project. Record its exact ref
at designation. The route pack requests the public Account entry and anonymous
login redirects, so it requires zero Auth users and zero business fixture rows.
Initialize the schema independently if required by the hosted build and keep
all integrations and signup unavailable.

Run [the route pack](../apps/platform/scripts/verify-preview-routes.ts) with
surface `bossplus`, its exact origin, owner visitor session, bossplus-only owner
token, the candidate SHA and that project's deploy ID. Its current route
fixture is the public Account entry and five Discounts routes in the source.
The pack checks the private perimeter, missing and invalid app owner credentials,
authorized build read-back, and the six known routes without an app session.
Record the read-back alongside the independently obtained Netlify metadata
for the candidate. The historical route manifest remains a source gap.

**David ask:** Designate boss-round10-bossplus-preview.netlify.app as the separate owner-only bossplus preview, build the exact candidate with the nested platform pipeline and its isolated synthetic configuration, and retain the existing bossplus pointer.
