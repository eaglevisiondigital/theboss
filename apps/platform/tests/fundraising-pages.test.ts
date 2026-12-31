import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { CampaignView } from "../src/components/back-office/campaign";
import { FamilyFundraisers, previewFundraiser, sharedFundraiser } from "../src/components/back-office/fundraiser-pages";
import { GroupOffice } from "../src/components/back-office/groups";
import { resolveOffice } from "../src/lib/back-office/access";
import { directory, initialState } from "../src/lib/back-office/fixtures";
import { familyFundraisers, fundraiserPage } from "../src/lib/back-office/fundraiser-pages";
import { withGroups } from "../src/lib/back-office/groups";

function office(person: string, state = initialState()) {
  const result = resolveOffice(directory, person, state, new URL("http://localhost/"), "test-csrf");
  assert.ok(result?.office);
  return result.office;
}

const mia = "/share/fall/fall-owls-mia";
const avery = "/share/fall/fall-owls-avery";
const privateData = /TEST-FALL-01|receipt-|@example|household|session|\u2014/;

test("[2] campaign, participant and team standings use the same receipts, ranks and refunds after a change", () => {
  const manager = office("coordinator");
  const c = manager.ctx.campaign;
  c.settings = { story: "Tournament travel", goalCents: 100000, deals: ["Save $5 on gear"] };
  c.challenges.push({ id: "books", title: "Reading sprint", prize: "Library bag", status: "open" });
  const initial = fundraiserPage(manager, "/share/fall");
  assert.equal(initial?.kind, "campaign");
  assert.equal(initial.raisedCents, 57000);
  assert.equal(initial.refundCents, 2500);
  assert.deepEqual(initial.participants.map(p => [p.team, p.raisedCents]), [
    ["Owls Basketball", 20000], ["Owls Basketball", 18500], ["Hawks Soccer", 18500],
  ]);
  assert.deepEqual(initial.teams.map(t => [t.name, t.raisedCents]), [["Owls Basketball", 38500], ["Hawks Soccer", 18500]]);
  const html = render(sharedFundraiser(manager, "/share/fall"));
  assert.match(html, /Tournament travel/);
  assert.match(html, /Save <sup[^>]*>\$<\/sup>5 on gear/);
  assert.match(html, /Reading sprint/);
  assert.match(html, /Library bag/);
  assert.match(html, /Campaign leaderboard/);
  assert.ok(html.includes('href="' + mia + '"'));
  assert.doesNotMatch(html, privateData);
  c.sales[0].grossCents = 10000;
  const after = fundraiserPage(manager, "/share/fall");
  assert.equal(after?.kind, "campaign");
  assert.equal(after.raisedCents, 47000);
  assert.equal(after.participants[0].link, avery);
  assert.equal(fundraiserPage(manager, mia)?.raisedCents, 10000);
  assert.equal(fundraiserPage(manager, "/team/owls")?.raisedCents, 28500);
});

test("[4] participant pages expose one child's team and goal without another child, reward outcome or ranking", () => {
  const parent = office("parent");
  const c = parent.ctx.state.campaigns[0];
  c.challenges.push({ id: "result", title: "Avery King prize", prize: "Voucher", status: "closed",
    participantId: "fall-owls-avery", outcome: "Private prize notes" });
  const page = fundraiserPage(parent, mia);
  assert.equal(page?.kind, "participant");
  assert.equal(page.teamLink, "/team/owls");
  assert.equal(page.raisedCents, 20000);
  assert.equal(page.campaignLink, undefined);
  for (const text of [JSON.stringify(page), render(sharedFundraiser(parent, mia))]) {
    assert.match(text, /Mia Lane/);
    assert.match(text, /Owls Basketball/);
    assert.match(text, /2026-12-31/);
    assert.doesNotMatch(text, /Leo Lane|Avery King|avery|Hawks Soccer|Voucher|Private prize notes|leaderboard|570\.00/i);
    assert.doesNotMatch(text, privateData);
  }
  for (const path of ["/share/fall", avery, "/share/fall/fall-hawks-avery", "/share/fall/unknown"]) {
    assert.equal(sharedFundraiser(parent, path), null);
  }
});

