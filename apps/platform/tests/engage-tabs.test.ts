import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EngageTabs, type EngageTabReference } from "../src/components/engage-parity/engage-tabs";

const links = {
  team: "/app/teams/test/engage", messages: "/app/messages", gear: "/app/teams/test/engage/gear",
  files: "#team-files", polls: "#team-polls",
};
const reference: EngageTabReference = {
  reference: "test-only",
  tabs: [
    { destination: "gear", label: "Test A" },
    { destination: "messages", label: "Test B" },
    { destination: "team", label: "Test C" },
    { destination: "files", label: "Test D" },
  ],
};
const render = (config?: EngageTabReference, destinations = links) =>
  renderToStaticMarkup(createElement(EngageTabs, { links: destinations, current: "team", config }));

test("Engage has no default launch tabs, and incomplete references stay hidden", () => {
  assert.equal(render(), "");
  assert.equal(render({ ...reference, reference: "  " }), "");
  assert.equal(render({ ...reference, tabs: reference.tabs.slice(1) }), "");
  assert.equal(render({ ...reference, tabs: [...reference.tabs, reference.tabs[0]] }), "");
});

test("the reference selects the tab set, labels and order with the current destination marked", () => {
  const html = render(reference);
  assert.equal(html.match(/<a /g)?.length, 4);
  assert.match(html, /Test A.*Test B.*aria-current="page".*Test C.*Test D/);
  const changed = render({ ...reference, tabs: [...reference.tabs.slice(1), { destination: "polls", label: "Test E" }] });
  assert.match(changed, /Test B.*Test C.*Test D.*#team-polls.*Test E/);
  assert.doesNotMatch(changed, /Test A|gear/);
});

test("duplicate labels, repeated routes and unavailable destinations cannot enter the navigation", () => {
  assert.equal(render({ ...reference, tabs: [...reference.tabs.slice(1), { destination: "gear", label: " test b " }] }), "");
  for (const gear of ["", "https://outside.invalid", links.team]) assert.equal(render(reference, { ...links, gear }), "");
});
