import assert from "node:assert/strict";
import test from "node:test";
import { initialSnapshot, portal, type Adapter } from "../scripts/portal/app";
import { totals } from "../src/lib/portal/merchant";

const origin = "https://preview.invalid";
const org = "/?view=merchant&owner=org-district";
const team = "/?view=merchant&owner=team-owls";
const profile = "action=merchant-profile&confirm=yes&version=0";
const bank = "action=merchant-bank&bank=reserve&version=1";
const review = "action=merchant-review&confirm=yes&version=2";

function preview() {
  const snapshot = initialSnapshot();
  let saves = 0;
  const store: Adapter = {
    origin, revision: "a".repeat(40), verify: () => false, asset: () => undefined,
    async upload() { throw Error("Unexpected upload"); },
    async download() { throw Error("Unexpected download"); },
    async load() {
      const state = structuredClone(snapshot);
      return { state, async save() { saves++; Object.assign(snapshot, state); return true; } };
    },
  };
  function request(person: string, path: string, form?: string) {
    const id = person.padEnd(32, "_");
    if (person) snapshot.sessions[id] ??= { person, expires: Date.now() + 60_000 };
    const headers = { origin, cookie: person ? "bossPortal=" + id : "" };
    return portal(new Request(origin + path, {
      headers, method: form ? "POST" : "GET", body: form ? new URLSearchParams(form) : undefined,
    }), store);
  }
  async function denied(person: string, path: string, form?: string) {
    const previous = saves;
    const response = await request(person, path, form);
    assert.ok(response.status >= 400 && response.status < 500, person + " " + path);
    assert.equal(saves, previous);
    assert.doesNotMatch(await response.text(), /4821|7164|6293/);
  }
  return { snapshot, request, denied };
}

test("merchant access is per administrator and does not flow from an organization to its teams", async () => {
  const { request, denied } = preview();
  for (const [path, admin] of [[org, "org-admin"], [team, "team-admin"]]) {
    for (const person of ["", "parent", "kid", "coach", "school-admin", "platform-admin", "org-admin", "team-admin"]) {
      if (person === admin) continue;
      await denied(person, path);
      await denied(person, path + "&step=profile", profile);
    }
    assert.equal((await request(admin, path + "&step=profile", profile)).status, 303);
  }
  for (const path of ["/?view=merchant", org + "&owner=team-owls", org + "&step=profile&step=bank",
    org + "&organizationId=other", "/?view=merchant&owner=org-other", "/?view=merchant&owner=__proto__"]) {
    await denied("org-admin", path);
  }
  await denied("team-admin", "/?view=merchant&owner=team-hawks");
});

test("setup rejects skipped steps, stale forms, arbitrary bank data and activation requests", async () => {
  const { request, denied } = preview();
  const first = org + "&step=profile";
  const second = org + "&step=bank";
  const third = org + "&step=review";
  await denied("org-admin", second);
  await denied("org-admin", third, review);
  await denied("org-admin", first, profile.replace("yes", "no"));
  await denied("org-admin", first, profile + "&owner=team-owls");
  await denied("org-admin", first, profile + "&version=0");
  await denied("org-admin", first, profile + "&action=merchant-profile");
  assert.equal((await request("org-admin", first, profile)).status, 303);
  await denied("org-admin", first, profile);
  await denied("org-admin", third);
  for (const form of [bank.replace("reserve", "arbitrary"), bank + "&bank=operating", bank + "&routing=sample",
    bank + "&paymentsEnabled=true", "action=merchant-activate&version=1"]) {
    await denied("org-admin", second, form);
  }
  assert.equal((await request("org-admin", second, bank)).status, 303);
  await denied("org-admin", third, review.replace("confirm=yes&", ""));
  await denied("org-admin", third, review + "&connected=true");
  assert.equal((await request("org-admin", third, review)).status, 303);
  await denied("org-admin", third, review);
  await denied("org-admin", third);
  await denied("org-admin", second);
  assert.equal((await request("org-admin", first)).status, 200);
  assert.equal((await request("org-admin", first, profile.replace("version=0", "version=3"))).status, 303);
  assert.equal((await request("org-admin", second)).status, 200);
  await denied("org-admin", third);
});

test("finishing setup changes only the selected owner's preview and leaves funds untouched", async () => {
  const { request, snapshot } = preview();
  const before = structuredClone(snapshot);
  const other = await (await request("team-admin", team)).text();
  assert.match(other, /Owls Basketball/);
  assert.match(other, /•••• 6293/);
  assert.doesNotMatch(other, /4821|7164|LD-1222/);
  const initial = await (await request("org-admin", org)).text();
  assert.match(initial, /Lake District/);
  assert.match(initial, /•••• 4821/);
  assert.doesNotMatch(initial, /6293|OW-1221/);
  for (const [step, form, next] of [["profile", profile, "bank"], ["bank", bank, "review"], ["review", review, ""]]) {
    const path = org + "&step=" + step;
    const page = await request("org-admin", path);
    assert.equal(page.status, 200);
    assert.doesNotMatch(await page.text(), /6293|<textarea|type="(?:text|tel|number|file)"|(?:src|href|action)="https?:/);
    const response = await request("org-admin", path, form);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), org + (next ? "&step=" + next : ""));
  }
  const result = await (await request("org-admin", org)).text();
  assert.match(result, /•••• 7164/);
  assert.match(result, /Not connected/);
  assert.match(result, /Payments off/);
  assert.doesNotMatch(result, /6293|4821/);
  assert.equal(await (await request("team-admin", team)).text(), other);
  assert.deepEqual(snapshot.book, before.book);
  assert.deepEqual(snapshot.tools, before.tools);
  assert.deepEqual(snapshot.responses, before.responses);
  assert.deepEqual(snapshot.favorites, before.favorites);
  assert.deepEqual(snapshot.merchants, {
    "org-district": { next: "complete", version: 3, selected: "reserve", onFile: "reserve" },
  });
});

test("settled and pending amounts are net of fees and reconcile by fund in integer cents", async () => {
  const row = { fund: "Travel", reference: "A", date: "2026-12-18", gross: 121, fees: 20 };
  assert.deepEqual(totals([{ ...row, status: "Pending" }, { ...row, reference: "B", gross: 50, status: "Settled" }]),
    { gross: 171, fees: 40, settled: 30, pending: 101 });
  const { request } = preview();
  const html = await (await request("org-admin", org)).text();
  const fees = html.split("<details>").find(f => f.includes("Tournament fees"))!.split("</details>")[0];
  for (const amount of ["$3,275.00", "$94.05", "$1,771.75", "$1,409.20", "$3,180.95", "LD-1222", "LD-1216"]) {
    assert.ok(fees.includes(amount), amount);
  }
  for (const amount of ["$7,791.95", "$1,409.20", "$9,201.15"]) assert.ok(html.includes(amount), amount);
});
