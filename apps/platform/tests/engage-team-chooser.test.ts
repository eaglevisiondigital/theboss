import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EngageTeamChooser } from "../src/components/engage-parity/team-chooser";

const owls = { id: "00000000-0000-4000-8000-000000000001", name: "Owls" };
const hawks = { id: "00000000-0000-4000-8000-000000000002", name: "Hawks <Blue>" };
const otherOwls = { id: "00000000-0000-4000-8000-000000000003", name: "Owls" };

test("the Engage chooser stays hidden without multiple authorized team spaces", () => {
  for (const teams of [[], [owls]]) {
    assert.equal(renderToStaticMarkup(createElement(EngageTeamChooser, { teams })), "");
  }
});

test("the Engage chooser links projected team spaces and distinguishes shared team names", () => {
  const html = renderToStaticMarkup(createElement(EngageTeamChooser, { teams: [hawks, owls, otherOwls] }));
  assert.match(html, /<nav[^>]*aria-labelledby="engage-team-chooser-heading"/);
  assert.match(html, /<h2 id="engage-team-chooser-heading">Choose an Engage team<\/h2>/);
  assert.ok(html.includes(`href="/app/teams/${hawks.id}/engage">Hawks &lt;Blue&gt;</a>`));
  assert.ok(html.includes(`href="/app/teams/${owls.id}/engage">Owls (2)</a>`));
  assert.ok(html.includes(`href="/app/teams/${otherOwls.id}/engage">Owls (3)</a>`));
  assert.equal((html.match(/<a /g) ?? []).length, 3);
});

test("the Engage chooser shows operational sports alongside existing authorized team links", () => {
  const html = renderToStaticMarkup(createElement(EngageTeamChooser, { teams: [
    { ...owls, operational_sport: "track_and_field" }, { ...hawks, operational_sport: "swimming" },
    { ...otherOwls, operational_sport: "cheerleading" },
  ] }));
  assert.match(html, new RegExp(`href="/app/teams/${owls.id}/engage">Owls \\(1\\)</a> · Track and Field`));
  assert.match(html, new RegExp(`href="/app/teams/${hawks.id}/engage">Hawks &lt;Blue&gt;</a> · Swimming`));
  assert.match(html, new RegExp(`href="/app/teams/${otherOwls.id}/engage">Owls \\(3\\)</a> · Cheerleading`));
});
