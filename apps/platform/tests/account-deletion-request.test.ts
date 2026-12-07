import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DeletionRequestPanel } from "../src/components/account/deletion-request";
import { decodeDeletionRequest, deletionCommand, deletionRequestPath, type DeletionRequest } from "../src/lib/account/deletion-request";

const id = "00000000-0000-4000-8000-000000000007";
const pending: DeletionRequest = { id, status: "requested", requested_at: "2026-12-02T00:00:00Z" };

test("the shared intake requires confirmation and has no account or app selection", () => {
  assert.deepEqual(deletionCommand(new URLSearchParams("action=request&confirm=yes")), { p_action: "request" });
  for (const input of ["action=request", "action=request&confirm=no", "action=request&confirm=yes&account=" + id,
    "action=request&confirm=yes&app=engage", "action=request&action=request", "action=execute&confirm=yes"]) {
    assert.equal(deletionCommand(new URLSearchParams(input)), null);
  }
});

test("a withdrawal targets one request and rejects invalid or extra fields", () => {
  assert.deepEqual(deletionCommand(new URLSearchParams({ action: "withdraw", request: id })),
    { p_action: "withdraw", p_request: id });
  for (const input of ["action=withdraw", "action=withdraw&request=other", `action=withdraw&request=${id}&request=${id}`]) {
    assert.equal(deletionCommand(new URLSearchParams(input)), null);
  }
});

test("the request decoder projects only lifecycle fields and fails closed on an invalid state", () => {
  assert.deepEqual(decodeDeletionRequest({ request: null }), { request: null });
  assert.deepEqual(decodeDeletionRequest({ request: { ...pending, account_id: id } }), { request: pending });
  assert.equal(decodeDeletionRequest({ request: { ...pending, status: "completed" } }), null);
  assert.equal(decodeDeletionRequest({ request: { ...pending, requested_at: "invalid" } }), null);
});

test("intake and withdrawal share one endpoint and display current lifecycle state", () => {
  const form = (request: DeletionRequest | null, unavailable = false) => renderToStaticMarkup(
    createElement(DeletionRequestPanel, { request, unavailable, invalid: false }),
  );
  assert.ok(form(null).includes(`action="${deletionRequestPath}/update"`));
  assert.match(form(null), /type="checkbox"[^>]*required/);
  assert.match(form(pending), /Your request is pending/);
  assert.match(form(pending), /Withdraw request/);
  assert.doesNotMatch(form(pending), /Submit request/);
  assert.match(form({ ...pending, status: "withdrawn" }), /You withdrew your last request/);
  assert.doesNotMatch(form(pending, true), /<form/);
});
