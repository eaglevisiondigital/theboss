// Exercise real app projections and server markup using only the disposable
// PostgreSQL results from engage_render.sql. No browser or network is involved.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { AttendanceConsole } from "../src/components/attendance/console";
import { CalendarConsole } from "../src/components/calendar/console";
import { CommunicationsConsole } from "../src/components/communications/console";
import { FamilyMessages } from "../src/components/family-hub/messages";
import { HouseholdCalendar } from "../src/components/family-hub/household-calendar";
import { GameConsole } from "../src/components/games/console";
import { VolunteerConsole } from "../src/components/volunteers/console";
import { parseAttendanceQuery, projectAttendanceData } from "../src/lib/attendance/input";
import { projectCalendarData } from "../src/lib/calendar/input";
import { parseSelection } from "../src/lib/calendar/temporal";
import { parseCommunicationQuery, projectCommunicationData } from "../src/lib/communications/input";
import type { TeamRoom } from "../src/lib/engage-parity/contracts";
import { eventLinks, teamLinks } from "../src/lib/engage-parity/team-links";
import type { FamilyHubData } from "../src/lib/family-hub/input";
import type { GameData } from "../src/lib/games/contracts";
import { projectGameData } from "../src/lib/games/input";
import { parseVolunteerQuery, projectVolunteerData } from "../src/lib/volunteers/input";

// The Node renderer needs no stylesheet loader for the client component.
const load = createRequire(import.meta.url);
load.extensions[".css"] = () => {};
const { TeamWorkspace } = load("../src/components/engage-parity/team-workspace") as typeof import("../src/components/engage-parity/team-workspace");

const router: AppRouterInstance = {
  back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {}, bfcacheId: "engage-pilot",
};
const url = (path: string) => new URL(path, "https://engage.example.invalid");
const params = (path: string) => Object.fromEntries(url(path).searchParams);
function render(path: string, content: ReactElement) {
  const { pathname, searchParams } = url(path);
  return renderToStaticMarkup(h(PathnameContext.Provider, { value: pathname },
    h(SearchParamsContext.Provider, { value: searchParams },
      h(AppRouterContext.Provider, { value: router }, content))));
}

assert.ok(process.argv[2], "Provide the local pilot JSON file");
const snapshot: {
  room: TeamRoom; family: FamilyHubData; scorer: GameData; guardian: GameData;
  calendar: unknown; parent_inbox: unknown; inbox: unknown; attendance: unknown; volunteers: unknown;
} = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { room, family } = snapshot;
const practice = room.events.find(event => event.title === "Calvary open practice");
assert.ok(practice);
const { messages } = teamLinks(room);
const links = eventLinks(room, practice);
assert.ok(links.volunteers);
const workspace = render("/app/teams/" + room.team.id + "/engage", h(TeamWorkspace, {
  room, now: Date.parse(practice.start_at), files: [], forecasts: {}, pushPublicKey: null, watchLive: null,
}));
for (const href of [messages, links.calendar, links.attendance, links.volunteers]) {
  assert.ok(workspace.includes('href="' + href.replaceAll("&", "&amp;") + '"'));
}
console.log("PASS team room links to messages, calendar, attendance and shifts");

const inbox = projectCommunicationData(snapshot.inbox);
assert.ok(inbox?.detail);
const parentMessages = projectCommunicationData(snapshot.parent_inbox);
assert.ok(parentMessages);
const parentInbox = render("/app/families", h(FamilyMessages, { data: parentMessages }));
for (const item of ["Practice updates", "Practice helpers", "thread=" + inbox.detail.thread.id]) {
  assert.ok(parentInbox.includes(item));
}
assert.doesNotMatch(parentInbox, /Yes, I can help/);
console.log("PASS parent inbox links to both threads without copying message bodies");

const thread = parseCommunicationQuery({ ...params(messages), thread: inbox.detail.thread.id }, "messages");
assert.ok(thread);
const conversation = render(messages, h(CommunicationsConsole, { data: inbox, query: thread }));
for (const text of ["Practice updates", "Practice helpers", "Can you help with check-in?", "Yes, I can help.", "Send a message"]) {
  assert.ok(conversation.includes(text));
}
console.log("PASS team and group messages render with the guardian reply and send control");

const selection = parseSelection(params(links.calendar));
const calendar = projectCalendarData(snapshot.calendar);
assert.ok(calendar && !selection.invalid);
assert.match(render(links.calendar, h(CalendarConsole, {
  data: calendar, selection, initialEventId: practice.event_id,
})), /Calvary open practice/);
console.log("PASS team calendar shows the practice");

const rsvp = parseAttendanceQuery(params(links.attendance));
assert.ok(rsvp);
const attendance = projectAttendanceData(snapshot.attendance, rsvp);
assert.ok(attendance);
const response = render(links.attendance, h(AttendanceConsole, { data: attendance, query: rsvp }));
assert.match(response, /Calvary open practice/);
assert.match(response, /Attending/);
console.log("PASS attendance shows the saved practice RSVP");

const commitments = parseVolunteerQuery({ ...params(links.volunteers), view: "family" });
const volunteers = projectVolunteerData(snapshot.volunteers);
assert.ok(commitments && volunteers);
const shifts = render(links.volunteers, h(VolunteerConsole, { data: volunteers, query: commitments }));
assert.match(shifts, /Check in families/);
assert.match(shifts, /Cancel my signup/);
console.log("PASS guardian shift and cancellation control render");

assert.deepEqual(family.wallet_ids, []);
const household = render("/app/families", h(HouseholdCalendar, {
  data: family, date: selection.date, org: room.team.organization_id,
}));
assert.match(household, /Calvary open practice/);
assert.ok(household.includes("event=" + practice.event_id + "&amp;occurrence=" + encodeURIComponent(practice.occurrence_key)));
console.log("PASS household calendar links to the same practice without a wallet");

for (const actor of ["scorer", "guardian"] as const) {
  const feed = snapshot[actor];
  const query = { view: feed.view, game_id: feed.games[0].id, organization_id: room.team.organization_id, ...feed.range };
  const data = projectGameData(feed, query);
  assert.ok(data);
  assert.equal(data.games[0].id, snapshot.scorer.games[0].id);
  const game = render("/app/games", h(GameConsole, { data, query }));
  assert.match(game, /Calvary basketball \(synthetic\) 6, Synthetic visitors 4/);
  assert.match(game, /League · Synthetic School League/);
  assert.match(game, /School · Calvary Christian School \(synthetic\) · Synthetic School League/);
  if (actor === "scorer") assert.match(game, /Record score summary/);
  else {
    assert.doesNotMatch(game, /Record score summary|Game controls|Game history/);
    assert.match(game, /Your family game roster/);
  }
  console.log("PASS", actor, "sees the same live game with role-specific controls");
}
