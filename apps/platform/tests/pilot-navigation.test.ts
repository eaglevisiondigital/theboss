import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import test from "node:test";
import assert from "node:assert/strict";
import { emptyAdminView } from "../src/lib/admin/contracts";
import { PilotNavigation } from "../src/components/pilot-navigation";

const id = "33333333-3333-4333-9333-333333333333";
const admin = { ...emptyAdminView, organizationId: id, person: { id, label: "Test" }, provisioned: true,
  organizations: [{ id, label: "Sample", status: "active", fields: {}, operations: ["organization.update"] }],
  operations: ["organization_membership.add"] };
const draw = (surface: string | undefined, data = admin) => renderToStaticMarkup(createElement(PilotNavigation, { surface, data }));

test("pilot actions are scoped to an active organization and linked Platform account", () => {
  assert.equal(draw(undefined), "");
  assert.equal(draw("bossplus"), "");
  assert.equal(draw("platform", { ...admin, provisioned: false }), "");
  assert.equal(draw("platform", { ...admin, organizationId: "other" }), "");
  assert.equal(draw("platform", { ...admin, organizations: [{...admin.organizations[0], status: "inactive"}] }), "");
  const page = draw("platform");
  for (const route of ["sponsors", "teams/roster", "fan-experience"]) assert.ok(page.includes(`/app/${route}?org=${id}`));
  assert.match(page, /href="\/app\/engage"/);
});

test("team and spectator links do not expose management actions to ordinary members", () => {
  const page = draw("platform", { ...admin, operations: [], organizations: [{...admin.organizations[0], operations: []}] });
  assert.doesNotMatch(page, /sponsors|roster|checkout/i);
  assert.match(page, /Fan Experience/);
});
