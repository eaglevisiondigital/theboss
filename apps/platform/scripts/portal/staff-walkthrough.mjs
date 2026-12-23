/* Supplemental BOSS preview acceptance. Run after the standard synthetic walkthrough
   with a dedicated BOSS_TEST_OUTPUT folder. No ledger commands or provider APIs. */
/* global URL, URLSearchParams, console, document, window */
import process from "node:process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.BOSS_TEST_PLAYWRIGHT_MODULE ?? "playwright-core");
if (process.env.CODEX_PREVIEW_HOST && !/^[a-f0-9]{40}$/.test(process.env.EXPECTED_PORTAL_REVISION ?? "")) {
  throw Error("Supply EXPECTED_PORTAL_REVISION before testing a hosted deployment.");
}
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const origin = process.env.CODEX_PREVIEW_HOST
  ? "https://" + process.env.CODEX_PREVIEW_HOST
  : "http://127.0.0.1:" + (process.env.PORT ?? 3000);
const codes = JSON.parse(readFileSync(resolve(process.env.PORTAL_KEYS_DIR ?? ".next/portal-preview","accounts.json")));
const out = resolve(process.env.BOSS_TEST_OUTPUT ?? ".next/portal-staff");
mkdirSync(out,{recursive:true});
const file = resolve(out,"checks.json");
if (existsSync(file) && !JSON.parse(readFileSync(file)).staffRun) {
  throw new Error("Use a different BOSS_TEST_OUTPUT for the supplemental staff run.");
}
const nonce = randomUUID().slice(0,5).toUpperCase();
const log = {origin,started:new Date().toISOString(),staffRun:nonce,passed:false,shots:[],checks:[],denials:[],browserErrors:[]};
const save = () => writeFileSync(file,JSON.stringify(log,null,2));
const size={width:390,height:844};
const browser = await chromium.launch({executablePath:process.env.BOSS_TEST_BROWSER_EXECUTABLE,headless:true});
const pages={};
const ids=new WeakMap();
const roles=["coach","school-admin","org-admin","platform-admin"];
const timeout=process.env.CODEX_PREVIEW_HOST ? 30000 : 16000;
function safeError(err){
  let message=String(err.message??err);
  for(const secret of Object.values(codes)) if(secret)message=message.replaceAll(secret,"[redacted]");
  return message.split("\n").slice(0,5).join("\n").slice(0,500);
}
async function attempt(name,work){
  try{
    await work();
    log.checks.push({name,passed:true});
    console.log("PASS",name);
  }catch(err){
    log.checks.push({name,passed:false,error:safeError(err)});
    console.log("FAIL",name,safeError(err));
  }
  save();
}
async function pageFor(id){
  if(pages[id]) return pages[id];
  // newPage creates an isolated browser context including its own session cookies.
  const p=await browser.newPage({viewport:size,acceptDownloads:true});
  p.setDefaultTimeout(timeout);
  p.on("pageerror",err=>log.browserErrors.push({id,error:safeError(err)}));
  ids.set(p,id);
  const response=await p.goto(origin+"/");
  assert.equal(response.status(),200,id+" preview login");
  assert.equal(new URL(p.url()).origin,origin);
  assert.equal(await p.title(),"BOSS | Private preview");
  const revision=response.headers()["x-portal-revision"];
  if(!log.revision)log.revision=revision;
  assert.equal(log.revision,revision);
  if(process.env.EXPECTED_PORTAL_REVISION)assert.equal(log.revision,process.env.EXPECTED_PORTAL_REVISION);
  assert.equal(await p.locator("form input[name=account]").count(),1);
  assert.ok(codes[id],id+" code required");
  await p.fill("input[name=account]",id);
  await p.fill("input[name=passcode]",codes[id]);
  await p.getByRole("button",{name:/Sign in/}).click();
  await p.waitForSelector("nav.rail");
  pages[id]=p;
  return p;
}
async function visit(id,path){
  const p=await pageFor(id);
  const response=await p.goto(origin+path);
  assert.equal(response.status(),200,id+" "+path);
  assert.equal(new URL(p.url()).origin,origin);
  return p;
}
const team = (tab,team="owls")=>"/?"+new URLSearchParams({view:"teams",team,tab});
const staff="/?view=staff";
async function assertText(p,...expected){
  const text=await p.locator("main").innerText();
  for(const item of expected)assert.ok(text.includes(item),ids.get(p)+" missing "+item);
}
async function shot(p,name){
  assert.equal(new URL(p.url()).origin,origin);
  assert.equal(await p.locator("input[name=passcode]").count(),0);
  await p.setViewportSize(size);
  await p.mouse.move(1,1);
  await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0);});
  const {height,width,heading}=await p.evaluate(()=>({
    height:document.documentElement.scrollHeight,
    width:document.documentElement.scrollWidth,
    heading:document.querySelector("h1")?.textContent
  }));
  const file=name+"-390.png";
  try{
    if(height>size.height)await p.setViewportSize({...size,height});
    await p.screenshot({path:resolve(out,file)});
    log.shots.push({id:ids.get(p),file,path:p.url().slice(origin.length),width,height,heading});
    assert.equal(width,size.width,name+" overflow");
  }finally{await p.setViewportSize(size);}
}
async function denied(id,path){
  const p=await pageFor(id);
  const response=await p.request.get(origin+path);
  log.denials.push({id,path,status:response.status()});
  assert.equal(response.status(),403,id+" "+path);
}
function form(p,action,teamId=null){
  return p.locator('form:has([name=action][value="'+action+'"])'+(teamId?'[method=post]:has([name=teamId][value="'+teamId+'"])':''));
}
async function reveal(f){
  assert.equal(await f.count(),1,"Expected exactly one form");
  const details=f.locator("xpath=ancestor::details");
  for(const outer of await details.all()) {
    if(await outer.getAttribute("open")===null)await outer.locator(":scope > summary").click();
  }
}
async function edit(p,f,fields,before){
  await reveal(f);
  for(const [name,v] of Object.entries(fields)){
    const el=f.locator('[name="'+name+'"]');
    if(await el.evaluate(e=>e.tagName)==="SELECT")await el.selectOption(v);
    else await el.fill(v);
  }
  if(before)await shot(p,before);
  const [response]=await Promise.all([
    p.waitForNavigation({waitUntil:"load"}),
    f.getByRole("button").click(),
  ]);
  assert.equal(response?.status(),200,"post "+JSON.stringify(Object.keys(fields)));
  assert.equal(new URL(p.url()).origin,origin);
}
const event="Shooting workshop "+nonce;
const message="Practice starts at the blue door. "+nonce;
const announcement="Bring both jerseys for team photos. "+nonce;
const opponent="Creekside "+nonce;
const drive="Away game buses "+nonce;
const registration="School skills clinic "+nonce;
const terms="I agree to collect my child at the north gate.";
const date="2027-02-13";
const schoolAssistant="Alex Reid "+nonce;
const orgAssistant="Pat Green "+nonce;
const newOrg="Prairie Schools "+nonce;
const deal="Tournament lodging "+nonce;
const savings="15% off a three-night stay";
const schoolList="/?view=registrations&team=owls";
const grants={coach:"Robin West","school-admin":"North High","org-admin":"Lake District","platform-admin":"Eagle Vision"};
try{
  for(const id of roles)await attempt(id+" dashboard and cross-role denial",async()=>{
    const p=await visit(id,staff);
    await shot(p,"staff-"+id);
    assert.equal(await p.locator(".staff-shell").count(),1);
    const text=(await p.locator("main").innerText()).toLowerCase();
    assert.ok(text.includes(grants[id].toLowerCase()));
    assert.equal(text.includes("vendor configuration"),id==="platform-admin");
    for(const other of roles.filter(x=>x!==id))await denied(id,staff+"&scope="+other);
  });
  await attempt("coach schedule entry",async()=>{
    const p=await visit("coach",team("Schedule"));
    await edit(p,form(p,"tool-event","owls"),{title:event,starts:"2027-02-09T15:30",location:"North gym"});
    await assertText(p,event,"3:30 PM","North gym");
    await shot(p,"coach-schedule");
  });
  await attempt("announcement and Engage message carry over to the team",async()=>{
    const p=await visit("coach",team("Boss Engage"));
    await edit(p,form(p,"tool-announce","owls"),{message:announcement});
    await edit(p,form(p,"tool-message","owls"),{message});
    await assertText(p,message,announcement,"Robin West");
    await shot(p,"coach-engage");
    const family=await visit("parent",team("Team home"));
    await assertText(family,message,announcement,"Robin West");
    await shot(family,"member-updates");
    const child=await visit("kid",team("Boss Engage"));
    await assertText(child,message,announcement);
    assert.doesNotMatch(await child.locator("main").innerText(),/Boss Bucks|Team funds|Registrations|Boss Stats|Post announcement/i);
    await shot(child,"minor-engage");
    const hawks=await visit("coach",team("Boss Engage","hawks"));
    const text=await hawks.locator("main").innerText();
    assert.ok(!text.includes(message)&&!text.includes(announcement)&&!text.includes("Boss Stats"));
    await shot(hawks,"coach-hawks-engage");
  });
  await attempt("scorebook, player lines, season totals, CSV and access boundaries",async()=>{
    const p=await visit("coach",team("Boss Stats"));
    await edit(p,form(p,"tool-score","owls"),{
      played:"2026-12-21",opponent,against:"20","score-mia":"16","second-mia":"5","third-mia":"4",
      "score-avery":"10","second-avery":"2","third-avery":"6"
    });
    await p.locator("summary").filter({hasText:opponent}).click();
    await assertText(p,"Player stats","Season totals",opponent,"16 points","10 points");
    await shot(p,"coach-scorebook");
    const link=p.getByRole("link",{name:/Export stats CSV/});
    const path=await link.getAttribute("href");
    assert.equal(new URL(path,origin).origin,origin);
    const download=await p.request.get(new URL(path,origin).href);
    assert.equal(download.status(),200);
    assert.match(download.headers()["content-type"],/^text\/csv/);
    assert.match(download.headers()["content-disposition"],/attachment.*\.csv/);
    const saved=resolve(out,"owls-preview.csv");
    const bytes=await download.body();
    writeFileSync(saved,bytes);
    const csv=bytes.toString("utf8");
    for(const sample of [opponent,"Mia Lane","Avery King","Season","Points","Assists","Rebounds"])assert.ok(csv.includes(sample),"CSV "+sample);
    assert.equal(csv.split("\n").filter(line=>line.includes(opponent)).length,2);
    log.export={id:"coach",path,httpStatus:download.status(),method:"GET from the rendered export link in the same browser session",file:"owls-preview.csv",lines:csv.trim().split("\n").length};
    await denied("kid",path);
    await denied("coach",team("Boss Stats","hawks")+"&download=csv");
  });
  await attempt("fundraiser setup, progress and family share link",async()=>{
    const p=await visit("coach",team("Team funds"));
    await edit(p,form(p,"tool-drive","owls"),{name:drive,goal:"875"});
    await assertText(p,"Fundraising total",drive,"$875.00","Boss Bucks balance");
    await shot(p,"coach-fundraiser");
    const family=await visit("parent","/?view=fundraising");
    await assertText(family,drive,"The Johnson Family","Coach Miller");
    const article=family.locator("article").filter({hasText:drive});
    const path=await article.getByRole("link",{name:"Open Money Board"}).getAttribute("href");
    assert.equal(await article.locator("input[readonly]").inputValue(),origin+path);
    assert.equal(new URL(path,origin).searchParams.get("kid"),"mia");
    await shot(family,"family-fundraiser");
    await denied("parent",path.replace("kid=mia","kid=leo"));
    await denied("kid",path);
  });
  await attempt("school review and role-scoped team access",async()=>{
    const p=await visit("school-admin",staff);
    await edit(p,form(p,"tool-review","owls"),{season:"Winter 2026–27",assistant:schoolAssistant,compliance:"Reviewed"});
    await assertText(p,"School fundraising","1 of 1 reviewed",schoolAssistant,"Winter 2026–27");
    assert.doesNotMatch(await p.locator("main").innerText(),/Hawks Soccer|Bears Baseball|Vendor configuration/i);
    await shot(p,"school-review");
    await denied("school-admin","/?view=registrations&team=hawks");
    await denied("school-admin",schoolList+"&kid=mia&form=winter");
  });
  await attempt("school creation, independent terms and fee, family calendar and unpaid balance",async()=>{
    const p=await visit("school-admin",staff);
    const schoolLink=p.getByRole("link",{name:"Manage registrations"});
    assert.equal(await schoolLink.getAttribute("href"),schoolList);
    await schoolLink.click();
    await edit(p,form(p,"create","owls"),{name:registration,scope:"Special event",date,fee:"32.75",fields:terms},"school-create");
    await p.locator("summary").filter({hasText:registration}).click();
    await assertText(p,registration,terms,"$32.75");
    assert.doesNotMatch(await p.locator("main").innerText(),/Mia Lane|Avery King|Jordan Lane|Download|Mark paid offline/);
    await shot(p,"school-created");
    const parent=await visit("parent","/?view=family");
    const row=parent.locator(".agenda a").filter({hasText:registration});
    assert.ok((await row.locator("time").getAttribute("datetime")).startsWith(date));
    assert.match(await row.innerText(),/Mia/);
    await shot(parent,"family-calendar");
    await row.click();
    await assertText(parent,registration,terms,"$32.75","Mia Lane");
    assert.equal(new URL(parent.url()).searchParams.get("kid"),"mia");
    await shot(parent,"parent-new-registration");
    await parent.locator('input[name="agree0"]').check();
    await parent.fill('input[name="signature"]',"Jordan Lane");
    await parent.getByRole("button",{name:"Sign registration"}).click();
    await assertText(parent,"Unpaid","available for Mia Lane on Owls Basketball");
    await shot(parent,"parent-new-unpaid");
    await visit("parent","/?view=funds");
    const feeRow=parent.locator('a.fund-entry').filter({hasText:registration});
    assert.match(await feeRow.innerText(),/Mia Lane · Owls Basketball/);
    assert.deepEqual(await feeRow.locator("dd").allTextContents(),["$32.75","$32.75","$0.00"]);
    await shot(parent,"member-itemized-fees");
  });
  await attempt("organization review, school rollup, direct settlement and disabled card processing",async()=>{
    const p=await visit("org-admin",staff);
    await edit(p,form(p,"tool-review","hawks"),{season:"Spring 2027",assistant:orgAssistant,compliance:"Follow-up required"});
    await assertText(p,"3 schools",orgAssistant,"Follow-up required","Organization fundraising","Chargebacks","No gateway is connected");
    assert.doesNotMatch(await p.locator("main").innerText(),/Vendor configuration|Discount catalog/);
    await shot(p,"organization-review");
  });
  await attempt("platform organization and pilot status",async()=>{
    const p=await visit("platform-admin",staff);
    await edit(p,form(p,"tool-org"),{name:newOrg});
    const f=p.locator("#pilots details").filter({hasText:newOrg}).locator("form");
    await edit(p,f,{pilot:"In review"});
    await assertText(p,newOrg+" · In review");
    await shot(p,"platform-pilot");
  });
  await attempt("platform-only source and catalog edit, member online Travel offer",async()=>{
    const p=await visit("platform-admin",staff);
    const source=p.locator('form:has([name=action][value=tool-vendor]):has([name=category][value=Travel])');
    await edit(p,source,{source:"Partner sample"});
    await assertText(p,"Travel · Partner sample","No vendors are connected.");
    assert.equal(await p.locator('#vendors [name=category][value="Local deals"]').count(),0);
    await edit(p,form(p,"tool-offer"),{name:deal,saving:savings,category:"Travel"});
    await assertText(p,deal,savings,"Travel · Online");
    await shot(p,"platform-catalog");
    const member=await visit("supporter-bucks","/?view=discounts&tab=deals&mode=online&category=Travel");
    await assertText(member,deal,savings);
    assert.doesNotMatch(await member.locator("main").innerText(),/Vendor configuration|Partner sample|Cox Bros/);
    await shot(member,"discount-online-travel");
    await denied("supporter-bucks",staff);
  });
  await attempt("guardian home, two separate child profiles and scoped Stat lines",async()=>{
    const p=await visit("parent","/?view=home");
    await assertText(p,"Boss Bucks Balance","My kids","Mia","Leo","Owls Basketball","Hawks Soccer","Bears Baseball",event);
    await shot(p,"member-updated-home");
    await visit("parent","/?view=kids&kid=mia");
    await assertText(p,event,registration,"Boss Stats","Mia Lane · Owls Basketball","Mia Lane · Hawks Soccer","Individual funds");
    assert.doesNotMatch(await p.locator("main").innerText(),/Bears Baseball/);
    await shot(p,"member-mia");
    await visit("parent","/?view=kids&kid=leo");
    await assertText(p,"Boss Stats","Leo Lane · Bears Baseball","Fielding clinic","Individual funds");
    assert.doesNotMatch(await p.locator("main").innerText(),/Owls Basketball|Hawks Soccer|School skills clinic|Shooting workshop/);
    await shot(p,"member-leo");
    await visit("parent",team("Roster"));
    await assertText(p,"Players","Parents","Coaches",schoolAssistant);
    assert.doesNotMatch(await p.locator("main").innerText(),/@example.invalid/);
    await shot(p,"member-roster");
    const coach=await visit("coach",team("Roster"));
    await assertText(coach,"Players","Parents","Coaches","@example.invalid",schoolAssistant);
    await shot(coach,"coach-roster");
  });
}finally{
  log.ended=new Date().toISOString();
  log.passed=log.checks.length===14&&log.checks.every(c=>c.passed)&&!log.browserErrors.length;
  save();
  await browser.close();
  console.log("Completed",log.checks.length,"checks",log.shots.length,"screens",log.denials.length,"denials. Passed",log.passed);
  if(!log.passed)process.exitCode=1;
}
