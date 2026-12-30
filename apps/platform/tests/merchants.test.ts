import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { parseMerchantCommand, merchantQuery, merchantPageLink } from "../src/lib/merchants/input";
import { validMerchantData, validMerchantTerms, validMerchantReceipt, type MerchantData } from "../src/lib/merchants/contracts";
import { performMerchantMutation, merchantFailure, type MerchantClient } from "../src/lib/merchants/mutation";
import { MerchantPortal, RedemptionConsole } from "../src/components/merchants/portal";
import { MerchantDirectory } from "../src/components/merchants/discovery";
import { MerchantSales } from "../src/components/merchants/sales";
import { MerchantRedemptionInstructions } from "../src/components/merchants/redemption-method";
import { TermsSummary } from "../src/components/merchants/shared";
import { safeNotificationDestination, projectNotificationData } from "../src/lib/notifications/input";
import { emptyNotifications } from "../src/lib/notifications/contracts";
const id="80000000-0000-4000-8000-000000000001",other="80000000-0000-4000-8000-000000000002",origin="https://platform.boss.invalid";
const command={action:"token.redeem",request_id:id,input:{merchant_id:id,location_id:other,capability:"c".repeat(64)}};
const terms={title:"Synthetic discount",description:"Synthetic terms",offer_type:"percentage_off",discount_bps:1250,qualification:"none",exclusions:"Synthetic exclusions",stacking:"none"};
const router:AppRouterInstance={bfcacheId:"merchant-test",back(){},forward(){},push(){},replace(){},refresh(){},prefetch(){}};
const render=(node:ReturnType<typeof createElement>)=>renderToStaticMarkup(createElement(AppRouterContext.Provider,{value:router},node));
const request=(body:unknown,source=origin)=>new Request(`${origin}/app/merchants/mutate`,{method:"POST",headers:{host:"platform.boss.invalid",origin:source,"content-type":"application/json"},body:JSON.stringify(body)});
test("redemption binds merchant/location proof and rejects client membership, actor and financial assertions",()=>{
 assert.ok(parseMerchantCommand(command));for(const k of ["actor_id","person_id","membership_id","source_id","role","paid","wallet_id","payment_id","amount_minor","household_id","organization_id","team_id"])assert.equal(parseMerchantCommand({...command,input:{...command.input,[k]:id}}),null);
 for(const capability of [null,"short",["c".repeat(64)],"c".repeat(65),"G".repeat(64)])assert.equal(parseMerchantCommand({...command,input:{...command.input,capability}}),null);
});
test("finite actions exclude merchant billing, retail tender, partner feeds and session impersonation",()=>{for(const action of ["merchant.subscribe","merchant.invoice","merchant.mark_paid","retail.purchase","wallet.redeem","partner.sync","user.impersonate"])assert.equal(parseMerchantCommand({...command,action}),null);});
test("typed merchant input rejects malformed IDs, active content, control characters and duplicate target locations",()=>{
 const c={action:"offer.create",request_id:id,input:{merchant_id:id,family_id:other,location_ids:[id],weekdays:[0,6],title:"Synthetic",offer_type:"percentage_off",qualification:"none",stacking:"none",starts_at:"2026-10-08T00:00:00Z",ends_at:"2026-11-08T00:00:00Z",location_policy:"selected"}};assert.ok(parseMerchantCommand(c));
 for(const changes of [{merchant_id:"forged"},{location_ids:[id,id]},{location_ids:[]},{weekdays:[7]},{weekdays:[0,0]},{title:"<script>"},{title:"bad\u0000text"},{discount_bps:1.5}])assert.equal(parseMerchantCommand({...c,input:{...c.input,...changes}}),null);
});
test("market and offer pagination use separate validated cursors and bounded literal prefix searches",()=>{
 assert.deepEqual(merchantQuery({market_id:id,directory_after:other,after:id,after_location_id:other,search:"Synthetic",category:""},"consumer"),{mode:"consumer",market_id:id,after:id,after_location_id:other,directory_after:other,search:"Synthetic"});
 for(const search of ["%","_","<","x\u0000", "x".repeat(81)])assert.equal(merchantQuery({search},"consumer"),null);
 for(const k of ["merchant_id","location_id","market_id","market_after","directory_after"])assert.equal(merchantQuery({[k]:[id]},"portal"),null);
});
test("merchant projections fail closed on malformed economics, scope and private contact/session fields",()=>{
 assert.ok(validMerchantData({mode:"consumer",items:[],offers:[],categories:[{key:"custom_category",name:"New category"}]}));assert.ok(validMerchantTerms(terms));
 for(const t of [{...terms,discount_bps:10001},{...terms,offer_type:"fixed_amount_off"},{...terms,qualification:"minimum_amount"},{...terms,email:"PRIVATE"}])assert.equal(validMerchantTerms(t),false);
 for(const field of ["password","session","auth_token","credential","email","household_id","sports_records","wallet_balance"])assert.equal(validMerchantData({items:[{id,name:"Synthetic",[field]:"PRIVATE"}]}),false);
 assert.equal(validMerchantData({offers:[{family_id:id,terms}]}),false);assert.equal(validMerchantData({items:Array(51).fill({id,name:"Synthetic"})}),false);assert.equal(validMerchantData({can_review:"true"}),false);
});
test("mutation receipts allow safe terms and immutable receipts while excluding secret or actor expansion",()=>{assert.ok(validMerchantReceipt({action:"token.verify",replayed:false,valid:true,title:terms.title,terms,remaining_uses:2},"token.verify"));for(const extra of [{capability:"PRIVATE"},{person_id:id},{email:"PRIVATE"},{debug:"PRIVATE"}])assert.equal(validMerchantReceipt({action:"token.redeem",replayed:false,...extra},"token.redeem"),false);});
test("cross-origin merchant mutation and oversized JSON are denied before RPC",async()=>{
 const client={rpc:()=>{throw new Error("Must not call");}} as unknown as MerchantClient;
 assert.equal((await performMerchantMutation(request(command,"https://evil.invalid"),client,origin)).status,403);
 assert.equal((await performMerchantMutation(request({...command,input:{...command.input,padding:"x".repeat(33000)}}),client,origin)).status,422);
});
test("merchant writes require a currently verified account and report safe errors",async()=>{
 const client={auth:{getUser:async()=>({data:{user:null},error:null})},rpc:()=>{throw new Error("Must not call");}} as unknown as MerchantClient;
 assert.equal((await performMerchantMutation(request(command),client,origin)).status,401);
 for(const code of ["PT403","PT404","PT409","23514","23505","PRIVATE_DATABASE_DETAIL"])assert.doesNotMatch(JSON.stringify(merchantFailure(code)),/23514|23505|PRIVATE_DATABASE_DETAIL/);
});
test("listing-only public directory exposes no member economics, roles or redemption form",()=>{
 const html=render(createElement(MerchantDirectory,{data:{items:[{id,name:"Synthetic listing",status:"active",description:"Listing only",category:"custom_category",locations:[]}],categories:[{key:"custom_category",name:"Configured category"}]}}));
 assert.match(html,/Synthetic listing|Listing only|Configured category|Initial merchant|initial merchant/i);assert.doesNotMatch(html,/Synthetic discount|12.5%|Redeem offer|One-time member redemption code|Assign operational access/);
});
test("location-scoped workspace links retain the exact location and show no company grants",()=>{
 const html=render(createElement(MerchantPortal,{data:{merchants:[{id,name:"Synthetic",status:"active",preferred_location_id:other}],categories:[]}}));assert.ok(html.includes(`merchant_id=${id}&amp;location_id=${other}`));
 const restricted=render(createElement(MerchantPortal,{data:{restricted:true,merchant:{id,name:"PRIVATE",status:"active"},can_access:true}}));assert.doesNotMatch(restricted,/PRIVATE|Assign operational access|ownership/);
});
test("shared corporate offers hide global editing from local editors",()=>{
 const data:MerchantData={merchant:{id,name:"Synthetic",status:"active",claim_state:"reviewed"},can_offers:true,offers:[{id:other,family_id:id,terms,weekly_special:false,weekdays:[0,1],starts_at:"2026-10-08T00:00:00Z",ends_at:"2026-12-01T00:00:00Z",usage_limit:2,reset_period:"lifetime",can_global_edit:false}]};
 const html=render(createElement(MerchantPortal,{data,merchantId:id,locationId:other}));assert.doesNotMatch(html,/Pause revision|Archive revision|Submit for review/);
});
test("a confirmed draft-to-review projection renders its review form without changing offer terms",()=>{
 const offer={id:other,family_id:id,terms,revision:1,weekly_special:false,weekdays:[0,1,2,3,4,5,6],starts_at:"2026-10-08T00:00:00Z",ends_at:"2026-10-08T12:05:00Z",usage_limit:2,reset_period:"lifetime",can_global_edit:true};
 const base:MerchantData={merchant:{id,name:"Synthetic",status:"active",claim_state:"unclaimed"},can_offers:true,can_review:true};
 const project=(state:string,canReview=true):MerchantData=>({...base,can_review:canReview,offers:[{...offer,state}]});
 for(const state of ["draft","pending_review","published","paused","archived"]){
  const data=project(state);assert.ok(validMerchantData(data));
  const html=render(createElement(MerchantPortal,{data,merchantId:id}));
  assert.match(html,/Synthetic discount|12\.5% off/);assert.match(html,/2<!-- --> uses|2 uses/);
  assert.equal(html.includes("Record offer review"),state==="pending_review");
 }
 const restrictedReview=render(createElement(MerchantPortal,{data:project("pending_review",false),merchantId:id}));
 assert.doesNotMatch(restrictedReview,/Record offer review|Approve publication/);
});
test("clerk confirmation starts with code verification and hides redeem until verified",()=>{
 const html=render(createElement(RedemptionConsole,{merchantId:id,locationId:other,busy:false,act:async()=>null}));assert.match(html,/Verify current eligibility|type="password"|autoComplete="off"/i);assert.doesNotMatch(html,/>Confirm redemption once</);
});
test("percentage and fixed terms use basis points and currency minor digits",()=>{
 assert.match(renderToStaticMarkup(createElement(TermsSummary,{terms})),/12.5% off/);
 const fixed={...terms,offer_type:"fixed_amount_off",discount_bps:undefined,currency:"JPY",amount_minor:500};const html=renderToStaticMarkup(createElement(TermsSummary,{terms:fixed}));assert.match(html,/500/);assert.doesNotMatch(html,/5\.00/);
});
test("regional manager reassignment is per-opportunity while platform grants stay separate",()=>{
 const data:MerchantData={can_assign:false,leads:[{id,name:"Synthetic lead",market_id:other,state:"new",source:"Synthetic referral",rep_id:id,manager_id:other,merchant_id:null,version:1,can_reassign:true,activities:[]}]};
 const html=render(createElement(MerchantSales,{data}));assert.match(html,/Reassign opportunity/);assert.doesNotMatch(html,/Platform sales assignments|Create exact sales assignment/);
});
test("merchant notifications accept only canonical merchant destinations and preserve organization boundaries",()=>{
 assert.equal(safeNotificationDestination(`/app/merchants?merchant_id=${id}`),`/app/merchants?merchant_id=${id}`);assert.equal(safeNotificationDestination("/app/merchant-sales"),"/app/merchant-sales");
 for(const v of [`/app/merchants?merchant_id=${id}&person_id=${other}`,"https://evil.invalid/app/merchants","/app/merchant-sales?role=admin"])assert.equal(safeNotificationDestination(v),null);
 const n={id,organization_id:null,team_id:null,category:"communications",event_type:"merchant.approved",title:"Merchant review updated",body:"Review in Boss.",destination:`/app/merchants?merchant_id=${other}`,created_at:"2026-10-08T00:00:00Z",read_at:null};
 assert.equal(projectNotificationData({...emptyNotifications,notifications:[n]})?.notifications.length,1);
 assert.equal(projectNotificationData({...emptyNotifications,notifications:[{...n,event_type:"attendance.requested"}]})?.notifications.length,0);
 assert.equal(projectNotificationData({...emptyNotifications,notifications:[{...n,team_id:id}]})?.notifications.length,0);
});

