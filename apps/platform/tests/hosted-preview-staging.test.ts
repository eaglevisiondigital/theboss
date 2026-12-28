import assert from "node:assert/strict";
import test from "node:test";
import { hostedProofs, hostedStaging, runHostedProofs } from "../scripts/preview/hosted-staging";
import { BOSS_SUPABASE_PROJECT_REF } from "../src/lib/env/validation";

const input = {
  BOSS_STAGING_CANDIDATE_SHA: "c".repeat(40),
  BOSS_STAGING_PLATFORM_SITE_ID: hostedStaging.projects.platform.netlifySiteId,
  BOSS_STAGING_PLATFORM_PROJECT_REF: "cfgezlchrknnmpluipjj",
  BOSS_STAGING_PLATFORM_PUBLISHABLE_KEY: `sb_publishable_${"A".repeat(24)}`,
  BOSS_STAGING_PLATFORM_DEPLOY_ID: "d".repeat(24),
  BOSS_STAGING_PLATFORM_OWNER_TOKEN: "A".repeat(43),
  BOSS_STAGING_PLATFORM_VISITOR_COOKIE: "nf_jwt=synthetic-platform-session",
  BOSS_STAGING_PLATFORM_ORG_A_PASSWORD: "synthetic-org-a",
  BOSS_STAGING_PLATFORM_GUARDIAN_PASSWORD: "synthetic-guardian",
  BOSS_STAGING_PLATFORM_MERCHANT_PASSWORD: "synthetic-merchant",
  BOSS_STAGING_BOSSPLUS_SITE_ID: hostedStaging.projects.bossplus.netlifySiteId,
  BOSS_STAGING_BOSSPLUS_PROJECT_REF: "asnxergxbrnoarnzvoal",
  BOSS_STAGING_BOSSPLUS_PUBLISHABLE_KEY: `sb_publishable_${"B".repeat(24)}`,
  BOSS_STAGING_BOSSPLUS_DEPLOY_ID: "e".repeat(24),
  BOSS_STAGING_BOSSPLUS_OWNER_TOKEN: "B".repeat(43),
  BOSS_STAGING_BOSSPLUS_VISITOR_COOKIE: "nf_jwt=synthetic-bossplus-session",
};

test("hosted staging scopes the three proof calls to their pinned surface and credentials", () => {
  const [platformRoutes, signedAccess] = hostedProofs("platform", input);
  const [bossplusRoutes] = hostedProofs("bossplus", input);
  assert.equal(platformRoutes.script, "scripts/verify-preview-routes.ts");
  assert.equal(platformRoutes.env.BOSS_PREVIEW_CHECK_ORIGIN, "https://boss-round10-platform-preview.netlify.app");
  assert.equal(platformRoutes.env.BOSS_PREVIEW_OWNER_TOKEN, input.BOSS_STAGING_PLATFORM_OWNER_TOKEN);
  assert.equal(platformRoutes.env.BOSS_PREVIEW_ORG_A_PASSWORD, undefined);
  assert.equal(signedAccess.script, "scripts/verify-preview-signed-access.ts");
  assert.equal(signedAccess.env.NEXT_PUBLIC_SUPABASE_URL, `https://${input.BOSS_STAGING_PLATFORM_PROJECT_REF}.supabase.co`);
  assert.equal(signedAccess.env.BOSS_PREVIEW_ORG_A_PASSWORD, input.BOSS_STAGING_PLATFORM_ORG_A_PASSWORD);
  assert.equal(signedAccess.env.BOSS_PREVIEW_OWNER_TOKEN, undefined);
  assert.equal(signedAccess.env.BOSS_PREVIEW_VISITOR_COOKIE, undefined);
  assert.equal(bossplusRoutes.script, "scripts/verify-preview-routes.ts");
  assert.equal(bossplusRoutes.env.BOSS_PREVIEW_CHECK_ORIGIN, "https://boss-round10-bossplus-preview.netlify.app");
  assert.equal(bossplusRoutes.env.BOSS_PREVIEW_OWNER_TOKEN, input.BOSS_STAGING_BOSSPLUS_OWNER_TOKEN);
  assert.equal(hostedProofs("bossplus", input).length, 1);
});