test("[4] team and Family Hub results use only current guardian relationships and child team receipts", () => {
  const parent = office("parent");
  const owls = fundraiserPage(parent, "/team/owls");
  assert.equal(owls?.kind, "team");
  assert.equal(owls.raisedCents, 20000);
  assert.equal(owls.refundCents, 0);
  assert.ok(owls.cards.some(row => row.link === mia));
  const html = render(createElement(FamilyFundraisers, { ctx: parent.ctx }));
  assert.ok(html.includes('href="' + mia + '"'));
  assert.match(html, /Leo Lane/);
  assert.match(html, /Bears Baseball/);
  assert.match(html, /Hawks Soccer/);
  for (const text of [html, JSON.stringify(owls), render(sharedFundraiser(parent, "/team/owls"))]) {
    assert.doesNotMatch(text, /avery|leaderboard|570\.00|385\.00|25\.00/i);
    assert.doesNotMatch(text, privateData);
  }
  parent.ctx.actor.kids = parent.ctx.actor.kids.filter(k => k.id !== "mia");
  assert.equal(sharedFundraiser(parent, "/team/owls"), null);
  assert.equal(sharedFundraiser(parent, mia), null);
  assert.deepEqual(familyFundraisers(parent.ctx).map(row => row.child), ["Leo Lane"]);
});

test("[4] inactive pages remain private while the family sees status and their own earnings", () => {
  const state = initialState();
  const parent = office("parent", state);
  const staff = office("coach", state);
  const c = state.campaigns[0];
  for (const status of ["paused", "ended"] as const) {
    c.status = status;
    for (const [user, path] of [[parent, mia], [staff, mia], [staff, "/share/fall"]] as const) {
      assert.equal(sharedFundraiser(user, path), null);
    }
    const html = render(createElement(FamilyFundraisers, { ctx: parent.ctx }));
    assert.ok(html.includes(status === "paused" ? "Paused" : "Ended"));
    assert.match(html, /<sup>\$<\/sup>200\.00/);
    assert.ok(!html.includes(mia));
    const preview = render(previewFundraiser(staff.ctx));
    assert.match(preview, /Campaign leaderboard/);
    assert.ok(!preview.includes(mia));
    assert.equal(previewFundraiser(parent.ctx), null);
  }
  c.status = "active";
  c.end = "2026-12-21";
  assert.equal(sharedFundraiser(parent, mia), null);
  assert.equal(familyFundraisers(parent.ctx)[0].status, "Ended");
  c.start = "2026-12-23";
  c.end = "2026-12-31";
  c.sales = [];
  assert.equal(sharedFundraiser(staff, "/share/fall"), null);
  assert.equal(familyFundraisers(parent.ctx)[0].status, "Upcoming");
});

test("[2] staff, team and parent views agree on campaign dates and available links", async () => {
  const state = initialState();
  const parent = office("parent", state);
  const manager = office("coordinator", state);
  const coach = office("coach", state);
  const c = manager.ctx.campaign;
  c.sales = [];
  for (const [start, end, label] of [
    ["2026-12-23", "2026-12-31", "Upcoming"],
    ["2026-12-22", "2026-12-22", "Active"],
    ["2026-12-01", "2026-12-21", "Ended"],
  ]) {
    Object.assign(c, { start, end });
    const live = label === "Active";
    for (const { ctx } of [manager, coach]) {
      const overview = render(await CampaignView({ ctx }));
      const groups = render(createElement(GroupOffice, { ctx: { ...ctx, page: "groups", teamId: "owls" } }));
      const row = groups.match(/<article[^>]*data-campaign="fall"[^>]*>(.*?)<\/article>/s)?.[1];
      assert.ok(row);
      for (const html of [overview, row, render(previewFundraiser(ctx))]) {
        assert.ok(html.includes('class="badge">' + label + '</span>'));
      }
      for (const html of [overview, row]) assert.equal(html.includes('href="/share/fall"'), live);
    }
    const child = familyFundraisers(parent.ctx).find(row => row.title === c.name && row.team === "Owls Basketball");
    assert.ok(child);
    assert.equal(child.status, label);
    assert.equal(child.link, live ? mia : undefined);
    assert.equal(!!fundraiserPage(parent, mia), live);
    assert.equal(!!fundraiserPage(manager, "/share/fall"), live);
    const team = fundraiserPage(parent, "/team/owls");
    assert.equal(team?.kind, "team");
    assert.equal(team.cards.find(row => row.title.includes(c.name))?.status, label);
  }
});

