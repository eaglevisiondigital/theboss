"use client";
import { fundraisingFetch, fundraisingClientRendered, fundraisingClientDiagnostic } from "@/lib/fundraising/diagnostics-client";
import { fundraisingOperation } from "@/lib/fundraising/diagnostics";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { money, currencyDigits, minorAmount, type PublicFundraising } from "@/lib/fundraising/contracts";
import { rangePages, safeBoard, safeCart, type MoneyBoard, type Cart, type CartCommand, type BoardTile } from "@/lib/money-board/contracts";
import { RangePicker } from "./range-picker";

function tileMoney(amount:number,currency:string){return new Intl.NumberFormat("en-US",{style:"currency",currency,minimumFractionDigits:0,maximumFractionDigits:currencyDigits(currency)}).format(amount/10**currencyDigits(currency));}
const iconPaths: Record<string, React.ReactNode> = {
  heart: <path d="M12 21 3.3 12.5C-2.5 6.4 5.6-1.5 12 5.6c6.4-7.1 14.5.8 8.7 6.9Z" />,
  spin: <>
   <circle cx="12" cy="13" r="9.8" strokeWidth="1.55"/>
   <g fill="currentColor" stroke="none">
    {[0, 60, 120, 180, 240, 300].map(angle =>
     <path key={angle} d="M12 13V4.9a8.1 8.1 0 0 1 4.05 1.09Z" transform={`rotate(${angle} 12 13)`} />)}
    <path d="M9.6.4h4.8L12 6.6Z"/>
   </g>
   <circle cx="12" cy="13" r="1.8" fill="currentColor" strokeWidth=".6"/>
  </>,
  deals: <><path d="m2.8 12.2 9.1-9a2 2 0 0 1 1.4-.6h6.1a2 2 0 0 1 2 2v6.1a2 2 0 0 1-.6 1.4l-9.1 9a2 2 0 0 1-2.8 0l-6.1-6.1a2 2 0 0 1 0-2.8Z"/><circle cx="16.8" cy="7.1" r="1.3"/></>,
  coins: <>
   <ellipse cx="14.7" cy="5.1" rx="7" ry="3"/>
   <path d="M7.7 5.1v3.2c0 1.7 3.1 3 7 3s7-1.3 7-3V5.1m0 3.2v3.2c0 1.6-3 2.9-6.3 3m6.3-3v3.3c0 1.5-2.8 2.8-6.3 3"/>
   <ellipse cx="8.9" cy="13.7" rx="6.5" ry="2.9"/>
   <path d="M2.4 13.7v5c0 1.6 2.9 2.9 6.5 2.9s6.5-1.3 6.5-2.9v-5m-13 2.5c0 1.6 2.9 2.9 6.5 2.9s6.5-1.3 6.5-2.9"/>
  </>,
  home: <path d="m2 11 9-8a1.5 1.5 0 0 1 2 0l9 8m-2-1v10a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1V10"/>,
  account: <><circle cx="12" cy="7" r="4.2"/><path d="M3.7 21a8.3 7.3 0 0 1 16.6 0Z"/></>,
  teams: <><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20a6.5 6.2 0 0 1 13 0ZM5.3 6a2.8 2.8 0 0 0 0 5.5M4.6 14A4.7 4.7 0 0 0 1 18.7M18.7 6a2.8 2.8 0 0 1 0 5.5m.7 2.5a4.7 4.7 0 0 1 3.6 4.7"/></>,
  next: <path d="m9 5 7 7-7 7"/>,
  check: <path d="m5 12 4.5 4.5L19 7"/>,
  down: <path d="m4 8 8 8 8-8"/>,
};
function Icon({kind}:{kind:string}) {
 return <svg viewBox="0 0 24 24" aria-hidden="true">{iconPaths[kind]}</svg>;
}
export function GroupedMoneyBoard({initial,data,path,source="participant_share",legacy,diagnosticId}:{initial:MoneyBoard;data:PublicFundraising;path:string;source?:"qr"|"participant_share";legacy?:React.ReactNode;diagnosticId?:string}) {
 useEffect(()=>fundraisingClientRendered(diagnosticId,"src/components/money-board/portal.tsx"),[diagnosticId]);
 const [board,setBoard]=useState(initial),[cart,setCart]=useState<Cart|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("Recovering your cart…"),[mode,setMode]=useState("donate"),[candidate,setCandidate]=useState<Pick<BoardTile,"id"|"ordinal"|"amount_minor">|null>(null),[jumpOpen,setJumpOpen]=useState(false),[jump,setJump]=useState(""),[menu,setMenu]=useState(false),[now,setNow]=useState(0),[page,setPage]=useState(Number((BigInt(initial.tiles[0]?.amount_minor??initial.start_minor)-(BigInt(initial.start_minor)-1n)/(BigInt(initial.increment_minor)*50n)*(BigInt(initial.increment_minor)*50n)-1n)/(BigInt(initial.increment_minor)*50n)));
 const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLElement|null>(null),pending=useRef<{body:string;action:string}|null>(null),opened=useRef(false),sequence=useRef(0),currentAfter=useRef((initial.tiles[0]?.ordinal??1)-1),[retry,setRetry]=useState(false),[reviewOpen,setReviewOpen]=useState(false),expiryRead=useRef("");
 const hasEditableCart=cart!==null&&!["confirmed","payment_pending","awaiting_payment","reserved"].includes(cart.state);
 const currency=board.currency,selected=new Set(cart?.items.map(i=>i.tile_id)??[]),total=cart?.subtotal_minor??0,locked=cart!==null&&["reserved","awaiting_payment","payment_pending"].includes(cart.state),pendingPayment=cart?.state==="payment_pending";
 const span=BigInt(board.increment_minor)*50n,base=(BigInt(board.start_minor)-1n)/span*span,last=BigInt(board.start_minor)+BigInt(board.tile_count-1)*BigInt(board.increment_minor),pages=Number((last-base+span-1n)/span);
 function pageBounds(p:number){const first=p===0?0:Number((base+BigInt(p)*span-BigInt(board.start_minor))/BigInt(board.increment_minor))+1;const end=Math.min(board.tile_count-1,Number((base+BigInt(p+1)*span-BigInt(board.start_minor))/BigInt(board.increment_minor)));return {first,end,label:`${money(board.start_minor+first*board.increment_minor,currency)}–${money(board.start_minor+end*board.increment_minor,currency)}`};}
 const navigate=useCallback(async(after:number,nextPage:number)=>{const ticket=++sequence.current;try{const response=await fundraisingFetch(`/fundraise/${path}/board?after=${after}`,{cache:"no-store"},"board.read"),result=await response.json(),next=safeBoard(result.board);if(!response.ok||!next){setMessage("The board could not be refreshed. Your cart is preserved.");return;}if(ticket!==sequence.current)return;setBoard(next);currentAfter.current=after;setPage(nextPage);const url=new URL(window.location.href);url.searchParams.set("after",String(after));history.replaceState(history.state,"",url);setMessage("Amount range updated. Your cart is preserved.");}catch{setMessage("The board could not be refreshed. Your cart is preserved.");}},[path]);
 const mutate=useCallback(async(action:CartCommand["action"],input:Record<string,string|boolean>={},repeat=false)=>{
  if(pending.current&&!repeat){setMessage("Retry the original request before another change.");return;}const command=repeat&&pending.current?pending.current:{body:JSON.stringify({action,request_id:crypto.randomUUID(),input}),action};pending.current=command;setBusy(true);setRetry(false);
  try{const response=await fundraisingFetch(`/fundraise/${path}/cart`,{method:"POST",headers:{"content-type":"application/json"},body:command.body,cache:"no-store"},fundraisingOperation(command.action,true)),result=await response.json();if(!response.ok){if(response.status<500){pending.current=null;setRetry(false);}else setRetry(true);setMessage(result.error??"The cart could not be confirmed.");return;}const next=safeCart(result.cart);if(!next){fundraisingClientDiagnostic({stage:"contract_rejected",observedAt:"src/components/money-board/portal.tsx",classification:"contract-rejected"});setRetry(true);setMessage("The cart could not be confirmed. Retry the original request.");return;}fundraisingClientDiagnostic({stage:"response_accepted",observedAt:"src/components/money-board/portal.tsx",operation:fundraisingOperation(command.action,true),classification:"confirmed-success"});pending.current=null;setCart(next);if(["reserve","cancel","expire","recover","revalidate"].includes(command.action)){try{const boardResponse=await fundraisingFetch(`/fundraise/${path}/board?after=${currentAfter.current}`,{cache:"no-store"},"board.read");const boardResult=await boardResponse.json();const fresh=safeBoard(boardResult.board);if(boardResponse.ok&&fresh)setBoard(fresh);}catch{/* Canonical cart result remains authoritative; navigation retries the board read. */}}setMessage(next.state==="awaiting_payment"?"Checkout prepared. Payments are disabled; no money was collected.":next.state==="payment_pending"?"The original payment outcome is pending. No new payment will be started.":next.state==="expired"?"The reservation expired. Review availability before reserving again.":next.state==="confirmed"?"The original payment is confirmed.":command.action==="add"?`${next.items.length} tiles in your cart. Subtotal ${money(next.subtotal_minor,next.currency)}.`:"Your cart is up to date.");
  }catch{setRetry(true);setMessage("The outcome could not be confirmed. Retry the original request safely.");}finally{setBusy(false);}
 },[path]);
 useEffect(()=>{if(!opened.current){opened.current=true;void mutate("open");}},[mutate]);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{if(!cart?.reservation_expires_at||!now||busy||retry)return;if(["reserved","awaiting_payment"].includes(cart.state)&&Date.parse(cart.reservation_expires_at)<=now&&expiryRead.current!==cart.reservation_expires_at){expiryRead.current=cart.reservation_expires_at;void mutate("expire");}},[cart,now,busy,retry,mutate]);
 const expires=cart?.reservation_expires_at?Date.parse(cart.reservation_expires_at):0,seconds=Math.max(0,Math.ceil((expires-now)/1000));
 function go(p:number){p=Math.max(0,Math.min(pages-1,p));void navigate(pageBounds(p).first,p);}
 function showJump(){const value=minorAmount(jump,currency);if(value===null){setMessage("Enter a valid positive amount.");return;}const n=Math.max(0,Math.min(board.tile_count-1,Number((BigInt(value)-BigInt(board.start_minor)+BigInt(board.increment_minor)/2n)/BigInt(board.increment_minor)))),amount=board.start_minor+n*board.increment_minor,p=Number((BigInt(amount)-base-1n)/span);void navigate(pageBounds(p).first,p).then(()=>{requestAnimationFrame(()=>{document.querySelector<HTMLButtonElement>(`[data-ordinal="${n+1}"]`)?.focus();document.querySelector(`[data-ordinal="${n+1}"]`)?.scrollIntoView({block:"center"});});});setMessage(amount===value?`Showing ${money(amount,currency)}.`:`Nearest configured amount is ${money(amount,currency)}.`);}
 async function spin(){setBusy(true);try{const r=await fundraisingFetch(`/fundraise/${path}/candidate`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({excluded:[...selected]}),cache:"no-store"},"board.candidate"),v=await r.json();if(!r.ok){setMessage("An available amount could not be confirmed.");return;}setCandidate(v.candidate);setMessage(v.candidate?"Suggestion only. Nothing has been held or paid.":"No eligible available tiles remain.");}catch{setMessage("An available amount could not be confirmed.");}finally{setBusy(false);}}
 function review(event:React.MouseEvent<HTMLButtonElement>){opener.current=event.currentTarget;dialog.current?.showModal();setReviewOpen(true);}
 function close(){dialog.current?.close();setReviewOpen(false);opener.current?.focus();}
 const net=board.progress.net_raised_minor,percent=Number(BigInt(net)*100n/BigInt(board.goal_minor)),bounds=pageBounds(page),remaining=seconds?`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`:"Expired";
 return <div className="money-board grouped-board"><a className="skip-link" href="#main-content">Skip to Money Board</a><div className="preview-ribbon">PAYMENTS DISABLED <span>• No money is collected</span></div>
 <header className="app-header"><button className="icon-button" aria-label="Open Money Board menu" aria-expanded={menu} aria-controls="board-menu" onClick={()=>setMenu(!menu)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button><a className="brand" href="#main-content" aria-label="Boss Bucks"><span className="brand-mark" aria-hidden="true">B</span><span>BOSS <b>BUCKS</b><small>DISCOUNTS <i>•</i> FUNDRAISING <i>•</i> COMMUNITY</small></span></a><button className="icon-button" aria-label="Search donation amounts" onClick={()=>{setJumpOpen(true);requestAnimationFrame(()=>document.getElementById("jump")?.focus());}}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg></button><span className="reset desktop-reset">One-time support</span></header>
 <nav id="board-menu" className="preview-menu" aria-label="Money Board menu" hidden={!menu}><a href="#board">Money Board</a><a href="#activity">Latest support</a><a href="/app">Boss account</a></nav>
 <main id="main-content" tabIndex={-1}>
  <section className="hero" aria-labelledby="title">
   <div className="board-intro">
    <div className="board-context">
     <p className="eyebrow">{data.campaign.organization_name} • {data.campaign.name}{data.fundraiser && ` • ${data.fundraiser.display_name}`}</p>
     <span className="mobile-payment-note">Payments disabled</span>
    </div>
    <div className="board-title">
     <h1 id="title"><small>THE</small> MONEY <span>BOARD</span></h1>
     <p className="intro">Small amounts. Big impact.</p>
    </div>
   </div>
   <div className="progress-card">
    <div className="raised-row">
     <div><strong className="raised">{tileMoney(net,currency)}</strong><span className="label" aria-label="NET RAISED"><span className="net-label">NET </span>RAISED</span></div>
     <div className="goal"><strong>{tileMoney(board.goal_minor,currency)}</strong><span className="label">GOAL</span></div>
    </div>
    <div className="progress-track">
     <progress value={Math.min(net,board.goal_minor)} max={board.goal_minor} aria-label="Verified net Money Board progress"/>
     <div className="progress-label"><strong>{percent}% funded</strong><span>{money(Math.max(0,board.goal_minor-net),currency)} to go</span></div>
    </div>
   </div>
  </section>
 <div className="workspace"><section className="board-section" id="board" aria-labelledby="board-title"><div className="mode-control" role="group" aria-label="Donation mode">{["donate","spin"].map(m=><button key={m} id={`${m}-mode`} aria-pressed={mode===m} onClick={()=>setMode(m)}><span className="mode-content"><Icon kind={m==="donate"?"heart":"spin"}/><span className="mode-copy"><strong className="mode-heading">{m.toUpperCase()}</strong><small>{m==="donate"?"CHOOSE AN AMOUNT":"LET US PICK FOR YOU"}</small></span></span></button>)}</div>
 <div className="board-title-row"><h2 id="board-title">Choose your tiles.</h2><span>{board.progress.claimed_count.toLocaleString("en-US")} of {board.tile_count.toLocaleString("en-US")} tiles claimed</span></div><p className="board-help">Pick available tiles. Your cart stays with you.</p><div className="legend" aria-label="Tile states">{["Available","Selected","Reserved","Claimed"].map(s=><span key={s}><i className={`${s.toLowerCase()}-dot`}/>{s}</span>)}</div>
 <div className="spin-panel" hidden={mode!=="spin"}><div><span className="eyebrow">YOUR PICK</span><strong>{candidate?money(candidate.amount_minor,currency):"Ready to spin?"}</strong></div><p>No prize, payment or obligation. Your cart stays intact.</p><div className="spin-actions"><button className="primary" disabled={busy||!hasEditableCart} onClick={()=>void spin()}>{candidate?"Spin Again":"Spin"}</button><button className="secondary" disabled={!candidate||busy||!hasEditableCart||selected.has(candidate.id)} onClick={()=>candidate&&void mutate("add",{tile_id:candidate.id})}>Add to Cart</button><button className="text-button" onClick={()=>setMode("donate")}>Choose More Tiles</button></div></div>
 <div className="amount-navigation"><label htmlFor="range">Amount range</label><RangePicker items={rangePages(page,pages).map(p=>({page:p,label:pageBounds(p).label}))} current={page} total={pages} onSelect={go}/><button id="jump-toggle" className="jump-toggle" aria-expanded={jumpOpen} aria-controls="jump-row" onClick={()=>setJumpOpen(!jumpOpen)}>Jump to Amount</button><div className="jump-row" id="jump-row" hidden={!jumpOpen}><label className="sr-only" htmlFor="jump">Jump to Amount</label><input id="jump" inputMode="decimal" value={jump} onChange={e=>setJump(e.target.value)} placeholder="Jump to Amount" autoComplete="off"/><button onClick={showJump}>Show Amount</button></div></div>
 <div className="range-caption"><strong>{bounds.label}</strong><span>Page {page+1} of {pages.toLocaleString("en-US")}</span></div>
 <div className="tile-window">
  <div className="tiles" aria-label="Donation amount tiles">
   {board.tiles.filter(tile=>tile.ordinal>=bounds.first+1&&tile.ordinal<=bounds.end+1).map((tile,index)=>{
    const picked = selected.has(tile.id);
    const state = tile.state === "available" && picked ? (locked ? "reserved" : "selected") : tile.state;
    const enabled = tile.state === "available" && cart?.state !== "confirmed" && !locked && !busy && !!cart;
    const amount = tileMoney(tile.amount_minor,currency);
    const label = state === "payment_pending" ? "Payment pending" : state[0].toUpperCase() + state.slice(1);
    const attribution = state === "claimed" ? (tile.display_name ? `by ${tile.display_name}` : null) :
      picked ? (locked ? "Your group hold" : "In your cart") :
      state === "reserved" || state === "payment_pending" ? "Held elsewhere" : null;
    return <Fragment key={tile.id}>
     {index === 18 && <a className="scroll-cue" href="#more-amounts">
       <Icon kind="down"/> More amounts below <Icon kind="down"/>
     </a>}
     <button className={`tile${amount.length>6?" large-amount":""}`} id={index === 18 ? "more-amounts" : undefined}
      data-state={state} data-ordinal={tile.ordinal} disabled={!enabled}
      aria-label={`${money(tile.amount_minor,currency)}, ${label}${attribution ? ", "+attribution : ""}${picked && enabled ? ", remove from cart" : ""}`}
      onClick={()=>void mutate(picked?"remove":"add",{tile_id:tile.id})}>
      <strong className="tile-amount" style={{fontSize:amount.length>6?`min(20px, ${100/amount.length}px)`:undefined}}>{amount}</strong>
      <span className="tile-state">{label}</span>
      <span className="tile-attribution">{attribution}</span>
      {state === "available" && <Icon kind="next" />}
      {(state === "claimed" || state === "selected") && <Icon kind="check" />}
     </button>
    </Fragment>;
   })}
  </div>
 </div>
 <div className="pagination" aria-label="Tile page navigation"><button disabled={page===0} aria-label="First tile page" onClick={()=>go(0)}>«</button><button id="previous" disabled={page===0} onClick={()=>go(page-1)}>Previous</button><label className="page-jump"><span className="sr-only">Page number</span><input type="number" min="1" max={pages} value={page+1} aria-label="Page number" onChange={e=>{const n=Number(e.target.value);if(Number.isSafeInteger(n)&&n>=1&&n<=pages)go(n-1);}}/><span id="page-total">/ {pages.toLocaleString("en-US")}</span></label><button id="next" disabled={page===pages-1} onClick={()=>go(page+1)}>Next</button><button disabled={page===pages-1} aria-label="Last tile page" onClick={()=>go(pages-1)}>»</button></div>{page < pages - 1 && <p className="more-cue"><span aria-hidden="true">⌄</span> More amounts below <span aria-hidden="true">⌄</span></p>}
 <details className="board-settings"><summary>About this board</summary><div className="settings-body"><p>{board.title}. Up to {cart?.max_tiles??board.max_tiles} tiles per checkout. Reservations last {board.reservation_seconds/60} minutes. Pending provider outcomes retain their original hold.</p></div></details>{legacy&&<details className="board-settings"><summary>Direct or single-tile recurring support</summary><div className="settings-body">{legacy}</div></details>}
 </section><aside className="cart-panel" aria-labelledby="cart-title"><span className="eyebrow">SELECTED AMOUNTS</span><h2 id="cart-title">Your cart.</h2>{!cart?.items.length&&<p>Pick one or more available tiles to get started.</p>}<ul id="cart-preview">{cart?.items.slice(0,8).map(i=><li key={i.tile_id}><strong>{money(i.amount_minor,currency)}</strong><button className="remove" disabled={busy||locked} aria-label={`Remove ${money(i.amount_minor,currency)} from cart`} onClick={()=>void mutate("remove",{tile_id:i.tile_id})}>×</button></li>)}</ul>{(cart?.items.length??0)>8&&<p className="cart-preview-note">{cart!.items.length-8} more in your cart. Review Cart shows every tile.</p>}<div className="cart-total-row"><span>{cart?.items.length??0} tiles selected</span><strong>{money(total,currency)}</strong></div><button className="primary" disabled={!cart?.items.length||busy} onClick={review}>Review Cart</button><button className="text-button" disabled={!cart?.items.length||busy||locked} onClick={()=>void mutate("clear")}>Clear cart</button><p className="cart-note">Selected is not reserved or paid.<br/>Payment processing is disabled.</p></aside></div>
 <section className="activity" id="activity" aria-labelledby="activity-title"><div className="section-label"><h2 id="activity-title">THE LATEST SUPPORT</h2><span>CONFIRMED SUPPORT</span></div><ul>{data.supporters.length?data.supporters.slice(0,3).map((s,n)=><li key={n}><span className="avatar" aria-hidden="true">♥</span><div><strong>{s.display_name}</strong><span>Confirmed contribution</span></div><b>{money(s.amount_minor,currency)}</b></li>):<li>No confirmed support yet.</li>}</ul></section>
 {data.leaderboard?.length > 0 && <section className="activity" aria-labelledby="leaderboard-title">
   <div className="section-label"><h2 id="leaderboard-title">Fundraising leaderboard</h2></div>
   <ol>{data.leaderboard.map((entry, index) =>
     <li key={index}>
       <span className="avatar" aria-hidden="true">{index + 1}</span>
       <div className="supporter">{entry.name}<small>{entry.kind === "team" ? "Team" : "Participant"}</small></div>
       <b>{money(entry.raised_minor, data.campaign.currency)}</b>
     </li>
   )}</ol>
 </section>}
 <div className="demo-info-grid"><section className="demo-profile" id="supporter-profile"><h2><Icon kind="account"/>YOUR SUPPORT</h2><p>Show your support by name or anonymously. Donor contact information stays private.</p></section><section className="demo-profile" id="supporter-team"><h2><Icon kind="teams"/>YOUR COMMUNITY</h2><p>{data.fundraiser?.team_name??data.campaign.organization_name}</p></section><section className="demo-profile"><h2><Icon kind="heart"/>BOSS BUCKS</h2><p>Any gift or earning requires the existing approved policy and verified payment. Reservations create no benefits.</p></section></div><footer className="footer"><strong>BOSS BUCKS</strong><p>Support your community. All amounts are verified by Boss.<br/>No money is collected while payment processing is disabled.</p></footer></main>
 <div id="sticky-cart" className="sticky-cart" hidden={!cart?.items.length}><div><strong>{money(total,currency)}</strong><span>{cart?.items.length??0} tiles selected</span></div><button className="primary" disabled={busy} onClick={review}>Review Cart</button></div>
 <nav className="bottom-nav" aria-label="Boss navigation">{[["Home","#main-content","home"],["Deals","/app/boss-bucks/deals","deals"],["Money Board","#board","coins"],["Teams","/app","teams"],["Account","/app/account","account"]].map(([label,href,kind])=><a key={label} href={href} aria-current={label==="Money Board"?"page":undefined}><Icon kind={kind}/>{label}</a>)}</nav>
 <dialog id="reservation" ref={dialog} aria-labelledby="reservation-title" aria-describedby="reservation-help" onCancel={close}><div className="dialog-top"><span className="eyebrow">YOUR CART</span><button className="close" aria-label="Close cart review" onClick={close}>×</button></div><h2 id="reservation-title">Review your cart.</h2><p id="reservation-help">One-time support. No money is collected while payments are disabled.</p><div className="cart-scroll"><ul id="review-items">{cart?.items.map(i=><li key={i.tile_id}><span>{money(i.amount_minor,currency)}{!i.available&&!locked&&<small> · unavailable</small>}</span><button className="remove" disabled={busy||locked} aria-label={`Remove ${money(i.amount_minor,currency)} from review`} onClick={()=>void mutate("remove",{tile_id:i.tile_id})}>×</button></li>)}</ul></div><div className="review-total"><div><span>{cart?.items.length??0} tiles</span><small>Subtotal: <b>{money(total,currency)}</b></small></div><strong>{money(total,currency)}</strong></div>
 {locked&&<div className="hold"><span>{pendingPayment?"Original payment outcome pending":"Your group is on hold"}<br/><small>{pendingPayment?"Do not start another payment":`${board.reservation_seconds/60} minutes for this group`}</small></span><strong role="timer" aria-live="off">{pendingPayment?"Pending":now===0?"…":remaining}</strong></div>}
 {!locked&&cart?.state!=="confirmed"&&<button className="primary" disabled={busy||!cart?.items.length} onClick={()=>void mutate("reserve")}>Continue to Checkout</button>}
 {cart?.state==="reserved"&&<form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void mutate("prepare",{display_name:String(f.get("display_name")??""),email:String(f.get("email")??""),source,anonymous:f.get("anonymous")==="on",fee_cover:f.get("fee_cover")==="on"});}}><label className="field">Supporter name<input name="display_name" maxLength={100} required autoComplete="name"/></label><label className="field">Email optional<input name="email" type="email" maxLength={254} autoComplete="email"/></label>{data.campaign.allow_fee_cover&&<label className="field"><span><input name="fee_cover" type="checkbox"/> Offer to cover the approved processing fee when payments become available</span></label>}{data.campaign.allow_anonymous&&<label className="field"><span><input name="anonymous" type="checkbox"/> Display as Anonymous</span></label>}<button className="primary" disabled={busy||seconds===0&&now!==0}>Prepare Checkout</button></form>}
 {locked&&!pendingPayment&&<button className="secondary" disabled={busy} onClick={()=>void mutate("cancel")}>Release group and choose more tiles</button>}<p role="status" className="inline-note">{message}</p>{retry&&<button className="secondary" disabled={busy} onClick={()=>void mutate("read",{},true)}>Retry original request</button>}<button className="text-button" onClick={close}>Back to board</button><p className="dialog-footnote">No card or bank details are collected.</p></dialog><p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{message}</p>{retry&&!reviewOpen&&<button className="secondary" disabled={busy} onClick={()=>void mutate("read",{},true)}>Retry original request</button>}</div>;
}
