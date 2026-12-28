import assert from "node:assert/strict";
import test from "node:test";
import { csv, initialSnapshot, portal, type Adapter } from "../scripts/back-office/app";

const origin = "https://preview.invalid";
function fixture() {
  let snapshot = initialSnapshot();
  const store: Adapter = {
    origin, revision: "test", engageOrigin: "http://localhost:3201", asset: () => undefined,
    verify: (_, code) => code === "fixture",
    async load() {
      const current = snapshot;
      const state = structuredClone(current);
      return { state, async save() {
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
        send(path, cookie, { csrf: session.csrf, revision: String(snapshot.revision), ...fields }, source),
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