test("merchant paging preserves finite filters and omits secrets and empty optional context",()=>{
 const query=merchantQuery({market_id:id,location_id:"",search:"Synthetic",category:"restaurants",favorites:"true"},"consumer"); assert.ok(query);
 const link=merchantPageLink({...query,capability:"untrusted-proof",session:"private"},{after:other,after_location_id:id});
 const params=new URLSearchParams(link.slice(1)); assert.equal(params.get("market_id"),id); assert.equal(params.get("search"),"Synthetic"); assert.equal(params.get("favorites"),"true"); assert.equal(params.get("after"),other); assert.equal(params.has("capability"),false); assert.equal(params.has("session"),false); assert.equal(params.has("location_id"),false);
});

test("merchant profile settings accept exact text, numeric, mixed, and honor redemption methods", () => {
 const edit = { action: "merchant.edit", request_id: id, input: { merchant_id: id, expected_version: 1 } };
 assert.ok(parseMerchantCommand(edit));
 for (const method of [
  { redemption_method: "text", redemption_code: "sAVE" },
  { redemption_method: "numeric", redemption_code: "0042" },
  { redemption_method: "mixed", redemption_code: "Save42" },
  { redemption_method: "honor" },
 ]) {
  const input = { ...edit.input, ...method };
  assert.deepEqual(parseMerchantCommand({ ...edit, input })?.input, input);
 }
 for (const method of [
  { redemption_code: "0042" },
  { redemption_method: "text" },
  { redemption_method: "text", redemption_code: "42" },
  { redemption_method: "numeric", redemption_code: 42 },
  { redemption_method: "mixed", redemption_code: "LETTERS" },
  { redemption_method: "mixed", redemption_code: "A-1" },
  { redemption_method: "mixed", redemption_code: "A1\n" },
  { redemption_method: "text", redemption_code: " SAVE" },
  { redemption_method: "numeric", redemption_code: "0042 " },
  { redemption_method: "text", redemption_code: "A".repeat(33) },
  { redemption_method: "honor", redemption_code: null },
  { redemption_method: "honor", redemption_code: "A1" },
 ]) assert.equal(parseMerchantCommand({ ...edit, input: { ...edit.input, ...method } }), null);
 assert.equal(parseMerchantCommand({ ...command, input: { ...command.input, capability: "Save42" } }), null);
 assert.equal(parseMerchantCommand({ ...edit, input: { ...edit.input, location_id: other, redemption_method: "honor" } }), null);
});

