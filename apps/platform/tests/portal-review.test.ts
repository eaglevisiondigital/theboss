import { platformBranchSettings } from "../scripts/platform-branch";
import assert from "node:assert/strict";
import test from "node:test";
import { portalReviewSettings, reviewBuildSource, validateBuildEnvironment } from "../scripts/portal-review";
import { parsePublicEnvironment } from "../src/lib/env/validation";
import { PUBLIC_ENVIRONMENT_FIXTURE } from "./fixtures";
import { reviewAccess, reviewCommandAllowed, stagingProject } from "../src/lib/portal-review";
import { previewDenial } from "../src/lib/preview-gate";

const original = {
  NETLIFY: "true", CONTEXT: "deploy-preview", SITE_ID: "cf09c44d-f28b-45aa-8a18-e4fa81e2008f",
  HEAD: "codex/boss-portal-structure", REVIEW_ID: "65",
  DEPLOY_PRIME_URL: "https://deploy-preview-65--thebossplatform.netlify.app",
  DEPLOY_ID: "6b2beefef35da15a66136544", COMMIT_REF: "e4530ad22a0c55f96e1d25513debbbffa21356f6",
};

const draft = { ...original, HEAD: "codex/boss-hosted-acceptance-20261225", REVIEW_ID: "73",
  DEPLOY_PRIME_URL: "https://deploy-preview-73--thebossplatform.netlify.app", npm_lifecycle_event: "build" };

test("portal settings require the designated review and pin the staging issuer and origin", () => {
  assert.equal(portalReviewSettings({}), undefined);
  assert.equal(portalReviewSettings({ ...original, HEAD: "main", CONTEXT: "production" }), undefined);
  const settings = portalReviewSettings(original);
  assert.equal(settings?.NEXT_PUBLIC_SUPABASE_URL, "https://cfgezlchrknnmpluipjj.supabase.co");
  assert.equal(settings?.BOSS_PLATFORM_ORIGIN, original.DEPLOY_PRIME_URL);
  assert.equal(portalReviewSettings(draft)?.BOSS_PORTAL_REVIEW_ORIGIN, draft.DEPLOY_PRIME_URL);
  for (const change of [
    { NETLIFY: "false" }, { CONTEXT: "production" }, { CONTEXT: "branch-deploy" }, { SITE_ID: "other" },
    { DEPLOY_ID: "" }, { COMMIT_REF: "" }, { REVIEW_ID: "100" }, { HEAD: draft.HEAD },
    { DEPLOY_PRIME_URL: original.DEPLOY_PRIME_URL + ".invalid" }, { NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "bossplus" },
    { NEXT_PUBLIC_SUPABASE_URL: "https://ilykgwgmxtrrikreacrz.supabase.co" }, { BOSS_PLATFORM_ORIGIN: "https://boss.invalid" },
    { NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: "ilykgwgmxtrrikreacrz" },
  ]) assert.throws(() => portalReviewSettings({ ...original, ...change }), /configuration is invalid/);
});

