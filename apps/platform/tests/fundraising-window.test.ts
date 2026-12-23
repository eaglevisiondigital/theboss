import assert from "node:assert/strict";
import { test } from "node:test";
import { currentCampaignLinks, type Campaign } from "../src/lib/fundraising/contracts";

const path = "a".repeat(48);
const board = { public_path: path, status: "published", visibility: "public" };
const fixture = {
  status: "active", public_path: path, boards: [board],
  starts_at: "2026-12-01T00:00:00Z", ends_at: "2026-12-21T00:00:00Z",
  fundraisers: [{ status: "active", can_share: true, path, board: null }],
} as Campaign;

test("the public window applies even when a signed read still returns active shares after expiry", () => {
  for (const now of [Date.parse(fixture.starts_at) - 1, Date.parse(fixture.ends_at)]) {
    for (const mode of ["family", "organization"] as const) {
      const closed = currentCampaignLinks(fixture, mode, now);
      assert.equal(closed.public_path, null);
      assert.equal(closed.boards[0].public_path, undefined);
      assert.equal(closed.fundraisers[0].can_share, false);
    }
  }
});

test("a current family share does not depend on access to the organization link", () => {
  const at = Date.parse(fixture.starts_at);
  const family = currentCampaignLinks({ ...fixture, public_path: null }, "family", at);
  assert.equal(family.fundraisers[0].can_share, true);
  assert.equal(family.public_path, null);
  const org = currentCampaignLinks(fixture, "organization", at);
  assert.equal(org.boards[0].public_path, path);
  assert.equal(org.public_path, path);
  const restricted = currentCampaignLinks({
    ...fixture, fundraisers: [{ ...fixture.fundraisers[0], can_share: false }],
    boards: [{ ...fixture.boards[0], visibility: "private" }],
  }, "organization", at);
  assert.equal(restricted.fundraisers[0].can_share, false);
  assert.equal(restricted.boards[0].public_path, undefined);
});
