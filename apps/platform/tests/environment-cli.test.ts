import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { PUBLIC_ENVIRONMENT_FIXTURE } from "./fixtures";

const platformDirectory = process.cwd();
const platformRequire = createRequire(join(platformDirectory, "package.json"));
const tsxLoader = platformRequire.resolve("tsx");
const checkEnvironmentScript = resolve(platformDirectory, "scripts/check-env.ts");
const validConfiguration = `NEXT_PUBLIC_SUPABASE_URL=${PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_URL}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}\nBOSS_PLATFORM_ORIGIN=https://platform.boss.invalid\n`;
const invalidConfiguration = "NEXT_PUBLIC_SUPABASE_URL=https://other-project.supabase.co\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=replace_with_canonical_publishable_key\n";

function runCheck(files: Record<string, string>, extraEnvironment: Record<string, string> = {}) {
  const directory = mkdtempSync(join(tmpdir(), "boss-env-cli-"));
  try {
    for (const [name, contents] of Object.entries(files)) writeFileSync(join(directory, name), contents);
    const environment = { ...process.env };
    for (const name of Object.keys(environment)) {
      if (name.startsWith("NEXT_PUBLIC_") || name.startsWith("__NEXT_") ||
        ["BOSS_PLATFORM_ORIGIN", "NODE_ENV", "npm_lifecycle_event", "NETLIFY", "SITE_ID", "BRANCH", "CONTEXT", "DEPLOY_PRIME_URL"].includes(name)) {
        delete environment[name];
      }
    }
    return spawnSync(process.execPath, ["--import", tsxLoader, checkEnvironmentScript], {
      cwd: directory,
      env: { ...environment, ...extraEnvironment },
      encoding: "utf8",
      timeout: 10_000,
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const candidate = {
  ...PUBLIC_ENVIRONMENT_FIXTURE,
  NODE_ENV: "production",
  NETLIFY: "true",
  SITE_ID: "cf09c44d-f28b-45aa-8a18-e4fa81e2008f",
  CONTEXT: "branch-deploy",
  BRANCH: "codex/boss-round3-candidate",
  DEPLOY_PRIME_URL: "https://codex-boss-round3-candidate--thebossplatform.netlify.app",
  NEXT_PUBLIC_SUPABASE_URL: "https://cfgezlchrknnmpluipjj.supabase.co",
};

test("only the identified Round 3 branch can select Platform Synthetic without explicit preview settings", () => {
  const result = runCheck({}, candidate);
  assert.equal(result.status, 0, result.stderr);
  for (const [name, value] of Object.entries({
    NETLIFY: "false",
    SITE_ID: "other-site",
    CONTEXT: "production",
    BRANCH: "main",
    DEPLOY_PRIME_URL: "https://thebossplatform.netlify.app",
    NEXT_PUBLIC_SUPABASE_URL: PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "bossplus",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: "aaaaaaaaaaaaaaaaaaaa",
  })) {
    const invalid = runCheck({}, { ...candidate, BOSS_PLATFORM_ORIGIN: candidate.DEPLOY_PRIME_URL, [name]: value });
    assert.equal(invalid.status, 1, name);
    assert.match(invalid.stderr, /Platform configuration is invalid/);
  }
});

test("Platform production requires the canonical project even with staging selectors", () => {
  const production = {
    ...candidate,
    CONTEXT: "production",
    BRANCH: "main",
    DEPLOY_PRIME_URL: "https://thebossplatform.netlify.app",
    BOSS_PLATFORM_ORIGIN: "https://thebossplatform.netlify.app",
  };
  const canonical = runCheck({}, { ...production, NEXT_PUBLIC_SUPABASE_URL: PUBLIC_ENVIRONMENT_FIXTURE.NEXT_PUBLIC_SUPABASE_URL });
  assert.equal(canonical.status, 0, canonical.stderr);
  const staging = runCheck({}, production);
  assert.equal(staging.status, 1);
  assert.match(staging.stderr, /canonical Boss project/);
  const override = runCheck({}, {
    ...production,
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: "cfgezlchrknnmpluipjj",
  });
  assert.equal(override.status, 1);
  assert.match(override.stderr, /canonical Boss project/);
});

test("exact environment CLI selects development files for dev when NODE_ENV is unset", () => {
  const result = runCheck({ ".env.development": validConfiguration, ".env.production": invalidConfiguration }, { npm_lifecycle_event: "dev" });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /environment validation passed/);
});

test("exact environment CLI selects production files for build, start and standalone checks", () => {
  for (const lifecycle of ["build", "start", undefined]) {
    const result = runCheck(
      { ".env.development": invalidConfiguration, ".env.production": validConfiguration },
      lifecycle ? { npm_lifecycle_event: lifecycle } : {},
    );
    assert.equal(result.error, undefined);
    assert.equal(result.status, 0, result.stderr);
  }
});

test("invalid production configuration cannot pass because development files are valid", () => {
  const result = runCheck({ ".env.development": validConfiguration, ".env.production": invalidConfiguration }, { npm_lifecycle_event: "build" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /NEXT_PUBLIC_SUPABASE_URL/);
  assert.doesNotMatch(result.stderr, /other-project|replace_with_canonical_publishable_key|TypeError/);
});

test("explicit NODE_ENV follows Next command-phase and test-mode loading rules", () => {
  const build = runCheck(
    { ".env.development": invalidConfiguration, ".env.production": validConfiguration },
    { NODE_ENV: "development", npm_lifecycle_event: "build" },
  );
  assert.equal(build.status, 0, build.stderr);
  const development = runCheck(
    { ".env.development": validConfiguration, ".env.production": invalidConfiguration },
    { NODE_ENV: "production", npm_lifecycle_event: "dev" },
  );
  assert.equal(development.status, 0, development.stderr);
  const testing = runCheck(
    { ".env.test": validConfiguration, ".env.local": invalidConfiguration, ".env.production": invalidConfiguration },
    { NODE_ENV: "test", npm_lifecycle_event: "build" },
  );
  assert.equal(testing.status, 0, testing.stderr);
  const invalidMode = runCheck({ ".env.production": validConfiguration }, { NODE_ENV: "invalid-runtime" });
  assert.equal(invalidMode.status, 1);
  assert.match(invalidMode.stderr, /NODE_ENV/);
});
