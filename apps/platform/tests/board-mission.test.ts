import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MissionIntake, MissionPage } from "../src/components/back-office/missions";
import { missionLimits, parseMission } from "../src/lib/back-office/mission";

const today = "2026-12-28";
const session = { name: "TEST account", csrf: "test-token" };
const fields = {
  type: "missions-trip", action: "mission-create", csrf: session.csrf,
  name: "  Library & school project  ", individual: "Sam T.", destination: "Costa Rica",
  why: "I am helping a school open a library.\r\nWe will bring new books.",
  purpose: "Books and library supplies", endsOn: "2027-02-12",
  goal: "232.50", start: "15.50", increment: "15.5", tileCount: "5", holdMinutes: "9",
  agreement: "PRIVATE-REFERENCE", platformPercent: "4.17", processingPercent: "2.93",
};

function submission(overrides: Record<string, string> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...fields, ...overrides })) form.set(key, value);
  return form;
}

test("missions intake returns just the supporter projection and exact board units", () => {
  assert.deepEqual(parseMission(submission(), today), {
    type: "missions-trip", name: "Library & school project", individual: "Sam T.", destination: "Costa Rica",
    why: "I am helping a school open a library.\nWe will bring new books.",
    purpose: fields.purpose, endsOn: fields.endsOn, goalCents: 23250, startCents: 1550,
    incrementCents: 1550, tileCount: 5, holdSeconds: 540,
  });
});

test("intake rejects alternate types, authority, personal cash, uploads, duplicates and route overrides", () => {
  for (const [key, value] of Object.entries({
    type: "camp", action: "save", organizationId: "other", owner: "someone", personalCash: "true",
    payoutRoute: "parent_boss_bucks_then_organization", approved: "true", youtube: "sample", roster: "none",
  })) assert.throws(() => parseMission(submission({ [key]: value }), today), Error, key);
  const file = submission();
  file.set("why", new Blob(["test"]), "file.txt");
  assert.throws(() => parseMission(file, today));
  for (const key of Object.keys(fields)) {
    const duplicate = submission();
    duplicate.append(key, "duplicate");
    assert.throws(() => parseMission(duplicate, today), Error, key);
  }
});

test("public fields require bounded plain text, without contact details, links or control characters", () => {
  for (const [key, max] of Object.entries(missionLimits)) {
    for (const value of [" ", "a".repeat(max + 1), "A\u0000B", "A\u202eB", "A\u2014B", "<b>Sam</b>",
      "Benefit Hub", "sam@example.test", "(555) 555-0123", "https://example.test", "example.test/contact"]) {
      assert.throws(() => parseMission(submission({ [key]: value }), today), Error, key);
    }
  }
});

test("the UTC end date includes today and day 365, rejecting impossible or stale dates", () => {
  for (const endsOn of [today, "2027-12-28"]) {
    assert.equal(parseMission(submission({ endsOn }), today).endsOn, endsOn);
  }
  for (const endsOn of ["", "12/28/2026", "2026-12-27", "2027-02-29", "2027-12-29", today + "T00:00:00Z"]) {
    assert.throws(() => parseMission(submission({ endsOn }), today));
  }
  assert.throws(() => parseMission(submission(), "bad-clock"));
});

test("Money Board holds are whole minutes from eight to ten and boards contain one to fifty tiles", () => {
  assert.equal(parseMission(submission({ holdMinutes: "8", tileCount: "1" }), today).holdSeconds, 480);
  assert.equal(parseMission(submission({ holdMinutes: "10", tileCount: "50" }), today).holdSeconds, 600);
  for (const tileCount of ["", "0", "2.5", "51", "1e1"]) assert.throws(() => parseMission(submission({ tileCount }), today));
  for (const holdMinutes of ["", "7", "8.5", "11", "600"]) assert.throws(() => parseMission(submission({ holdMinutes }), today));
});

test("reject sub-dollar amounts, malformed amounts and boards above the grouped cart ceiling", () => {
  for (const key of ["goal", "start", "increment"]) {
    for (const value of ["", "0.99", "-2", "1.001", "1e4", "1,000", "100000000.01", "Infinity"]) {
      assert.throws(() => parseMission(submission({ [key]: value }), today), Error, key);
    }
  }
  const limits = { start: "4999999.50", increment: "1", tileCount: "2" };
  assert.equal(parseMission(submission(limits), today).startCents, 499999950);
  assert.throws(() => parseMission(submission({ ...limits, increment: "1.01" }), today), /board total/);
});

test("coordinator page uses a protected form, explicit type, fundraiser links and no preset rates", () => {
  const id = "a20dfb89-f8c9-4d4b-aa57-bd9931ade31b";
  const html = renderToStaticMarkup(createElement(MissionIntake, {
    ...session, items: [{ id, name: fields.name }], error: "Check the agreement.",
  }));
  assert.ok(html.includes('href="/missions/' + id + '"'));
  assert.match(html, /role="alert">Check the agreement\./);
  const form = html.slice(html.indexOf("<main"));
  assert.match(form, /<form(?=[^>]*method="post")(?=[^>]*action="\/")/);
  assert.match(form, /name="action" value="mission-create"/);
  assert.match(form, /name="csrf" value="test-token"/);
  assert.match(form, /name="type" value="missions-trip"/);
  for (const key of Object.keys(fields)) assert.ok(html.includes('name="' + key + '"'), key);
  for (const key of ["processingPercent", "platformPercent"]) {
    const input = html.match(new RegExp('<input[^>]*name="' + key + '"[^>]*>'))![0];
    assert.match(input, /required/);
    assert.doesNotMatch(input, /value=|placeholder=/);
  }
  assert.doesNotMatch(html, /name="(?:organizationId|payoutRoute|personalCash)"|type="file"|\u2014/);
});

test("finished fundraiser displays the story, designated purpose, sponsor, goal and supplied board only", () => {
  const mission = { ...parseMission(submission(), today), agreement: fields.agreement, platformPercent: fields.platformPercent };
  const html = renderToStaticMarkup(createElement(MissionPage, {
    ...session, mission, children: createElement("h2", {}, "Money Board"),
  }));
  for (const fragment of ["Library &amp; school project", fields.individual, fields.destination, "bring new books",
    fields.purpose, "Lake District", "No personal cash", "<sup>$</sup>232.50", "February 12, 2027", '<div id="mission-board"><h2>Money Board</h2>']) {
    assert.ok(html.includes(fragment), fragment);
  }
  assert.doesNotMatch(html, /PRIVATE-REFERENCE|4\.17|2\.93|mission-create|platformPercent|https?:|\u2014/);
});
