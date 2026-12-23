/* global document, console, URL */
// Run against a fresh, isolated portal preview. Writes screenshots and an assertion
// record outside the application. No session cookies or credentials are captured.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import process from "node:process";
import { Buffer } from "node:buffer";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
const origin = process.env.CODEX_PREVIEW_HOST ? "https://" + process.env.CODEX_PREVIEW_HOST : "http://127.0.0.1:" + (process.env.PORT ?? 3000);
const accounts = JSON.parse(readFileSync(resolve(process.env.PORTAL_KEYS_DIR ?? ".next/portal-preview", "accounts.json")));
const out = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/portal-evidence");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BOSS_TEST_BROWSER_EXECUTABLE, headless: true });
const results = [];
const pages = {};
const failures = [];
const denials = [];
const ledger = [];
let overFund;
const expected = process.env.EXPECTED_PORTAL_REVISION;
if (process.env.CODEX_PREVIEW_HOST && !/^[a-f0-9]{40}$/.test(expected ?? "")) {
  throw Error("Supply EXPECTED_PORTAL_REVISION before testing a hosted deployment.");
}
let revision;
function save(passed = false) {
  writeFileSync(resolve(out, "checks.json"), JSON.stringify({origin, revision, shots:results, denials, ledger, overFund, passed}, null, 2));
}
const verify = res => {
  assert.equal(new URL(res.url()).origin, origin);
  if (!revision) revision = res.headers()["x-portal-revision"];
  assert.equal(res.headers()["x-portal-revision"], expected ?? revision, "wrong preview revision");
};