test("offer codes only pass the authorized portal and canonical intent receipt contracts", () => {
 const merchant = { id, name: "Synthetic merchant", status: "active" };
 const method = { kind: "numeric", code: "0042" };
 const intent = { action: "intent.create", replayed: false, intent_id: id, expires_at: "2026-12-02T00:05:00Z" };
 assert.ok(validMerchantReceipt({ ...intent, redemption_method: method }, "intent.create"));
 assert.ok(validMerchantReceipt({ ...intent, redemption_method: { kind: "honor" } }, "intent.create"));
 assert.equal(validMerchantReceipt({ ...intent, redemption_method: { ...method, guardian_id: id } }, "intent.create"), false);
 assert.equal(validMerchantReceipt({ ...intent, intent_id: undefined, redemption_method: method }, "intent.create"), false);
 assert.equal(validMerchantReceipt({ action: "token.verify", replayed: false, valid: true, redemption_method: method }, "token.verify"), false);
 assert.ok(validMerchantData({ mode: "portal", merchant, can_manage: true, redemption_method: method }));
 for (const mode of ["consumer", "sales", "public"]) {
  assert.equal(validMerchantData({ mode, merchant, can_manage: true, redemption_method: method }), false);
 }
 assert.equal(validMerchantData({ mode: "portal", merchant, can_manage: false, redemption_method: method }), false);
 assert.equal(validMerchantData({ items: [{ ...merchant, redemption_method: method }] }), false);
 assert.equal(validMerchantData({ items: [{ ...merchant, redemption_code: method.code }] }), false);
});