test("hosted staging rejects mismatched targets and mixed or missing access material", () => {
  assert.throws(() => hostedProofs("platform", { ...input, BOSS_STAGING_PLATFORM_SITE_ID: input.BOSS_STAGING_BOSSPLUS_SITE_ID }), /PLATFORM_SITE_ID/);
  assert.throws(() => hostedProofs("platform", { ...input, BOSS_STAGING_BOSSPLUS_PROJECT_REF: input.BOSS_STAGING_PLATFORM_PROJECT_REF }), /distinct synthetic project refs/);
  assert.throws(() => hostedProofs("bossplus", { ...input, BOSS_STAGING_PLATFORM_PROJECT_REF: BOSS_SUPABASE_PROJECT_REF }), /canonical Supabase project/);
  assert.throws(() => hostedProofs("bossplus", { ...input, BOSS_STAGING_BOSSPLUS_OWNER_TOKEN: input.BOSS_STAGING_PLATFORM_OWNER_TOKEN }), /distinct OWNER_TOKEN/);
  assert.throws(() => hostedProofs("platform", { ...input, BOSS_STAGING_PLATFORM_VISITOR_COOKIE: "nf=value; sb-project-auth-token.0=signed" }), /without a Supabase application session/);
  assert.throws(() => hostedProofs("platform", { ...input, BOSS_STAGING_PLATFORM_GUARDIAN_PASSWORD: undefined }), /PLATFORM_GUARDIAN_PASSWORD/);
});

test("PRV-01 the runner rejects unrelated, partial and swapped project pairs before any proof runs", () => {
  const executed: string[] = [];
  for (const surface of ["platform", "bossplus"] as const) {
    for (const [platform, bossplus] of [
      ["a".repeat(20), "b".repeat(20)],
      ["a".repeat(20), input.BOSS_STAGING_BOSSPLUS_PROJECT_REF],
      [input.BOSS_STAGING_PLATFORM_PROJECT_REF, "b".repeat(20)],
      [input.BOSS_STAGING_BOSSPLUS_PROJECT_REF, input.BOSS_STAGING_PLATFORM_PROJECT_REF],
    ]) {
      const source = { ...input, BOSS_STAGING_PLATFORM_PROJECT_REF: platform, BOSS_STAGING_BOSSPLUS_PROJECT_REF: bossplus };
      assert.throws(() => runHostedProofs(hostedProofs(surface, source), proof => {
        executed.push(proof.script);
        return true;
      }), /designated staging sites/);
    }
    assert.deepEqual(executed, []);
  }
});

test("PRV-02 the runner accepts one visitor cookie and rejects mixed or unrelated bundles", () => {
  for (const surface of ["platform", "bossplus"] as const) {
    const key = surface === "platform" ? "BOSS_STAGING_PLATFORM_VISITOR_COOKIE" : "BOSS_STAGING_BOSSPLUS_VISITOR_COOKIE";
    const visitor = input[key];
    const executed: string[] = [];
    const run = (value: string) => runHostedProofs(hostedProofs(surface, { ...input, [key]: value }), proof => {
      executed.push(proof.script);
      if (proof.script === "scripts/verify-preview-routes.ts") assert.equal(proof.env.BOSS_PREVIEW_VISITOR_COOKIE, value);
      else assert.equal(proof.env.BOSS_PREVIEW_VISITOR_COOKIE, undefined);
      return true;
    });
    for (const invalid of [
      "unrelated=value", "other_nf_jwt=unrelated", "nf_jwt=", visitor + "; tracking=other",
      "tracking=other; " + visitor, visitor + ";" + visitor, visitor + "; sb-project-auth-token.0=app",
      visitor + "; supabase-auth-token=app", visitor + ", unrelated=value", visitor + "\r\nother=1",
    ]) assert.throws(() => run(invalid), /only the Netlify visitor cookie/);
    assert.deepEqual(executed, []);
    run("nf_jwt=synthetic." + surface + ".visitor");
    assert.equal(executed.length, surface === "platform" ? 2 : 1);
  }
});

test("the signed access proof runs only after successful platform routes", () => {
  const proofs = hostedProofs("platform", input);
  const executed: string[] = [];
  assert.throws(() => runHostedProofs(proofs, ({ script }) => {
    executed.push(script);
    return false;
  }), /stopped at scripts\/verify-preview-routes.ts/);
  assert.deepEqual(executed, ["scripts/verify-preview-routes.ts"]);
  executed.length = 0;
  runHostedProofs(proofs, ({ script }) => {
    executed.push(script);
    return true;
  });
  assert.deepEqual(executed, ["scripts/verify-preview-routes.ts", "scripts/verify-preview-signed-access.ts"]);
});