const login = async id => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  pages[id] = page;
  page.setDefaultTimeout(process.env.CODEX_PREVIEW_HOST ? 35000 : 12000);
  page.on("pageerror", err => failures.push(err.message));
  page.on("response", r => {
    if (r.status() >= 400 && !r.request().isNavigationRequest()) failures.push([r.status(),r.url()]);
  });
  const loginPage = await page.goto(origin);
  assert.equal(loginPage.status(),200);
  verify(loginPage);
  await page.fill("input[name=account]",id);
  await page.fill("input[name=passcode]",accounts[id]);
  await page.getByRole("button",{name:/Sign in/}).click();
  await page.waitForSelector("nav.rail");
  return page;
};
async function shot(id, name, path = null, width = 390) {
  const page = pages[id];
  await page.setViewportSize({width,height:width > 800 ? 920 : 844});
  if (path !== null) {
    const res = await page.goto(origin + "/" + path);
    assert.equal(res.status(),200,name);
    verify(res);
  }
  await page.mouse.move(1,1); await page.evaluate(() => document.fonts.ready);
  const rect = await page.evaluate(() => ({
    width:document.documentElement.scrollWidth,
    navigation:Array.from(document.querySelectorAll(".rail > a"),a=>a.textContent),
    heading:document.querySelector("h1")?.textContent ?? document.querySelector(".offers")?.ariaLabel,
  }));
  assert.equal(rect.width,width,name);
  const file = name + "-" + width + ".png";
  // Capture the entire document at the same width, including the sticky footer once.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const initial = page.viewportSize();
  if (height > initial.height && name !== "more-sections") await page.setViewportSize({width,height});
  await page.screenshot({path:resolve(out,file)});
  await page.setViewportSize(initial);
  results.push({id,file,path:page.url().slice(origin.length),...rect});
  save();
  console.log(id,name,width,rect.heading);
}
const denied = async (id,path) => {
  const response = await pages[id].request.get(origin + path);
  assert.equal(response.status(),403,id + " " + path);
  assert.equal(await response.text(),"Unavailable.");
  denials.push({id,path:path.startsWith("/document/") ? "/document/[private]" : path,status:response.status()});
};
const registration = (form = "winter") => "?view=registrations&team=owls&kid=mia&form=" + form;
const sign = async page => {
  for (const item of await page.locator("input[type=checkbox]").all()) await item.check();
  await page.fill("input[name=signature]","Jordan Lane");
  await page.getByText("Sign registration",{exact:true}).click();
  await page.getByText("Unpaid",{exact:true}).waitFor();
};
const sample = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
const upload = async (page,kind) => {
  await page.selectOption("select[name=kind]",kind);
  await page.setInputFiles("input[name=file]",{name:"sample.png",mimeType:"image/png",buffer:sample});
  await page.getByRole("button",{name:"Upload document"}).click();
  await page.getByText(kind,{exact:true}).first().waitFor();
};
try {
  const parent = await login("parent");
  await shot("parent","parent-home");
  await parent.locator(".more summary").click();
  await shot("parent","more-sections");
  await parent.locator(".more").getByText("My Funds").click();
  await parent.locator(".fund-balance").waitFor();
  await shot("parent","desktop-home","",1280);
  await shot("parent","family","?view=family");
  await shot("parent","mia","?view=kids&kid=mia");
  await shot("parent","leo","?view=kids&kid=leo");
  await shot("parent","purchase","?view=discounts&tab=account");
  await shot("parent","school-stats","?view=teams&team=bears&tab=Boss+Stats");
  await shot("parent","fundraising","?view=fundraising");
  const boardPath = await parent.locator(".drive a").first().getAttribute("href");
  assert.match(boardPath,/drive=owls-fall&kid=mia/);
  await shot("parent","money-board",boardPath.slice(1));
  assert.equal(await parent.locator(".mb-tiles a").count(),15);
  assert.equal(await parent.locator(".mb-tiles button:disabled").count(),3);
  await parent.getByRole("link",{name:/Spin, let us pick/}).click();
  await parent.getByRole("heading",{name:"Your spin"}).waitFor();
  await shot("parent","board-spin");
  await parent.goto(origin+boardPath);
  await parent.locator(".mb-tiles a").first().click();
  await parent.getByText("Your amount",{exact:true}).waitFor();
  await shot("parent","board-choose");
  await denied("parent","/?view=board&drive=owls-fall&kid=leo");
  await parent.goto(origin+"/?view=fundraising");
  const goal = parent.locator(".fund-child").first();
  await goal.locator("summary").click();
  await goal.locator("input[name=goal]").fill("325");
  await goal.getByText("Save goal").click();
  await goal.getByText(/325.00/).waitFor();
  await shot("parent","new-goal");
  await shot("parent","funds","?view=funds");
  assert.match(await parent.innerText("main"),/260\.00/);
  for (const by of ["team","fundraiser"]) await shot("parent","by-"+by,"?view=funds&by="+by);
  const readBalances = async () => parent.locator(".fund-child .fund-remaining .muted").allTextContents();
  await shot("parent","clinic-before","?view=fundraising");
  const before = await readBalances();
  assert.deepEqual(before,["$95.00 left","$85.00 left","$80.00 left"]);
  await shot("parent","clinic","?view=registrations&team=bears&kid=leo&form=clinic");
  await sign(parent);
  await shot("parent","clinic-signed");
  await parent.getByRole("button",{name:/Use Boss Bucks/}).click();
  await parent.getByText("Paid from Boss Bucks",{exact:true}).waitFor();
  await shot("parent","clinic-receipt");
  await shot("parent","clinic-after","?view=fundraising");
  const after = await readBalances();
  const target = ["$95.00 left","$85.00 left","$62.00 left"];
  for (const [i,fund] of ["Mia / Owls","Mia / Hawks","Leo / Bears"].entries()) {
    ledger.push({fund,before:before[i],expected:target[i],actual:after[i]});
  }
  assert.deepEqual(after,target);
  await shot("parent","clinic-balance","?view=funds&by=team");
  assert.match(await parent.innerText(".fund-balance"),/242\.00/);
  await shot("parent","team-stats","?view=teams&team=owls");
  await parent.getByRole("button",{name:"Yes"}).click();
  await parent.getByText("You chose Yes.").waitFor();
  await shot("parent","rsvp");
  await shot("parent","roster-parent","?view=teams&team=owls&tab=Roster");
  assert.doesNotMatch(await parent.innerText("main"),/@/);
  await denied("parent","/?view=teams&team=owls&tab=Team+funds");
  for(const id of ["parent-empty","spouse","supporter","supporter-bucks","kid","coach","school-admin","org-admin","platform-admin","team-admin"]) {
    await login(id); await shot(id,id);
  }
  for (const id of ["coach","school-admin","org-admin","platform-admin"]) await shot(id,id+"-staff","?view=staff");
  assert.match(await pages["platform-admin"].innerText("main"),/Vendor configuration/);
  for (const id of ["parent","school-admin","org-admin","coach","team-admin"]) await denied(id,"/?view=staff&scope=platform-admin");
  assert.equal(await pages.supporter.locator(".rail").getByText("Boss Bucks Discounts").count(),0);
  assert.equal(await pages["supporter-bucks"].locator(".rail").getByText("Boss Bucks Discounts").count(),1);
  await denied("supporter","/?view=discounts");
  await denied("parent-empty","/?view=family");
  await shot("spouse","serving-spouse","?view=family");
  await shot("supporter-bucks","online","?view=discounts&tab=deals&mode=online");
  assert.match(await pages["supporter-bucks"].innerText("main"),/Movie night/);
  await shot("supporter-bucks","nearby","?view=discounts&tab=near");
  await shot("supporter-bucks","deals","?view=discounts");
  await shot("supporter-bucks","access-dates","?view=discounts&tab=account");
  const deals = pages["supporter-bucks"];
  await deals.getByRole("link",{name:"Search deals"}).click();
  await deals.getByRole("searchbox").fill("Cox");
  await deals.getByRole("button",{name:"Search"}).click();
  await deals.getByText("Cox Bros. BBQ",{exact:true}).click();
  await deals.getByText("Save to favorites").click();
  await shot("supporter-bucks","favorites","?view=discounts&tab=favorites");
  assert.match(await deals.innerText("main"),/Cox Bros/);
  await deals.reload();
  assert.match(await deals.innerText("main"),/Cox Bros/);
  const minor = pages.kid;
  assert.deepEqual(await minor.locator(".rail > a").allTextContents(),["My Teams"]);
  for (const view of ["home","family","staff","funds","discounts","fundraising","kids","registrations","teams&tab=Roster","teams&tab=Boss+Stats","teams&tab=Team+funds","teams&team=bears"]) {
    await denied("kid","/?view="+view);
  }
  await denied("kid","/?view=board");
  await denied("kid","/assets/money-board.jpeg");
  await shot("kid","kid-schedule","?view=teams&tab=Schedule");
  await shot("kid","kid-engage","?view=teams&tab=Boss+Engage");
  const coach = pages.coach;
  await shot("coach","roster-coach","?view=teams&team=owls&tab=Roster");
  assert.match(await coach.innerText("main"),/@example.invalid/);
  await shot("coach","engage-no-stats","?view=teams&team=hawks&tab=Boss+Engage");
  assert.doesNotMatch(await coach.innerText("main"),/Boss Stats/);
  await denied("coach","/?view=teams&team=hawks&tab=Boss+Stats");
  await shot("coach","teams-admin","?view=registrations");
  await coach.getByText("Create a registration",{exact:true}).click();
  await coach.fill("[name=name]","Spring practice");
  await coach.selectOption("[name=scope]","Special event");
  await coach.fill("[name=fields]","I agree to pickup at the gym.");
  await coach.fill("[name=fee]","95.01");
  await shot("coach","new-form");
  await coach.getByRole("button",{name:"Save registration"}).click();
  await coach.getByText("Spring practice",{exact:true}).waitFor();
  await shot("parent","fees","?view=registrations&team=owls");
  await parent.getByText("Spring practice",{exact:true}).click();
  assert.match(await parent.innerText("main"),/\$95\.01/);
  assert.match(await parent.innerText("main"),/pickup at the gym/);
  await shot("parent","custom-form");
  // The household has $242, but Mia's Owls fund is one cent short.
  await sign(parent);
  assert.match(await parent.innerText("main"),/\$95\.00 available for Mia Lane on Owls Basketball/);
  assert.match(await parent.innerText("main"),/\$0\.01 more in this team fund/);
  assert.ok(await parent.getByRole("button",{name:/Use Boss Bucks/}).isDisabled());
  const offeringId = new URL(parent.url()).searchParams.get("form");
  assert.ok(offeringId);
  const rejected = await parent.request.post(parent.url(), {
    headers:{Origin:origin}, maxRedirects:0, form:{action:"bucks",kidId:"mia",offeringId},
  });
  verify(rejected);
  assert.equal(rejected.status(),409);
  verify(await parent.reload());
  await parent.getByText("Unpaid",{exact:true}).waitFor();
  await shot("parent","over-fund-unpaid");
  await shot("parent","over-fund-balances","?view=fundraising");
  const unchanged = await readBalances();
  assert.deepEqual(unchanged,after);
  overFund = {fund:"Mia / Owls",feeCents:9501,availableCents:9500,status:rejected.status(),
    payment:"Unpaid",before:after,after:unchanged};
  await shot("parent","winter",registration());
  await sign(parent);
  await upload(parent,"Sports physical");
  const physical = await parent.locator("a:has-text('Download')").first().getAttribute("href");
  assert.deepEqual(await (await parent.request.get(origin+physical)).body(),sample);
  for (const id of ["kid","coach","parent-empty","supporter","school-admin"]) await denied(id,physical);
  await upload(parent,"Release form");
  await shot("parent","signed-docs");
  await coach.goto(origin + "/" + registration());
  assert.equal(await coach.locator("a:has-text('Download')").count(),1);
  await upload(coach,"Release form");
  await shot("coach","release");
  await parent.reload();
  assert.equal(await parent.locator("a:has-text('Download')").count(),3);
  await parent.getByRole("button",{name:/Use Boss Bucks/}).click();
  await parent.getByText("Paid from Boss Bucks",{exact:true}).waitFor();
  await shot("parent","bucks-transfer");
  await shot("parent","balance-after","?view=funds");
  assert.match(await parent.innerText("main"),/197\.00/);
  await shot("coach","team-credit","?view=teams&team=owls&tab=Team+funds");
  assert.match(await coach.innerText("main"),/70\.00/);
  await parent.goto(origin + "/" + registration("camp"));
  await sign(parent);
  await upload(parent,"Other required document");
  const admin = pages["team-admin"];
  await admin.goto(origin + "/" + registration("camp"));
  await admin.selectOption("select[name=method]","Venmo");
  await admin.fill("[name=notes]","Sample receipt 24");
  await admin.getByText("Mark paid offline").click();
  await admin.getByText(/Paid offline by Venmo/).waitFor();
  await shot("team-admin","offline");
  await parent.reload();
  assert.match(await parent.innerText("main"),/Venmo · Sample receipt 24/);
  await shot("parent","receipt");
  await parent.goto(origin + "/?view=registrations&team=hawks&kid=mia&form=soccer");
  await upload(parent,"Birth certificate");
  await shot("parent","birth-certificate");
  await shot("parent","fees-itemized","?view=funds");
  for (const path of ["","?view=family","?view=teams","?view=discounts","?view=funds","?view=fundraising",registration()]) {
    await parent.goto(origin+"/"+path);
    for (const width of [320,390,768,1024,1280]) {
      await parent.setViewportSize({width,height:844});
      assert.equal(await parent.evaluate(()=>document.documentElement.scrollWidth),width,path+" "+width);
    }
  }
  const blocked = await minor.request.post(origin+"/?view=teams", {headers:{Origin:origin},form:{action:"bucks",kidId:"mia",offeringId:"winter"}});
  assert.equal(blocked.status(),403);
  const foreign = await parent.request.post(origin+"/?view=teams", {headers:{Origin:"https://elsewhere.invalid"},form:{action:"logout"}});
  assert.equal(foreign.status(),403);
  await minor.getByRole("button",{name:"Sign out"}).click();
  assert.equal((await minor.request.get(origin + "/?view=teams")).status(),401);
  assert.deepEqual(failures,[]);
  writeFileSync(resolve(out,"checks.json"),JSON.stringify({origin,revision,ledger,overFund,shots:results,denials,minorPost:blocked.status(),crossOriginPost:foreign.status(),passed:true},null,2));
} finally {await browser.close();}
