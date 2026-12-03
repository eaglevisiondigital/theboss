import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PartnerDiscovery } from "../src/components/partners/discovery";
import { projectPartnerLibrary, readPartnerSave } from "../src/lib/partners/customer-library";

const history = [{ category: "travel" as const, saved_at: "2026-12-02T10:00:00Z", saved: true }];

test("Partner private library validates and projects only finite category history", () => {
  assert.deepEqual(projectPartnerLibrary({ saved_history: [{ ...history[0], person_id: "private" }] }), history);
  assert.equal(projectPartnerLibrary({ saved_history: [history[0], history[0]] }), null);
  assert.equal(projectPartnerLibrary({ saved_history: [{ ...history[0], category: "provider-only" }] }), null);
  assert.equal(projectPartnerLibrary({ saved_history: [{ ...history[0], saved_at: "invalid" }] }), null);
});

test("Partner category favorite input accepts one boolean state and one listed category", () => {
  const form = new FormData();
  form.set("category", "gift_card");
  form.set("saved", "false");
  assert.deepEqual(readPartnerSave(form), { category: "gift_card", saved: false });
  form.append("saved", "true");
  assert.equal(readPartnerSave(form), null);
  form.set("saved", "true");
  form.set("category", "constructor");
  assert.equal(readPartnerSave(form), null);
});

test("Partner discovery offers signed category preferences and an honest saved-history view", () => {
  const html = renderToStaticMarkup(createElement(PartnerDiscovery, {
    library: history,
    saveAction: async () => "",
  }));
  assert.match(html, /Remove favorite/);
  assert.match(html, /aria-label="Saved history"/);
  assert.match(html, /Travel benefits · Favorite/);
  assert.match(html, /No approved partner benefits are currently available/);
  const unavailable = renderToStaticMarkup(createElement(PartnerDiscovery, { library: null }));
  assert.match(unavailable, /favorites are temporarily unavailable/);
  assert.doesNotMatch(unavailable, /Remove favorite|Save favorite/);
});
