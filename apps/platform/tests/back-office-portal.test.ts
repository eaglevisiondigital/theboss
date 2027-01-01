import assert from "node:assert/strict";
import test, { after } from "node:test";
import schedule from "../scripts/back-office/trial-schedule.fixture.json";
import { identities } from "../scripts/back-office/proof";
import { personId } from "../src/lib/trials/identity";
import { openPortal } from "../scripts/back-office/accounts";
import { schema } from "../scripts/back-office/schema";
import { csv, initialSnapshot, portal, type Adapter } from "../scripts/back-office/app";

const origin = "https://preview.invalid";
const engine = openPortal(schema());
after(async () => (await engine).close());
function fixture(trialClock?: Adapter["trialClock"]) {
  let snapshot = initialSnapshot();
  const store: Adapter = {
    origin, trialClock, revision: "test", engageOrigin: "http://localhost:3201", asset: () => undefined,
    verify: (_, code) => code === "fixture",
    async load() {
      const current = snapshot;
      const state = structuredClone(current);
      return { state, database: () => engine, async save() {
        if (current !== snapshot) return false;
        snapshot = state;
        return true;
      } };
    },
  };
  function send(path: string, cookie = "", body?: Record<string, string>, source = origin) {
    return portal(new Request(origin + path, {
      method: body ? "POST" : "GET", headers: { cookie, origin: source },
      body: body ? new URLSearchParams(body) : null,
    }), store);
  }
  async function login(account: string, returnTo = "") {
    const res = await send("/", "", { action: "login", account, passcode: "fixture", returnTo });
    assert.equal(res.status, 303);
    const cookie = res.headers.get("set-cookie")!.split(";")[0];
    const session = snapshot.sessions[cookie.split("=")[1]];
    return {
      get: (path: string) => send(path, cookie),
      post: (path: string, fields: Record<string, string>, source = origin) =>
        send(path, cookie, { csrf: session.csrf,
          ...(fields.action.startsWith("trial-") ? {} : { revision: String(snapshot.revision) }), ...fields }, source),
      location: res.headers.get("location"),
    };
  }
  return { login, send, read: () => snapshot };
}

test("role-specific shells omit unauthorized sections and reject direct reads and exports", async () => {
  const { login } = fixture();
  for (const [person, expected, denied] of [
    ["parent", /My Funds.*Boss Bucks Discounts/, /Avery King|Team funds|Leaderboard|Shooting camp/],
    ["coach", /Coach.*Fall drive/, /My Funds|Bears Baseball|Mark as paid/],
    ["coordinator", /Fundraising coordinator.*Fall drive/, /My Funds|Bears Baseball/],
    ["team-admin", /Team administrator.*Team funds/, /Hawks Soccer|My Funds|Leaderboard/],
    ["org-admin", /Organization dashboard.*Settlement &amp; chargebacks/, /Team funds|Mia Lane/],
    ["school-admin", /School dashboard.*North High/, /Settlement|Mia Lane|Hawks Soccer/],
    ["platform-admin", /Platform dashboard.*Eagle Vision/, /Settlement|Mia Lane|North High/],
    ["kid", /My BOSS/, /\$|Funds|funds|Leaderboard/],
    ["merchant", /Pine Street Sports/, /Mia|Lane|Family|household|funds|Funds|\$/],
  ] as const) {
    const account = await login(person);
    const page = await account.get("/");
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, expected);
    assert.doesNotMatch(html, denied);
    assert.doesNotMatch(html, /\u2014/);
    for (const path of ["/?page=books&team=bears", "/?page=roster&campaign=spring&export=roster", "/?page=family&page=payouts"]) {
      assert.equal((await account.get(path)).status, 403);
    }
  }
});

test("shared links sign in first, narrow to a linked child and track the same sales and pause state", async () => {
  const { login, send, read } = fixture();
  const link = "/share/fall/fall-owls-mia";
  const anonymous = await (await send(link)).text();
  assert.match(anonymous, /Sign in/);
  assert.doesNotMatch(anonymous, /Mia Lane|Gross receipts/);
  const parent = await login("parent", link);
  assert.equal(parent.location, link);
  const coach = await login("coach", "//elsewhere.invalid");
  assert.equal(coach.location, "/");
  assert.match(await (await parent.get(link)).text(), /<sup>\$<\/sup>200.00/);
  assert.equal((await parent.get("/share/fall/fall-owls-avery")).status, 403);
  assert.equal((await parent.get("/share/fall")).status, 403);
  read().campaigns[0].sales[0].grossCents = 22500;
  read().campaigns[0].sales[0].quantity++;
  for (const page of [await parent.get(link), await coach.get("/")]) {
    assert.match(await page.text(), /<sup>\$<\/sup>225.00/);
  }
  assert.equal((await coach.post("/", { action: "pause" })).status, 303);
  assert.equal((await parent.get(link)).status, 403);
  assert.equal((await coach.get("/share/fall")).status, 403);
});

