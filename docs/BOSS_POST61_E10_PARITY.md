# E10 Boss Plus preview identity

The nested app uses the approved B+ mark beside the existing home link on the
platform landing page, shared sign-in and authenticated workspace header under
`NEXT_PUBLIC_BOSS_PREVIEW_SURFACE=bossplus`. The existing exact-host preview
owner gate governs these routes and the image request. The workspace also
requires its normal app session. Unset and platform preview builds use the
text-only header. [Existing preview perimeter](CLOSURE_4_BOSSPLUS_PREVIEW_DESIGNATION.md)

The image is the exact 1254 × 1254 PNG introduced for the public website's
approved headers. Its SHA-256 is
`eff7f7505194b7d3bab8ed5dac891272c077eb355ce978e6263192d2c84043ba`.
The header scales it proportionally and serves the original bytes.
[Owner-approved asset commit](https://github.com/eaglevisiondigital/theboss/commit/c75fbaf9ade07ce64f2550b99a9ef6dfb5b7c0fe) ·
[Pinned shipped artwork](https://github.com/eaglevisiondigital/theboss/blob/2956a394c6025009560ce969d75fea8e5d5f4f03/public/brand/boss-plus-approved.png)

The public website source supplies the exact B+ mark. A separately sourced
Boss Plus wordmark and the original November 30 Money Board and Discounts
mockups remain unavailable in the candidate sources. Existing Money Board
visual evidence remains scoped to its documented references. Full Engage
shell acceptance still requires the approved four-tab reference and signed
walkthrough. D02 screen acceptance and the remaining brand observations are
recorded in the owner decision package.
[Brand ruling](https://github.com/eaglevisiondigital/theboss/blob/b3c35b19a583573538d2284f7e4a6e8e4f25e38e/docs/NEXT12_4_DAVID_PACKAGE.md#ix-brand-record) ·
[Visual comparison](ROUND_5_VISUAL_FIDELITY.md)

Focused tests check the protected-surface selector, the accessible home link,
direct image rendering and the pinned asset bytes. Run
`node --import tsx --test tests/boss-plus-brand.test.ts` from `apps/platform`.
