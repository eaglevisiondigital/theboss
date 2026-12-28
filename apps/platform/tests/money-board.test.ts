import {test} from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {GroupedMoneyBoard} from "../src/components/money-board/portal";
import {cartAllows,safeCart,safeBoard,parseCartCommand,rangePages,exactSubtotal,type Cart,type MoneyBoard} from "../src/lib/money-board/contracts";
import {performCartMutation,cartCookieOptions,type MoneyBoardClient} from "../src/lib/money-board/mutation";
import type {PublicFundraising} from "../src/lib/fundraising/contracts";
const id="10000000-0000-4000-8000-000000000001",path="a".repeat(48),origin="https://platform.boss.invalid";
const cart:Cart={version:1,state:"selection",currency:"USD",items:[{tile_id:id,ordinal:1,amount_minor:2501,available:true}],subtotal_minor:2501,max_tiles:50,max_total_minor:1_000_000_000,session_expires_at:"2099-01-01T00:30:00Z",reservation_expires_at:null,payment_available:false};
const board:MoneyBoard={version:2,board_id:id,generation_id:id,title:"Synthetic local board",goal_minor:100000,start_minor:2501,increment_minor:100,tile_count:100001,currency:"USD",reservation_seconds:600,max_tiles:50,tiles:[{id,ordinal:1,amount_minor:2501,state:"available",display_name:null}],progress:{scope:"money_board",verified_gross_minor:3000,confirmed_corrections_minor:101,net_raised_minor:2899,claimed_count:0,reserved_count:0,available_count:100001,pending_checkout_minor:0},payment_available:false};
const command={action:"open",request_id:id,input:{}};
const request=(body:unknown=command,providedOrigin=origin,contentType="application/json")=>new Request(`${origin}/fundraise/${path}/cart`,{method:"POST",headers:{host:"platform.boss.invalid",origin:providedOrigin,"content-type":contentType},body:typeof body==="string"?body:JSON.stringify(body)});
const client=(result:unknown=cart,error:{code?:string}|null=null):MoneyBoardClient=>({rpc:async()=>({data:result,error})});
test("cart contract reconstructs exact finite public data and strips private fields",()=>{assert.deepEqual(safeCart({...cart,email:"never-public",session_capability:"private",person_id:id}),cart);assert.equal(safeCart({...cart,subtotal_minor:2500}),null);assert.equal(safeCart({...cart,items:[...cart.items,...cart.items]}),null);assert.equal(safeCart({...cart,payment_available:true}),null);});
test("recovery retains every defined state without inventing success",()=>{for(const state of ["selection","reserved","expired","awaiting_payment","payment_pending","confirmed","failed","canceled"]as const)assert.equal(safeCart({...cart,state})?.state,state);assert.equal(safeCart({...cart,state:"paid_from_browser"}),null);});
test("MB12 confirmed cart recovery keeps the original tiles read-only and rejects edits", async () => {
  // Only the synthetic server supplies the outcome. No browser confirmation command exists.
  const open = await performCartMutation(request(), client(cart), origin, path);
  assert.ok(open.session);
  const session = open.session.value;
  const reserve = await performCartMutation(request({ ...command, request_id: crypto.randomUUID(), action: "reserve" }),
    client({ ...cart, state: "reserved", reservation_expires_at: "2099-01-01T00:10:00Z" }), origin, path, session);
  assert.equal(reserve.status, 200);
  assert.ok("cart" in reserve.body && reserve.body.cart.state === "reserved");
  const confirmed = { ...cart, state: "confirmed", items: cart.items.map(item => ({ ...item, available: false })) };
  const read = await performCartMutation(request({ ...command, request_id: crypto.randomUUID(), action: "read" }), client(confirmed), origin, path, session);
  assert.ok("cart" in read.body && read.body.cart.state === "confirmed");
  const recovered = await performCartMutation(request({ ...command, request_id: crypto.randomUUID(), action: "recover" }),
    client(confirmed), origin, path, session);
  assert.ok("cart" in recovered.body);
  assert.deepEqual(recovered.body.cart, read.body.cart);
  assert.deepEqual(recovered.body.cart, confirmed);
  assert.equal(cartAllows(cart.state, "add"), true);
  assert.equal(cartAllows(recovered.body.cart.state, "recover"), true);
  for (const action of ["add", "remove", "clear", "reserve", "prepare", "cancel", "expire"] as const) {
    assert.equal(cartAllows(recovered.body.cart.state, action), false, action);
  }
});