test("company managers get merchant method settings and separate eligibility instructions", () => {
 const data: MerchantData = { mode: "portal", merchant: { id, name: "Synthetic", status: "active", version: 1 }, can_manage: true,
  redemption_method: { kind: "mixed", code: "Save42" } };
 const manager = render(createElement(MerchantPortal, { data, merchantId: id }));
 assert.match(manager, /Save redemption method/);
 assert.match(manager, /Honor offer without a code/);
 assert.match(manager, /value="Save42"/);
 const clerk = render(createElement(MerchantPortal, { data: { ...data, can_manage: false, can_redeem: true }, merchantId: id, locationId: other }));
 assert.match(clerk, /Verify current eligibility/);
 assert.doesNotMatch(clerk, /Save redemption method|Save42/);
 assert.match(renderToStaticMarkup(createElement(MerchantRedemptionInstructions, { method: { kind: "numeric", code: "0042" } })), /<strong>0042<\/strong>/);
 assert.match(renderToStaticMarkup(createElement(MerchantRedemptionInstructions, { method: { kind: "honor" } })), /honors the offer without a code/);
});

const recognition = {
  page: 1, has_more: false,
  rows: [{ name: "Sam", confirmed: 32 }, { name: "Riley", confirmed: 3 }],
};
const staffPortal: MerchantData = {
  mode: "portal", merchant: { id, name: "Synthetic bakery", status: "active" },
  can_view_staff_recognition: true, staff_recognition: recognition,
};