test("[1] team settings are scoped to their team and staff require the entire campaign grant", () => {
  const staff = office("coach");
  staff.ctx.state.teamSettings = { owls: { story: "Owls travel", deals: ["Basketball clinic"], goalCents: 72500 } };
  const html = render(sharedFundraiser(staff, "/team/owls"));
  assert.match(html, /Owls travel/);
  assert.match(html, /Basketball clinic/);
  assert.match(html, /<sup>\$<\/sup>725\.00/);
  assert.doesNotMatch(render(sharedFundraiser(staff, "/team/hawks")), /Owls travel|Basketball clinic/);
  assert.equal(sharedFundraiser(staff, "/team/bears"), null);
  staff.ctx.actor.teams = staff.ctx.actor.teams.filter(t => t.id !== "hawks");
  assert.equal(sharedFundraiser(staff, "/share/fall"), null);
  assert.equal(sharedFundraiser(staff, mia), null);
  assert.equal(sharedFundraiser(staff, "/team/hawks"), null);
  assert.doesNotMatch(render(sharedFundraiser(staff, "/team/owls")), /Fall drive/);
});

test("[1] a newly generated group page shows its own settings and zero activity without inheriting household access", () => {
  const state = initialState();
  state.groups = [{
    id: "comets", name: "Comets", ownerId: "coordinator", organizationId: "district",
    settings: { story: "Uniforms for the season", deals: ["Free glove fitting"], goalCents: 135000 },
  }];
  const current = withGroups(directory, state);
  function team(actor: string) {
    const account = resolveOffice(current, actor, state, new URL("http://localhost/team/comets"), "test");
    assert.ok(account?.office);
    return sharedFundraiser(account.office, "/team/comets");
  }
  const html = render(team("coordinator"));
  assert.match(html, /Uniforms for the season/);
  assert.match(html, /Free glove fitting/);
  assert.match(html, /<sup>\$<\/sup>1,350\.00/);
  assert.match(html, /No fundraisers/);
  assert.doesNotMatch(html, /Mia Lane|Avery King|Owls Basketball/);
  for (const role of ["coach", "parent", "team-admin"]) assert.equal(team(role), null);
});

test("[4] unrelated roles, stale links, invalid records and ambiguous routes fail closed", () => {
  for (const role of ["team-admin", "platform-admin", "school-admin", "org-admin"]) {
    const account = office(role);
    for (const path of [mia, "/share/fall", "/team/owls"]) assert.equal(sharedFundraiser(account, path), null);
    assert.deepEqual(familyFundraisers(account.ctx), []);
  }
  const parent = office("parent");
  for (const path of [mia + "/", mia + "?x", "/team/owls/extra", "/team/no-team", "/share/fall/%20"]) {
    assert.equal(sharedFundraiser(parent, path), null);
  }
  const c = parent.ctx.state.campaigns[0];
  c.sales[0].teamId = "hawks";
  assert.equal(sharedFundraiser(parent, mia), null);
  c.sales[0].teamId = "owls";
  c.organizationId = "another";
  assert.equal(sharedFundraiser(parent, mia), null);
  c.organizationId = "district";
  parent.ctx.actor.minor = true;
  assert.equal(sharedFundraiser(parent, mia), null);
  assert.equal(sharedFundraiser(parent, "/team/owls"), null);
});

test("only the member preview offers wallet navigation from authorized fundraiser pages", () => {
  const parent = office("parent");
  assert.doesNotMatch(render(sharedFundraiser(parent, "/team/owls")), /href="\/wallet/);
  assert.match(render(sharedFundraiser(parent, "/team/owls", true)), /href="\/wallet#deals"/);
  assert.equal(sharedFundraiser(parent, "/team/unknown", true), null);
});