test("safe board protects arithmetic, generation, net and count reconciliation",()=>{assert.deepEqual(safeBoard(board),board);for(const invalid of [{...board,tiles:[{...board.tiles[0],amount_minor:2500}]},{...board,progress:{...board.progress,net_raised_minor:3000}},{...board,progress:{...board.progress,available_count:0}},{...board,generation_id:"forged"},{...board,tiles:Array(51).fill(board.tiles[0])}])assert.equal(safeBoard(invalid),null);});
test("command cannot forge destination, price, currency, capability, payment or recurring months",()=>{for(const key of ["amount_minor","currency","generation_id","campaign_id","person_id","board_id","session_capability","months","paid"])assert.equal(parseCartCommand({...command,input:{[key]:id}},path),null);for(const action of ["mark_paid","charge","refund","dispatch"])assert.equal(parseCartCommand({...command,action},path),null);assert.equal(parseCartCommand({...command,action:"toString"},path),null);});
test("prepare only accepts one-time finite donor choices",()=>{assert.ok(parseCartCommand({...command,action:"prepare",input:{display_name:"Synthetic",anonymous:true,fee_cover:false}},path));assert.equal(parseCartCommand({...command,action:"prepare",input:{display_name:"Synthetic",card_number:"x"}},path),null);assert.equal(parseCartCommand({...command,action:"prepare",input:{display_name:"Synthetic",anonymous:"true"}},path),null);});
test("huge-board range shortcuts bounded and preserve first/current/last",()=>{for(const current of [0,9999,500000,999999]){const pages=rangePages(current,1_000_000);assert(pages.length<=9);assert(pages.includes(current));assert.equal(pages[0],0);assert.equal(pages.at(-1),999999);}assert.equal(rangePages(10,20).length,20);});
test("subtotal uses integer arithmetic beyond floating accumulation limits",()=>{assert.equal(exactSubtotal([{...cart.items[0],amount_minor:Number.MAX_SAFE_INTEGER},{...cart.items[0],amount_minor:2}]),9007199254740993n);});
test("open generates only an HttpOnly server cookie; public response excludes bearer",async()=>{let calls=0;let internal="";const rpc:MoneyBoardClient={rpc:async(name,args)=>{assert.equal(name,"boss_money_board_cart");calls++;internal=String(args.session_capability);assert.match(internal,/^[a-f0-9]{64}$/);return{data:{...cart,private_contact:"hidden",session_capability:internal},error:null};}};const result=await performCartMutation(request(),rpc,origin,path);assert.equal(result.status,200);assert.equal(calls,1);assert.equal(result.session?.value,internal);assert.doesNotMatch(JSON.stringify(result.body),new RegExp(internal));assert.deepEqual(cartCookieOptions(path,cart.session_expires_at),{secure:true,httpOnly:true,sameSite:"strict",path:`/fundraise/${path}`,expires:new Date(cart.session_expires_at)});});
test("same-origin/JSON/body/path violations rejected before RPC",async()=>{const noCall:MoneyBoardClient={rpc:()=>{throw Error("RPC must not run");}};for(const r of [request(command,"https://evil.invalid"),request(command,origin,"text/plain"),request("{")])assert.notEqual((await performCartMutation(r,noCall,origin,path)).status,200);assert.equal((await performCartMutation(request(),noCall,origin,"../")).status,403);assert.equal((await performCartMutation(request({...command,input:{path:"b".repeat(48)}}),noCall,origin,path)).status,422);});
test("recover requires existing server cookie and never renews fixed lifetime",async()=>{assert.equal((await performCartMutation(request({...command,action:"recover"}),client(),origin,path)).status,404);const result=await performCartMutation(request({...command,action:"recover"}),client(),origin,path,"b".repeat(64));assert.equal(result.status,200);assert.equal(result.session,null);assert.equal((await performCartMutation(request(),client(),origin,path,"invalid")).status,404);});
test("unknown RPC error remains safe without a new checkout or reflected values",async()=>{const result=await performCartMutation(request(),client(null,{code:"secret-details"}),origin,path);assert.equal(result.status,503);assert.equal(result.session,null);assert.doesNotMatch(JSON.stringify(result.body),/secret-details/);});
test("real grouped component renders approved controls, net progress and zero payment collection",()=>{const data={campaign:{name:"Synthetic team support",organization_name:"Synthetic Falcons",currency:"USD",allow_anonymous:true,allow_fee_cover:false},fundraiser:{display_name:"Synthetic athlete",team_name:"Synthetic Falcons"},supporters:[]}as unknown as PublicFundraising;const html=renderToStaticMarkup(createElement(GroupedMoneyBoard,{initial:board,data,path}));for(const text of ["<small>THE</small>","MONEY","BOARD","DONATE","SPIN","Jump to Amount","Review Cart","NET RAISED","$28.99","PAYMENTS DISABLED"])assert.ok(html.includes(text),text);assert.match(html,/aria-haspopup="menu"/);assert.match(html,/role="menuitemradio"/);assert.match(html,/aria-live="polite"/);assert.doesNotMatch(html,/name="(?:card|cvv|account_number|routing_number)"|localStorage|Mark paid/i);});

