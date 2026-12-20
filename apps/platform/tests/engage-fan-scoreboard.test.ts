import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FanScoreboard } from "../src/components/games/fan-scoreboard";
import { fanPolicy, fanScores, type FanFrame, type FanPolicy } from "../src/lib/games/fan-scoreboard";

const organizationId = crypto.randomUUID();
const publisherId = crypto.randomUUID();
const gameId = crypto.randomUUID();
const eventId = crypto.randomUUID();
const policy: FanPolicy = {
  enabled: true, decisionRef: "test-only", organizationId, audience: "anonymous",
  publisherId, disclosure: "score_only",
};
const game = {
  id: gameId, event_id: eventId, organization_id: organizationId, visibility: "public",
  publication_state: "published", status: "live" as const,
  primary: { team_id: crypto.randomUUID(), label: "private team", score: 2, final_score: 4 },
  opponent: { team_id: null, label: "private opponent", score: 1, final_score: 3 },
  roster: ["private athlete"], venue_label: "private venue",
};
const calendar = { eventId, organizationId, published: true, visibility: "public" };
const release = {
  decisionRef: "test-only", gameId, organizationId, publisherId, current: true,
  labels: { primary: "Owls", opponent: "Hawks" },
};
const frame: FanFrame = { game, calendar, release, publicGameCenter: true };
const render = (frame: FanFrame, policy?: FanPolicy) => renderToStaticMarkup(createElement(FanScoreboard, { frame, policy }));

test("public delivery is disabled and none of the three decisions has a default", () => {
  assert.ok(Object.isFrozen(fanPolicy));
  assert.equal(render(frame), "");
  assert.equal(render(frame, { ...fanPolicy, enabled: true }), "");
  for (const missing of [{ enabled: false }, { audience: null }, { publisherId: null }, { disclosure: null },
    { decisionRef: null }, { organizationId: null }]) {
    assert.equal(render(frame, { ...policy, ...missing }), "");
  }
});

test("ordinary staff publication cannot replace a current, scoped fan release", () => {
  for (const invalid of [null, { ...release, current: false }, { ...release, gameId: eventId },
    { ...release, publisherId: gameId }, { ...release, decisionRef: "older" }, { ...release, organizationId: eventId }]) {
    assert.equal(fanScores({ ...frame, release: invalid }, policy), null);
  }
});

test("the calendar, game visibility, public module and live status each constrain the surface", () => {
  for (const invalid of [
    { publicGameCenter: false }, { calendar: { ...calendar, eventId: gameId } },
    { calendar: { ...calendar, published: false } }, { calendar: { ...calendar, visibility: "authenticated" } },
    { game: { ...game, publication_state: "unpublished" } }, { game: { ...game, visibility: "private" } },
    { game: { ...game, status: "canceled" as const } },
  ]) assert.equal(render({ ...frame, ...invalid }, policy), "");
});

test("signed fan mode checks the viewer for this game and organization on each frame", () => {
  const signed = { ...policy, audience: "signed_fans" as const };
  const restricted = { ...frame, calendar: { ...calendar, visibility: "authenticated" } };
  const signedFan = { current: true, gameId, organizationId };
  assert.equal(render(restricted, signed), "");
  assert.match(render({ ...restricted, signedFan }, signed), /Scoreboard/);
  for (const invalid of [{ current: false }, { gameId: eventId }, { organizationId: eventId }]) {
    assert.equal(render({ ...restricted, signedFan: { ...signedFan, ...invalid } }, signed), "");
  }
});

test("a read-only score frame never carries private game data and updates to the official final", () => {
  const html = render(frame, policy);
  assert.match(html, /Side 1.*<dd>2<\/dd>.*Side 2.*<dd>1<\/dd>/);
  assert.doesNotMatch(html, /private|Owls|Hawks|button|form|href|input/);
  const final = { ...game, status: "final" as const };
  assert.match(render({ ...frame, game: final }, policy), /<dd>4<\/dd>.*<dd>3<\/dd>/);
  assert.equal(render({ ...frame, game: { ...final, primary: { ...game.primary, final_score: null } } }, policy), "");
  assert.equal(render({ ...frame, game: { ...game, primary: { ...game.primary, score: -1 } } }, policy), "");
});

test("optional reviewed team labels never fall back to labels on a private game", () => {
  const labels = { ...policy, disclosure: "score_and_reviewed_labels" as const };
  assert.match(render(frame, labels), /Owls.*Hawks/);
  assert.equal(render({ ...frame, release: { ...release, labels: undefined } }, labels), "");
});
