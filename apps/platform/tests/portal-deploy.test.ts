import assert from "node:assert/strict";
import test from "node:test";
import { deployScope } from "../scripts/portal/deploy-scope";
import { initialSnapshot, portal, type Adapter } from "../scripts/portal/app";
import { portalAccess } from "../src/lib/portal/access";
import { initialTools, teamDirectory } from "../src/lib/portal/team-tools";
import { portalPreviewTime } from "../src/lib/portal/fixtures";

const origin = "https://deploy-preview-66--thebossplatform.netlify.app";
const revision = "a".repeat(40);

test("only the exact draft preview metadata can select the isolated portal", () => {
  const env = { NETLIFY: "true", CONTEXT: "deploy-preview", HEAD: "codex/boss-discounts-own-deals",
    SITE_ID: "cf09c44d-f28b-45aa-8a18-e4fa81e2008f", DEPLOY_ID: "a".repeat(24), REVIEW_ID: "66",
    COMMIT_REF: revision, DEPLOY_PRIME_URL: origin };
  assert.equal(deployScope(env, revision).origin, origin);
  for (const change of [{ CONTEXT: "production" }, { CONTEXT: "branch-deploy" }, { HEAD: "main" },
    { HEAD: "codex/boss-portal-structure" },
    { REVIEW_ID: "65", DEPLOY_PRIME_URL: "https://deploy-preview-65--thebossplatform.netlify.app" },
    { SITE_ID: "another" }, { DEPLOY_PRIME_URL: "https://thebossplatform.netlify.app" }, { REVIEW_ID: "77" },
    { REVIEW_ID: "77", DEPLOY_PRIME_URL: "https://deploy-preview-77--thebossplatform.netlify.app" },
    { COMMIT_REF: "b".repeat(40) }, { NETLIFY: "" }, { DEPLOY_ID: "" }]) {
    assert.throws(() => deployScope({ ...env, ...change }, revision));
  }
});

test("inactive team tags hide the fundraiser section without affecting balances", () => {
  const tools = initialTools();
  for (const item of tools.drives) item.active = false;
  const directory = teamDirectory(tools);
  const actor = portalAccess(directory, "parent", new Date(portalPreviewTime))!;
  assert.equal(actor.sections.includes("Fundraising"), false);
  assert.ok(actor.sections.includes("My Funds"));
});

test("preview rejects an unrelated host before loading data, stale writes, and minor board access", async () => {
  const state = initialSnapshot();
  const cookie = "x".repeat(32);
  state.sessions[cookie] = { person: "kid", expires: Date.now() + 10000 };
  let reads = 0;
  const store: Adapter = { origin, revision, verify: () => false, asset: () => undefined,
    async upload() { throw Error("no file"); }, async download() { return null; },
    async load() { reads++; return { state: structuredClone(state), save: async () => false }; } };
  const headers = { Cookie: "bossPortal=" + cookie, origin };
  assert.equal((await portal(new Request("https://thebossplatform.netlify.app/", {headers}), store)).status,421);
  assert.equal(reads,0);
  assert.equal((await portal(new Request(origin + "/?view=board", {headers}), store)).status,403);
  assert.equal((await portal(new Request(origin + "/", {headers,method:"POST",body:new URLSearchParams({action:"logout"})}),store)).status,409);
  assert.equal(state.sessions[cookie].person,"kid");
});