test("nonaligned starting amounts never render outside their labeled range",()=>{const data={campaign:{name:"Synthetic",organization_name:"Synthetic",currency:"USD",allow_anonymous:true,allow_fee_cover:false},supporters:[]}as unknown as PublicFundraising;const initial:MoneyBoard={...board,tiles:Array.from({length:50},(_,n)=>({id:`10000000-0000-4000-8000-${String(n+1).padStart(12,"0")}`,ordinal:n+1,amount_minor:2501+n*100,state:"available"as const,display_name:null}))};const html=renderToStaticMarkup(createElement(GroupedMoneyBoard,{initial,data,path}));assert.equal((html.match(/<button class="tile(?: large-amount)?"/g)??[]).length,25);assert.match(html,/\$25\.01–\$49\.01/);assert.doesNotMatch(html,/data-ordinal="26"/);});

test("board projection rejects duplicate ordinals even with different tile IDs and enforces 8–10 minutes", () => {
 const duplicate = {...board.tiles[0],id:"10000000-0000-4000-8000-000000000002"};
 assert.equal(safeBoard({...board,tiles:[board.tiles[0],duplicate]}),null);
 assert.equal(safeCart({...cart,items:[cart.items[0],{...cart.items[0],tile_id:duplicate.id}],subtotal_minor:5002}),null);
 for (const duration of [480,540,600]) assert.equal(safeBoard({...board,reservation_seconds:duration})?.reservation_seconds,duration);
 for (const duration of [479,601]) assert.equal(safeBoard({...board,reservation_seconds:duration}),null);
});

test("Money Board Deals navigation reaches the signed member offers route", () => {
 const data={campaign:{name:"Synthetic",organization_name:"Synthetic",currency:"USD",allow_anonymous:true,allow_fee_cover:false},supporters:[]}as unknown as PublicFundraising;
 const html=renderToStaticMarkup(createElement(GroupedMoneyBoard,{initial:board,data,path}));
 assert.match(html, /href="\/app\/boss-bucks\/deals"[^>]*>/);
});
