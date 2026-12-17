import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FanExperience, parseFanSelection } from "../src/components/games/fan-experience";
import { projectGameData } from "../src/lib/games/input";
import type { GameData } from "../src/lib/games/contracts";

const org = "00000000-0000-4000-8000-000000000001";
const game = "00000000-0000-4000-8000-000000000002";
const event = "00000000-0000-4000-8000-000000000003";
const params = { org, from: "2026-12-01", to: "2026-12-31" };
const row = {
  id: game, organization_id: org, event_id: event, occurrence_key: "2026-12-04T18:00:00",
  version: 2, status: "final", start_at: "2026-12-05T00:00:00Z", end_at: "2026-12-05T01:00:00Z",
  timezone: "America/Chicago", sport_key: "basketball", sport_label: "Basketball", venue_label: "West Court",
  primary: { team_id: org, label: "Wildcats", score: 0, final_score: 14 },
  opponent: { label: "Hornets", score: 0, final_score: 17 }, home_away: "away",
  publication_state: "published", visibility: "authenticated", title: "Private title",
  capabilities: { operate: true, manage: true, view_roster: true },
  roster: [{ id: event, person_id: org, participant_id: org, team_id: org, display_name: "Private player" }],
};
const data = projectGameData({
  navigation_available: true, organization_id: org, organizations: [{ id: org, label: "Org A" }],
  features: { game_center: true }, games: [row],
}, parseFanSelection(params)!.query!)!;
const render = (input: Record<string, string>, result?: GameData) =>
  renderToStaticMarkup(createElement(FanExperience, { selection: parseFanSelection(input)!, data: result }));

test("fan schedule, matchup and return links preserve scope and local event time without private details", () => {
  const list = render(params, data);
  assert.match(list, /Hornets vs Wildcats · 17 to 14/);
  assert.match(list, new RegExp(`from=2026-12-01&amp;to=2026-12-31&amp;org=${org}&amp;game=${game}`));
  const detail = render({ ...params, game }, data);
  assert.match(detail, /Dec 4, 2026, 6:00 PM/);
  assert.match(detail, new RegExp(`/app/calendar\\?org=${org}&amp;event=${event}`));
  assert.match(detail, new RegExp(`from=2026-12-01&amp;to=2026-12-31&amp;org=${org}"`));
  assert.equal(data.games[0].roster[0].display_name, "Private player");
  assert.doesNotMatch(list + detail, /Private title|Private player|Roster|Finalize|Game controls|Attendance|mutate|\/app\/games/);
});

test("fan detail rejects hidden, unpublished, disabled, mismatched and unavailable games without sample fallback", () => {
  for (const result of [
    { ...data, restricted: true }, { ...data, unavailable: true }, { ...data, organization_id: event },
    { ...data, navigation_available: false }, { ...data, features: { game_center: false } },
    ...[{ publication_state: "unpublished" }, { visibility: "private" }, { visibility: "public" }, { organization_id: event }]
      .map(change => ({ ...data, games: [{ ...data.games[0], ...change }] })),
  ]) {
    for (const input of [params, { ...params, game }]) {
      assert.doesNotMatch(render(input, result), /Hornets|West Court|Falcons|Comets|View game|calendar event/);
    }
  }
  const published = { ...data, features: { game_center: true, public_game_center: true },
    games: [{ ...data.games[0], visibility: "public", status: "scheduled" as const }] };
  const list = render(params, published);
  assert.match(list, /Hornets vs Wildcats/);
  assert.doesNotMatch(list, /17 to 14|0 to 0/);
});

test("only explicit sample selections show examples, with an independent read-only journey", () => {
  const list = render({ sample: "1" });
  assert.match(list, /fictional teams/);
  assert.match(list, /sample=1&amp;game=opener/);
  const detail = render({ sample: "1", game: "opener" });
  assert.match(detail, /Falcons vs Comets · 3 to 2/);
  assert.match(detail, /sample=1">Back to schedule/);
  assert.doesNotMatch(detail, /\/app\/calendar|\/app\/games|<form/);
});

test("fan queries cannot request private detail, override scope or combine examples with account games", () => {
  assert.deepEqual(parseFanSelection({ ...params, game })?.query, {
    view: "all", organization_id: org, from: "2026-12-01T00:00:00.000Z", to: "2027-01-01T00:00:00.000Z",
  });
  for (const input of [{ org: [org, org] }, { game: [game] }, { game: "opener" }, { sample: "1", game },
    { sample: "1", org }, { view: "all" }, { child: org }, { ...params, to: "2027-12-01" }, { from: "bad" }]) {
    assert.equal(parseFanSelection(input), null);
  }
});