test("staff recognition is limited to an authorized merchant portal", () => {
  assert.ok(validMerchantData(staffPortal));
  for (const change of [
    { mode: "consumer" }, { mode: "sales" }, { mode: "public" }, { merchant: undefined },
    { can_view_staff_recognition: false, can_redeem: true }, { can_view_staff_recognition: undefined },
    { restricted: true }, { unavailable: true },
  ]) {
    const data = { ...staffPortal, ...change };
    assert.equal(validMerchantData(data), false);
    const html = render(createElement(MerchantPortal, { data, merchantId: id }));
    assert.doesNotMatch(html, /Staff recognition|Riley/);
  }
  assert.equal(validMerchantData({ items: [{ ...staffPortal.merchant, staff_recognition: recognition }] }), false);
  assert.equal(validMerchantReceipt({ action: "token.redeem", replayed: false, staff_recognition: recognition }, "token.redeem"), false);
});

test("staff recognition rejects private fields, unsafe labels and invalid counts or pages", () => {
  const row = recognition.rows[0];
  for (const change of [
    ...[0, -1, 1.5, "2", Number.MAX_SAFE_INTEGER + 1].map(confirmed => ({ confirmed })),
    ...["", " ", "x".repeat(121), "<tag>", "Sam\n", "person@example.invalid", "555-0100"].map(name => ({ name })),
    ...["clerk_id", "person_id", "member_id", "capability", "phone", "terms"].map(key => ({ [key]: id })),
  ]) {
    assert.equal(validMerchantData({ ...staffPortal, staff_recognition: { ...recognition, rows: [{ ...row, ...change }] } }), false);
  }
  for (const change of [{ page: 0 }, { page: 1000000 }, { has_more: true }, { has_more: "yes" }, { rows: Array(26).fill(row) }, { member_id: id }]) {
    assert.equal(validMerchantData({ ...staffPortal, staff_recognition: { ...recognition, ...change } }), false);
  }
});

test("the workspace shows clerk counts in ledger order, independently of recent history", () => {
  const html = render(createElement(MerchantPortal, {
    data: { ...staffPortal, redemptions: [], can_redeem: true }, merchantId: id,
  }));
  assert.match(html, /href="#staff-recognition">Staff recognition/);
  assert.match(html, /All locations · All time/);
  assert.match(html, /Corrected redemptions are excluded/);
  assert.match(html, /<th scope="col">Confirmed redemptions<\/th>/);
  assert.match(html, /<th scope="row">Sam<\/th><td>32<\/td>.*<th scope="row">Riley<\/th><td>3<\/td>/);
  assert.doesNotMatch(html, /Next page|Previous page/);
});

test("empty recognition and missing recognition are different portal states", () => {
  const data = { ...staffPortal, staff_recognition: { ...recognition, rows: [] } };
  assert.ok(validMerchantData(data));
  assert.match(render(createElement(MerchantPortal, { data, merchantId: id })), /No confirmed redemptions to show yet/);
  const legacy = { mode: "portal", merchant: staffPortal.merchant, can_redeem: true };
  assert.ok(validMerchantData(legacy));
  assert.doesNotMatch(render(createElement(MerchantPortal, { data: legacy, merchantId: id })), /Staff recognition/);
});

test("staff pages retain the selected merchant and location and reject invalid page requests", () => {
  const data = {
    ...staffPortal, locations: [{ id: other, name: "West bakery", address: "1 Example St", city: "Sample", postal_code: "00000", timezone: "UTC" }],
    staff_recognition: { page: 2, has_more: true, rows: Array(25).fill(recognition.rows[0]) },
  };
  assert.ok(validMerchantData(data));
  const html = render(createElement(MerchantPortal, { data, merchantId: id, locationId: other }));
  assert.match(html, /West bakery · All time/);
  for (const page of [1, 3]) {
    assert.ok(html.includes(`?merchant_id=${id}&amp;location_id=${other}&amp;staff_page=${page}#staff-recognition`));
  }
  const company = render(createElement(MerchantPortal, { data, merchantId: id }));
  assert.ok(company.includes(`?merchant_id=${id}&amp;staff_page=3#staff-recognition`));
  const input = { merchant_id: id, location_id: other, staff_page: "2" };
  assert.deepEqual(merchantQuery(input, "portal"), { ...input, mode: "portal", staff_page: 2 });
  for (const staff_page of ["0", "-1", "1.5", "1e2", "1000000", ["2"]]) {
    assert.equal(merchantQuery({ ...input, staff_page }, "portal"), null);
  }
  assert.equal(merchantQuery({ staff_page: "1" }, "portal"), null);
  assert.equal(merchantQuery(input, "consumer"), null);
  assert.equal(merchantQuery(input, "sales"), null);
});
