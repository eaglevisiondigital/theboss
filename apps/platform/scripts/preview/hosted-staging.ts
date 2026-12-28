import assert from "node:assert/strict";
import { BOSS_SUPABASE_PROJECT_REF, parsePublicEnvironment } from "../../src/lib/env/validation";
import { PREVIEW_HOSTS } from "../../src/lib/preview-surfaces";

type Surface = keyof typeof PREVIEW_HOSTS;

export const hostedStaging = {
  organization: "Eagle Vision Digital",
  region: "us-east-1",
  computeSize: "micro",
  publicSignup: false,
  anonymousSignIn: false,
  oauthProviders: [],
  databaseSslEnforced: true,
  paidAddOns: [],
  netlifyBuildBase: "apps/platform",
  netlifyVisitorProtection: "team-login-all-deploys",
  projects: {
    platform: {
      name: "Platform Synthetic",
      projectRef: "cfgezlchrknnmpluipjj",
      netlifySiteId: "e51a835c-2b8b-4083-95d6-19b56e2e6af9",
      origin: `https://${PREVIEW_HOSTS.platform}`,
      passwordSignIn: true,
      dataApi: true,
      exposedSchemas: ["public"],
      migrations: "supabase/migrations",
      fixture: "supabase/tests/preview/round10_access_fixtures.sql",
      authPersonas: ["org-a", "org-b", "dual-org", "merchant", "guardian", "youth", "outsider", "member-a", "member-b"],
      proofs: ["platform-routes", "platform-signed-access"],
    },
    bossplus: {
      name: "Bossplus Synthetic",
      projectRef: "asnxergxbrnoarnzvoal",
      netlifySiteId: "67ec6e84-6c58-4626-ab47-022d826c1523",
      origin: `https://${PREVIEW_HOSTS.bossplus}`,
      passwordSignIn: false,
      dataApi: false,
      exposedSchemas: [],
      migrations: null,
      fixture: null,
      authPersonas: [],
      proofs: ["bossplus-routes"],
    },
  },
} as const;

type Environment = Readonly<Record<string, string | undefined>>;
type Proof = Readonly<{ script: string; env: Record<string, string> }>;

function required(source: Environment, name: string, pattern = /\S/) {
  const value = source[name];
  assert.ok(value && pattern.test(value), `Invalid or missing ${name}`);
  return value;
}

export function hostedProofs(surface: Surface, source: Environment): readonly Proof[] {
  const prefix = `BOSS_STAGING_${surface.toUpperCase()}_`;
  const project = hostedStaging.projects[surface];
  const platformRef = required(source, "BOSS_STAGING_PLATFORM_PROJECT_REF", /^[a-z0-9]{20}$/);
  const bossplusRef = required(source, "BOSS_STAGING_BOSSPLUS_PROJECT_REF", /^[a-z0-9]{20}$/);
  assert.ok(platformRef !== BOSS_SUPABASE_PROJECT_REF && bossplusRef !== BOSS_SUPABASE_PROJECT_REF,
    "The canonical Supabase project cannot back either preview");
  assert.ok(platformRef !== bossplusRef, "The preview sites require two distinct synthetic project refs");
  assert.ok(platformRef === hostedStaging.projects.platform.projectRef &&
    bossplusRef === hostedStaging.projects.bossplus.projectRef,
    "Both project refs must match their designated staging sites");
  const projectRef = project.projectRef;

  const apiEnv = {
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: surface,
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: projectRef,
    NEXT_PUBLIC_SUPABASE_URL: `https://${projectRef}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: required(source, `${prefix}PUBLISHABLE_KEY`),
  };
  parsePublicEnvironment(apiEnv);

  const otherPrefix = surface === "platform" ? "BOSS_STAGING_BOSSPLUS_" : "BOSS_STAGING_PLATFORM_";
  for (const name of ["OWNER_TOKEN", "VISITOR_COOKIE", "PUBLISHABLE_KEY", "DEPLOY_ID"]) {
    assert.ok(!source[`${prefix}${name}`] || source[`${prefix}${name}`] !== source[`${otherPrefix}${name}`],
      `The preview sites require distinct ${name} values`);
  }

  assert.ok(source[`${prefix}SITE_ID`] === project.netlifySiteId, `Invalid or missing ${prefix}SITE_ID`);
  const visitorCookie = required(source, `${prefix}VISITOR_COOKIE`);
  // Pass only the visitor cookie. A raw browser Cookie header may also contain unrelated sessions.
  assert.ok(/^nf_jwt=[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(visitorCookie),
    "Supply only the Netlify visitor cookie, without a Supabase application session or any other cookies");
  const routes: Proof = {
    script: "scripts/verify-preview-routes.ts",
    env: {
      BOSS_PREVIEW_CHECK_SURFACE: surface,
      BOSS_PREVIEW_CHECK_ORIGIN: project.origin,
      BOSS_PREVIEW_EXPECTED_COMMIT: required(source, "BOSS_STAGING_CANDIDATE_SHA", /^[a-f0-9]{40}$/),
      BOSS_PREVIEW_EXPECTED_DEPLOY: required(source, `${prefix}DEPLOY_ID`, /^[a-f0-9]{24}$/),
      BOSS_PREVIEW_OWNER_TOKEN: required(source, `${prefix}OWNER_TOKEN`, /^[a-zA-Z0-9_-]{43}$/),
      BOSS_PREVIEW_VISITOR_COOKIE: visitorCookie,
    },
  };
  if (surface === "bossplus") return [routes];

  return [routes, {
    script: "scripts/verify-preview-signed-access.ts",
    env: {
      ...apiEnv,
      BOSS_PREVIEW_ORG_A_PASSWORD: required(source, `${prefix}ORG_A_PASSWORD`),
      BOSS_PREVIEW_GUARDIAN_PASSWORD: required(source, `${prefix}GUARDIAN_PASSWORD`),
      BOSS_PREVIEW_MERCHANT_PASSWORD: required(source, `${prefix}MERCHANT_PASSWORD`),
    },
  }];
}

export function runHostedProofs(proofs: readonly Proof[], execute: (proof: Proof) => boolean) {
  for (const proof of proofs) {
    assert.ok(execute(proof), `Hosted proof stopped at ${proof.script}`);
  }
}