test("only the exact #73 build can use a Functions-only binding and its canonical preview origin", () => {
  const { source, runtimeBinding } = validateBuildEnvironment({ ...draft, BOSS_PLATFORM_ORIGIN: "https://thebossplatform.netlify.app" });
  assert.equal(runtimeBinding, true);
  assert.equal(source.BOSS_PLATFORM_ORIGIN, draft.DEPLOY_PRIME_URL);
  assert.throws(() => parsePublicEnvironment(source), /PUBLISHABLE_KEY is required/);
  const configured = { ...draft, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
  const valid = validateBuildEnvironment(configured);
  assert.equal(valid.runtimeBinding, false);
  assert.equal(parsePublicEnvironment(valid.source).supabaseUrl, "https://cfgezlchrknnmpluipjj.supabase.co");
  for (const change of [
    { npm_lifecycle_event: "start" }, { npm_lifecycle_event: "check:env" },
    { REVIEW_ID: "72", DEPLOY_PRIME_URL: "https://deploy-preview-72--thebossplatform.netlify.app" },
    { BOSS_PLATFORM_ORIGIN: "https://other.invalid" }, { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "invalid" }, { NEXT_PUBLIC_DATABASE_PASSWORD: "invalid" },
    { NEXT_PUBLIC_SUPABASE_URL: PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_URL },
    { CONTEXT: "production" }, { SITE_ID: "other" }, { ...original },
  ]) assert.throws(() => validateBuildEnvironment({ ...draft, ...change }), /configuration is invalid/);
});

test("a portal review keeps the owner gate and rejects host or project drift", t => {
  const settings = portalReviewSettings(original)!;
  const previous = { ...process.env };
  Object.assign(process.env, settings);
  t.after(() => {
    for (const key of Object.keys(settings)) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  const env = { ...settings, NETLIFY: "true", BOSS_PREVIEW_OWNER_TOKEN: undefined };
  const headers = new Headers({ host: new URL(original.DEPLOY_PRIME_URL).host });
  assert.equal(previewDenial(headers, env)?.status, 503);
  const configured = { ...env, BOSS_PREVIEW_OWNER_TOKEN: "x".repeat(43) };
  assert.equal(previewDenial(headers, configured)?.status, 401);
  headers.set("authorization", "Basic " + Buffer.from("owner:" + configured.BOSS_PREVIEW_OWNER_TOKEN).toString("base64"));
  assert.equal(previewDenial(headers, configured), null);
  headers.set("host", "thebossplatform.netlify.app");
  assert.equal(previewDenial(headers, configured)?.status, 421);
  process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF = stagingProject + "x";
  assert.equal(previewDenial(headers, configured)?.status, 503);
});

test("PR 73 challenges anonymous requests only when the owner binding is usable", t => {
  const settings = portalReviewSettings(draft)!;
  for (const [key, value] of Object.entries(settings)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  const headers = new Headers({ host: new URL(draft.DEPLOY_PRIME_URL).host });
  const env = { ...settings, NETLIFY: "true" };
  for (const binding of [undefined, "", "x".repeat(42), "x".repeat(42) + "="]) {
    const denial = previewDenial(headers, { ...env, BOSS_PREVIEW_OWNER_TOKEN: binding });
    assert.ok(denial);
    assert.equal(denial.status, 503);
    assert.equal(denial.body, null);
    assert.equal(denial.headers.get("vary"), "Authorization");
    assert.equal(denial.headers.has("www-authenticate"), false);
  }
  const challenge = previewDenial(headers, { ...env, BOSS_PREVIEW_OWNER_TOKEN: "x".repeat(41) + "-_" });
  assert.ok(challenge);
  assert.equal(challenge.status, 401);
  assert.equal(challenge.headers.get("www-authenticate"), 'Basic realm="BOSS platform preview", charset="UTF-8"');
  assert.equal(challenge.headers.get("vary"), "Authorization");
  assert.match(challenge.headers.get("cache-control") ?? "", /no-store/);
});

test("the review exposes the scoped reads and existing sign-in only", () => {
  for (const path of ["/app/ledger", "/app/finance", "/app/account", "/api/finance", "/preview-build"]) {
    assert.ok(reviewAccess(path, "GET"));
    assert.equal(reviewAccess(path, "POST"), false);
  }
  for (const path of ["/auth/login", "/auth/logout"]) assert.ok(reviewAccess(path, "POST"));
  for (const path of ["/auth/guardian-email", "/app/payments", "/app/boss-bucks", "/api/payments/webhooks/example"]) {
    for (const method of ["GET", "POST", "DELETE"]) assert.equal(reviewAccess(path, method), false);
  }
});

test("the #73 builder isolates the site defaults before npm and rejects other targets", () => {
  const site = { ...draft, ...PUBLIC_ENVIRONMENT_FIXTURE, BOSS_PLATFORM_ORIGIN: "https://thebossplatform.netlify.app" };
  const review = reviewBuildSource(site);
  assert.equal(review.NEXT_PUBLIC_SUPABASE_URL, "https://cfgezlchrknnmpluipjj.supabase.co");
  assert.equal(review.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, undefined);
  assert.equal(review.BOSS_PLATFORM_ORIGIN, draft.DEPLOY_PRIME_URL);
  assert.equal(validateBuildEnvironment(review).runtimeBinding, true);
  assert.deepEqual(reviewBuildSource({ ...review, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "build-only" }), review);
  assert.equal(site.NEXT_PUBLIC_SUPABASE_URL, PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_URL);
  for (const change of [
    { ...original }, { SITE_ID: "wrong" }, { REVIEW_ID: "72" }, { HEAD: "main" }, { CONTEXT: "production" },
    { DEPLOY_PRIME_URL: original.DEPLOY_PRIME_URL },
    { NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "bossplus" }, { NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: "wrong" },
  ]) assert.throws(() => reviewBuildSource({ ...site, ...change }), /configuration is invalid/);
});

test("documented staging origins cannot take over the verified review's login destination", () => {
  for (const origin of ["https://codex-boss-round3-candidate--thebossplatform.netlify.app",
    "https://boss-round10-platform-preview.netlify.app", "https://thebossplatform.netlify.app/"]) {
    const source = reviewBuildSource({ ...draft, BOSS_PLATFORM_ORIGIN: origin,
      NEXT_PUBLIC_SUPABASE_URL: "https://cfgezlchrknnmpluipjj.supabase.co/" });
    assert.equal(source.BOSS_PLATFORM_ORIGIN, draft.DEPLOY_PRIME_URL);
    assert.equal(source.NEXT_PUBLIC_SUPABASE_URL, "https://cfgezlchrknnmpluipjj.supabase.co");
  }
  assert.throws(() => reviewBuildSource({ ...draft, BOSS_PLATFORM_ORIGIN: "https://wrong.invalid" }), /conflicts/);
  assert.throws(() => reviewBuildSource({ ...draft, DEPLOY_PRIME_URL: original.DEPLOY_PRIME_URL }), /review URL/);
});

test("the verified #73 npm process always receives the pinned target regardless of inherited URLs", () => {
  const expected = "https://" + stagingProject + ".supabase.co";
  for (const url of ["", " ", "https://arbitrary.invalid", "https://another.invalid/path", expected + "/"]) {
    const supplied = { ...draft, NEXT_PUBLIC_SUPABASE_URL: url };
    assert.throws(() => portalReviewSettings(supplied), /NEXT_PUBLIC_SUPABASE_URL conflicts with the staging review/);
    const scoped = reviewBuildSource(supplied);
    assert.equal(scoped.NEXT_PUBLIC_SUPABASE_URL, expected);
    assert.equal(scoped.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF, stagingProject);
    assert.equal(validateBuildEnvironment(scoped).source.NEXT_PUBLIC_SUPABASE_URL, expected);
    assert.equal(supplied.NEXT_PUBLIC_SUPABASE_URL, url);
    assert.throws(() => reviewBuildSource({ ...supplied, SITE_ID: "wrong" }), /Netlify site/);
    assert.throws(() => validateBuildEnvironment({ ...scoped, NEXT_PUBLIC_SUPABASE_URL: url }), /conflicts/);
  }
});

test("the server-rendered preview never embeds a site binding in the Next build", () => {
  const runtime = PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  for (const input of ["", "site-default", runtime]) {
    const source = reviewBuildSource({ ...draft, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: input });
    assert.equal(Object.hasOwn(source, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), false);
    assert.equal(validateBuildEnvironment(source).runtimeBinding, true);
    assert.throws(() => parsePublicEnvironment(source), /is required/);
    assert.throws(() => parsePublicEnvironment({ ...source, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "invalid" }), /nonplaceholder/);
    assert.equal(parsePublicEnvironment({ ...source, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: runtime }).supabaseUrl,
      "https://" + stagingProject + ".supabase.co");
  }
});

test("integrated TEST reads are pinned, isolated from #73 and never open payment writes", () => {
  const env = { ...draft, HEAD: "codex/boss-test-nine-20261231", REVIEW_ID: "100",
    DEPLOY_PRIME_URL: "https://deploy-preview-100--thebossplatform.netlify.app", BOSS_TEST_REVIEW_ID: "100" };
  assert.throws(() => reviewBuildSource({ ...env, BOSS_TEST_REVIEW_ID: "124" }));
  assert.throws(() => reviewBuildSource({ ...env, CONTEXT: "production" }));
  assert.equal(reviewBuildSource(env).BOSS_NINE_REVIEW, "true");
  assert.equal(reviewBuildSource(env).NEXT_PUBLIC_SUPABASE_URL, "https://cfgezlchrknnmpluipjj.supabase.co");
  for (const path of ["/app/families", "/app/teams", "/app/people", "/app/merchants",
    "/app/boss-bucks", "/app/fundraising", "/organizers", "/es/merchants", "/es/trial/austin"]) {
    assert.equal(reviewAccess(path, "GET", false), false);
    assert.ok(reviewAccess(path, "GET", true));
    assert.equal(reviewAccess(path, "POST", true), false);
  }
  for (const path of ["/app/payments", "/app/admin/mutate", "/api/payments", "/es/trial/unknown"])
    assert.equal(reviewAccess(path, "GET", true), false);
});

test("PR 100 can use its pinned build without shared environment edits", () => {
  const env = { ...draft, HEAD: "codex/boss-test-nine-20261231", REVIEW_ID: "100",
    DEPLOY_PRIME_URL: "https://deploy-preview-100--thebossplatform.netlify.app" };
  assert.equal(reviewBuildSource(env).BOSS_PORTAL_REVIEW_ORIGIN, env.DEPLOY_PRIME_URL);
  assert.throws(() => reviewBuildSource({ ...env, REVIEW_ID: "101", BOSS_TEST_REVIEW_ID: "101",
    DEPLOY_PRIME_URL: "https://deploy-preview-101--thebossplatform.netlify.app" }));
});

test("only the integrated shell accepts selected TEST writes", t => {
  const origin = process.env.BOSS_PORTAL_REVIEW_ORIGIN;
  const flag = process.env.BOSS_NINE_REVIEW;
  t.after(() => {
    if (origin === undefined) delete process.env.BOSS_PORTAL_REVIEW_ORIGIN;
    else process.env.BOSS_PORTAL_REVIEW_ORIGIN = origin;
    if (flag === undefined) delete process.env.BOSS_NINE_REVIEW;
    else process.env.BOSS_NINE_REVIEW = flag;
  });
  process.env.BOSS_PORTAL_REVIEW_ORIGIN = "https://deploy-preview-100--thebossplatform.netlify.app";
  process.env.BOSS_NINE_REVIEW = "true";
  for (const [path, op] of [["attendance", "response.set"], ["volunteers", "assignment.signup"],
    ["registrations", "registration.save"], ["fundraising", "board.configure"]]) {
    const url = "/app/" + path + "/mutate";
    assert.ok(reviewAccess(url, "POST"));
    assert.ok(reviewCommandAllowed(url, op));
    assert.equal(reviewAccess(url, "POST", false), false);
    for (const publish of ["campaign.publish", "board.publish"]) {
      assert.equal(reviewCommandAllowed(url, publish), path === "fundraising");
    }
    for (const denied of ["payment.record_offline", "charge.create", "payment.spend", "campaign.status", "board.archive",
      "reminders.prepare", "unknown"]) assert.equal(reviewCommandAllowed(url, denied), false);
  }
  for (const path of ["", "/offers", "/intake"]) assert.ok(reviewAccess("/app/merchants/discounts" + path, "POST"));
  for (const path of ["payments", "boss-bucks", "admin", "merchants"])
    assert.equal(reviewAccess("/app/" + path + "/mutate", "POST"), false);
  process.env.BOSS_PORTAL_REVIEW_ORIGIN = draft.DEPLOY_PRIME_URL;
  for (const publish of ["campaign.publish", "board.publish"])
    assert.equal(reviewCommandAllowed("/app/fundraising/mutate", publish), false);
  process.env.BOSS_PORTAL_REVIEW_ORIGIN = "https://deploy-preview-100--thebossplatform.netlify.app";
  delete process.env.BOSS_NINE_REVIEW;
  for (const publish of ["campaign.publish", "board.publish"])
    assert.equal(reviewCommandAllowed("/app/fundraising/mutate", publish), false);
  assert.equal(reviewCommandAllowed("/app/attendance/mutate", "response.set"), false);
});

test("the six PR 100 fixtures are separate from the round 10 identities", async () => {
  const { review100Identities } = await import("../scripts/preview/access-fixtures");
  const names = Object.values(review100Identities);
  assert.equal(new Set(names).size, 6);
  for (const name of names) assert.match(name, /^[a-z-]+@pr100-preview\.example\.invalid$/);
});

test("the PR 100 launcher passes the branch guard only with verified deploy-preview metadata", () => {
  const input = reviewBuildSource({ ...draft, HEAD: "codex/boss-test-nine-20261231", REVIEW_ID: "100",
    DEPLOY_PRIME_URL: "https://deploy-preview-100--thebossplatform.netlify.app" });
  assert.equal(platformBranchSettings(input), undefined);
  assert.throws(() => platformBranchSettings({ ...input, CONTEXT: "production" }));
  assert.throws(() => platformBranchSettings({ ...input, REVIEW_ID: "99" }));
});

test("only the integrated preview allows child fee posting and sponsor changes", () => {
  for (const path of ["/api/child-ledger","/api/sponsors"]) {
    assert.equal(reviewAccess(path,"POST",false),false);
    assert.equal(reviewAccess(path,"GET",true),true);
    assert.equal(reviewAccess(path,"POST",true),true);
    assert.equal(reviewAccess(path,"DELETE",true),false);
  }
  assert.equal(reviewAccess("/app/boss-bucks/mutate","POST",true),false);
});

test("PR 100 TEST checkout pins project, origin, path and method without opening provider routes", t => {
  const pins = {
    BOSS_NINE_REVIEW: "true",
    BOSS_PORTAL_REVIEW_ORIGIN: "https://deploy-preview-100--thebossplatform.netlify.app",
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: stagingProject,
    NEXT_PUBLIC_SUPABASE_URL: `https://${stagingProject}.supabase.co`,
  };
  const saved = { ...process.env };
  t.after(() => {
    for (const k of Object.keys(pins)) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });
  Object.assign(process.env, pins);
  const board = "/fundraise/" + "a".repeat(48);
  const checkout = board + "/test-checkout";
  assert.ok(reviewAccess(board, "GET"));
  assert.ok(reviewAccess(checkout, "POST"));
  assert.equal(reviewAccess(board, "POST"), false);
  assert.equal(reviewAccess(checkout, "GET"), false);
  assert.equal(reviewAccess(checkout, "POST", false), false);
  for (const path of [board + "/cart", board + "/support", "/api/payments/webhooks/test",
    "/fundraise/invalid/test-checkout", checkout + "/extra"])
    assert.equal(reviewAccess(path, "POST"), false);
  for (const [key, value] of Object.entries(pins)) {
    process.env[key] = "wrong";
    assert.equal(reviewAccess(checkout, "POST"), false);
    assert.equal(reviewAccess(board, "GET"), false);
    process.env[key] = value;
  }
});