test("fee posting is atomic across sessions and stale screens cannot double spend", async () => {
  const { login, read } = fixture();
  const parent = await login("parent");
  const admin = await login("team-admin");
  const submissions = await Promise.all([
    parent.post("/?page=family", { action: "bucks", feeId: "basketball" }),
    admin.post("/?page=books", { action: "offline", feeId: "basketball", method: "Cash", note: "Test receipt" }),
  ]);
  assert.deepEqual(submissions.map(r => r.status).sort(), [303, 409]);
  const { registrations, ledger } = read().books;
  const marks = Number(!!registrations.find(f => f.id === "basketball")?.offline);
  assert.equal(marks + ledger.transfers.filter(t => t.feeId === "basketball").length, 1);
  assert.equal((await parent.post("/?page=family", {action: "bucks", feeId: "basketball", revision: "0"})).status, 409);
});

test("the campaign entry carries the search into the local Messages route with no send action", async () => {
  const { login } = fixture();
  const person = await login("coordinator");
  const html = await (await person.get("/app/messages?campaign=fall")).text();
  assert.ok(html.includes('href="http://localhost:3201/app/messages?q=Fall+drive"'));
  assert.equal((await person.get("/app/messages?campaign=spring")).status, 403);
  assert.equal((await person.post("/app/messages?campaign=fall", {action: "send"})).status, 403);
});

test("a fresh session and same-origin form are required for each update", async () => {
  const { login, read } = fixture();
  const actor = await login("coach");
  assert.equal((await actor.post("/", { action: "pause", csrf: "wrong" })).status, 403);
  assert.equal((await actor.post("/", { action: "pause" }, "https://other.invalid")).status, 403);
  assert.equal(read().revision, 0);
  assert.equal((await actor.post("/", { action: "logout" })).status, 303);
  assert.equal((await actor.get("/?page=overview")).status, 401);
});

test("quoted CSV cells neutralize spreadsheet formulas and omit long dashes", () => {
  assert.equal(csv([['a,"b"', " =SUM(1)", "+123", "A\u2014B", 3]]),
    '"a,""b""","\' =SUM(1)","\'+123","A-B","3"\r\n');
});

test("only an eligible adult can follow a trial link, and only platform staff can manage offers", async () => {
  const { login, send } = fixture();
  assert.match(await (await send("/trial/austin")).text(), /Austin.*30-day trial/);
  assert.match(await (await send("/trial/dallas")).text(), /Dallas.*90-day trial/);
  assert.equal((await send("/trial/unknown")).status, 404);
  assert.equal((await send("/trial-admin")).status, 401);
  for (const name of ["merchant", "kid", "coach", "parent", "org-admin", "coordinator"]) {
    const actor = await login(name);
    assert.equal((await actor.get("/trial-admin")).status, 403);
    if (name === "merchant" || name === "kid") {
      assert.equal((await actor.get("/trial/austin")).status, 403);
    }
    assert.equal((await actor.post("/", { action: "trial-donation", trialRevision: "0" })).status, 403);
  }
  const user = await login("trial-three");
  assert.equal((await user.get("/trial-admin")).status, 403);
  assert.equal((await user.post("/", { action: "trial-campaign", trialRevision: "0" })).status, 403);
  assert.equal((await user.post("/", { action: "trial-donation", trialRevision: "0" })).status, 403);
  assert.equal((await user.get("/?page=family")).status, 403);
});

