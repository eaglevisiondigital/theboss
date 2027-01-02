import test from "node:test";
import assert from "node:assert/strict";
import { cents, giftPreview } from "../src/lib/fundraising/test-gift";
import { reviewAccess, stagingProject } from "../src/lib/portal-review";

test("USD gift limits and exact cents", () => {
  for (const value of ["0","-1","1e2","01","1.002","10000.01","NaN"," 3","3."]) assert.equal(cents(value),null);
  assert.deepEqual(["0.01","1.2","12.75","10000"].map(cents),[1,120,1275,1000000]);
});
test("default environment cannot enable test donations", () => {
  delete process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  assert.equal(giftPreview(),false);
});

test("J053 allows only the signed gift page and record method on the pinned PR 100 review", t => {
  const saved = process.env;
  t.after(() => { process.env = saved; });
  const origin = "https://deploy-preview-100--thebossplatform.netlify.app";
  const pins = {
    BOSS_NINE_REVIEW: "true",
    BOSS_PORTAL_REVIEW_ORIGIN: origin,
    BOSS_PLATFORM_ORIGIN: origin,
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: stagingProject,
    NEXT_PUBLIC_SUPABASE_URL: "https://" + stagingProject + ".supabase.co",
  };
  process.env = { ...saved, ...pins };
  const page = "/fundraise/test-donation";
  const record = page + "/record";
  assert.ok(giftPreview());
  assert.ok(reviewAccess(page, "GET"));
  assert.ok(reviewAccess(record, "POST"));
  assert.equal(reviewAccess(page, "GET", false), false);
  assert.equal(reviewAccess(record, "POST", false), false);
  for (const method of ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]) {
    assert.equal(reviewAccess(page, method), method === "GET");
    assert.equal(reviewAccess(record, method), method === "POST");
    for (const path of [page + "/", record + "/extra", page + "/checkout", "/fundraise/record"]) {
      assert.equal(reviewAccess(path, method), false);
    }
  }
  for (const [key, value] of Object.entries(pins)) {
    process.env[key] = "wrong";
    assert.equal(giftPreview(), false, key);
    assert.equal(reviewAccess(page, "GET"), false, key);
    assert.equal(reviewAccess(record, "POST"), false, key);
    process.env[key] = value;
  }
  process.env.BOSS_PORTAL_REVIEW_ORIGIN = "https://deploy-preview-73--thebossplatform.netlify.app";
  process.env.BOSS_PLATFORM_ORIGIN = process.env.BOSS_PORTAL_REVIEW_ORIGIN;
  assert.equal(giftPreview(), false);
  assert.equal(reviewAccess(page, "GET"), false);
  assert.equal(reviewAccess(record, "POST"), false);
  // Preserve #126's separate, non-portal synthetic preview.
  delete process.env.BOSS_PORTAL_REVIEW_ORIGIN;
  assert.ok(giftPreview());
  assert.equal(reviewAccess(record, "POST"), false);
});