test("two signed-in BOSS accounts retain their identities across trial, cancellation, TEST gift and fresh sessions", async () => {
  let now = schedule.start;
  const { login } = fixture(() => now);
  const db = await engine;
  const before = await identities(db);
  const one = await login("trial-one", "/trial/austin");
  const two = await login("trial-two", "/trial/dallas");
  const admin = await login("platform-admin");
  const form = await (await one.get("/trial/austin")).text();
  assert.match(form, /Your trial and premium status stay on your existing BOSS account/);
  assert.match(form, /Your city campaign sets your trial length/);
  assert.match(form, /Full home address \(optional\)/);
  assert.doesNotMatch(form, /name="(?:days|city|dob|birth|card|id|amount|person)"/i);
  const signup = { action: "trial-signup", campaignId: "austin", trialRevision: "0", firstName: "Blair",
    lastName: "West", email: "one@example.invalid", mobile: "5125550101", zip: "78701", choiceId: "owls", emailAlerts: "on" };
  for (const bad of ["person", "days", "city", "trial_start", "trialEnd", "trialClock", "birth", "card", "premium", "campaignId"]) {
    assert.equal((await one.post("/", { ...signup, [bad]: "dallas" })).status, 403);
  }
  assert.equal((await one.post("/", { ...signup, csrf: "" })).status, 403);
  assert.equal((await one.post("/", { ...signup, zip: "123" })).status, 422);
  assert.equal((await one.post("/", signup)).status, 303);
  const second = { ...signup, firstName: "River", lastName: "Park", campaignId: "dallas",
    email: "two@example.invalid", mobile: "2145550102", zip: "75201", choiceId: "district" };
  assert.equal((await two.post("/", second)).status, 409);
  assert.equal((await two.post("/", { ...second, trialRevision: "1" })).status, 303);
  const during = await identities(db);
  assert.ok(during.rows.every(row => row.state === "trial"));
  assert.equal((await admin.post("/", { action: "trial-deal", trialRevision: "2", id: "test",
    title: "TEST breakfast", code: "TEST-ONLY", latitude: "30.6922", longitude: "-97.7431" })).status, 303);
  const html = await (await one.get("/")).text();
  assert.match(html, /Owls Basketball.*Nearby deal · TEST breakfast/);
  assert.doesNotMatch(html, /TEST-ONLY|Lake District|two@example/);
  assert.doesNotMatch(await (await two.get("/")).text(), /TEST breakfast|Owls Basketball/);
  now = schedule.next;
  assert.equal((await two.post("/", { action: "trial-cancel", trialRevision: "3" })).status, 303);
  const receipt = { action: "trial-donation", trialRevision: "4", reference: "TEST-75",
    person: personId("trial-one"), amount: "25.00" };
  assert.equal((await one.post("/", receipt)).status, 403);
  assert.equal((await admin.post("/", { ...receipt, amount: "25.001" })).status, 422);
  assert.equal((await admin.post("/", { ...receipt, choiceId: "district" })).status, 403);
  assert.equal((await admin.post("/", receipt)).status, 303);
  const finished = await identities(db);
  for (const phase of [during, finished]) {
    assert.deepEqual(phase.counts, before.counts);
    assert.equal(phase.rows.length, 2);
    for (const [i, row] of phase.rows.entries()) {
      for (const key of ["person", "account", "login", "created", "access"]) {
        assert.deepEqual(row[key], before.rows[i][key]);
      }
    }
  }
  const fresh = await login("trial-one");
  const initial = await (await fresh.get("/")).text();
  assert.doesNotMatch(initial, /TEST-ONLY/);
  assert.match(initial, /trial-redeem/);
  const request = { action: "trial-redeem", trialRevision: "5", dealId: "test" };
  assert.equal((await two.post("/", request)).status, 403);
  assert.equal((await fresh.post("/", { ...request, dealId: "unknown" })).status, 403);
  assert.equal((await fresh.post("/", { ...request, trialRevision: "3" })).status, 409);
  const returning = await (await fresh.post("/", request)).text();
  assert.match(returning, /Your first qualifying donation starts your benefit year/);
  assert.doesNotMatch(returning, /benefit year ends one year after your trial starts/i);
  assert.match(returning, /Premium active.*Owls Basketball.*Qualifying gift deadline.*Premium activated.*Premium end.*TEST-ONLY/);
  for (const stamp of [schedule.start, schedule.ends[30], schedule.signupAnniversary, schedule.next, schedule.premiumEnd]) {
    assert.ok(returning.includes(stamp), stamp);
  }
  assert.doesNotMatch(await (await fresh.get("/")).text(), /TEST-ONLY/);
  const cancelled = await (await (await login("trial-two")).get("/")).text();
  assert.match(cancelled, /Trial cancelled.*Lake District.*Qualifying gift deadline/);
  assert.doesNotMatch(cancelled, /TEST-ONLY|trial-preferences|Nearby deal ·/);
  assert.ok(cancelled.includes(schedule.ends[90]));
  const registry = await (await admin.get("/trial-admin")).text();
  assert.match(registry, /One record per person across all cities/);
  assert.match(registry, /trial-one.*Austin.*austin.*30 days.*Owls Basketball.*Premium active/);
  assert.match(registry, /trial-two.*Dallas.*dallas.*90 days.*Lake District.*Trial cancelled/);
  assert.doesNotMatch(registry, /@example|555010/);
});

test("an existing coach can use a trial on the same account without losing the coach dashboard", async () => {
  const { login } = fixture();
  const coach = await login("coach");
  assert.match(await (await coach.get("/")).text(), /Coach.*Fall drive/);
  const html = await (await coach.get("/trial/austin")).text();
  const trialRevision = html.match(/name="trialRevision" value="(\d+)"/)?.[1];
  assert.ok(trialRevision);
  const result = await coach.post("/", { action: "trial-signup", campaignId: "austin", trialRevision,
    firstName: "Robin", lastName: "West", email: "coach@example.invalid", mobile: "5125550103",
    zip: "78701", choiceId: "hawks" });
  assert.equal(result.status, 303);
  assert.equal(result.headers.get("location"), "/membership");
  const back = await login("coach");
  assert.match(await (await back.get("/")).text(), /You support <strong>Hawks Soccer.*My Boss Bucks Discounts/);
  assert.match(await (await back.get("/membership")).text(), /Active trial.*Hawks Soccer/);
  assert.equal((await back.get("/?page=books&team=owls")).status, 200);
  assert.equal((await back.get("/?page=family")).status, 403);
  assert.equal((await back.get("/trial-admin")).status, 403);
});
