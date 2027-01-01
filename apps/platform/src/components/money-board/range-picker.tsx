"use client";
import { useEffect, useRef, useState } from "react";
// Keep the full formatted string for accessible names, including both endpoints.
export function RangeLabel({ label }: { label: string }) {
 if (!label.includes("$")) return label;
 return label.split(/(\$)/).map((part, index) =>
   part === "$" ? <sup key={index} className="range-dollar">$</sup> : part
 );
}

export function RangePicker({items,current,total,onSelect}:{items:{page:number;label:string}[];current:number;total:number;onSelect:(page:number)=>void}) {
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLDivElement>(null),root=useRef<HTMLDivElement>(null),buttons=useRef<(HTMLButtonElement|null)[]>([]);
 const selected=items.findIndex(i=>i.page===current);
 function close(restore=false){setOpen(false);if(restore)trigger.current?.focus({preventScroll:true});}
 useEffect(()=>{if(!open)return;
  function position(){const p=panel.current,t=trigger.current;if(!p||!t)return;const anchor=t.getBoundingClientRect(),bars=[...document.querySelectorAll<HTMLElement>(".money-board .bottom-nav,.money-board #sticky-cart")].filter(n=>!n.hidden&&n.getClientRects().length),bottom=Math.min(innerHeight-12,...bars.map(n=>n.getBoundingClientRect().top-12));
   if(anchor.bottom<12||anchor.top>bottom){setOpen(false);return;}const width=Math.min(innerWidth-24,innerWidth<=600?innerWidth-24:360);p.style.width=`${width}px`;p.style.left=`${Math.max(12,Math.min(anchor.left,innerWidth-width-12))}px`;const below=bottom-anchor.bottom-8,above=anchor.top-20,useBelow=below>=220||below>=above;p.style.maxHeight=`${Math.min(390,Math.max(80,useBelow?below:above))}px`;p.style.top=`${useBelow?anchor.bottom+8:Math.max(12,anchor.top-8-p.getBoundingClientRect().height)}px`;}
  position();buttons.current[Math.max(0,selected)]?.focus({preventScroll:true});
  const outside=(event:Event)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};const scroll=(event:Event)=>{if(!panel.current?.contains(event.target as Node))position();};
  document.addEventListener("pointerdown",outside);document.addEventListener("focusin",outside);window.addEventListener("resize",position);window.addEventListener("scroll",scroll,true);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);window.removeEventListener("resize",position);window.removeEventListener("scroll",scroll,true);};
 },[open,selected]);
 return <div className="range-picker" ref={root}><button id="range" ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls="range-popover" aria-label={`Amount range: ${items[selected]?.label??""}. Choose a range`} onClick={()=>setOpen(!open)} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);}if(e.key==="Escape")close(true);}}><span id="range-value"><RangeLabel label={items[selected]?.label ?? ""}/></span><span className="range-chevron" aria-hidden="true"/></button>
 <div id="range-popover" className="range-popover" ref={panel} hidden={!open}><div className="range-menu-heading" aria-hidden="true">CHOOSE YOUR RANGE</div><p id="range-hint" className="range-hint">{total>20?"Nearby ranges + first and last. Jump to any amount.":`${total} ranges · choose your next impact`}</p><div id="range-options" className="range-options" role="menu" aria-label="Amount ranges" aria-describedby="range-hint" onKeyDown={e=>{const index=buttons.current.indexOf(document.activeElement as HTMLButtonElement);if(e.key==="Escape"){e.preventDefault();close(true);}else if(e.key==="Tab"){e.preventDefault();close();(e.shiftKey?trigger.current:document.getElementById("jump-toggle"))?.focus();}else if(["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();const cols=innerWidth>600?2:1,step=({ArrowDown:cols,ArrowUp:-cols,ArrowLeft:-1,ArrowRight:1}as Record<string,number>)[e.key];const n=Math.max(0,Math.min(items.length-1,e.key==="Home"?0:e.key==="End"?items.length-1:index+step));buttons.current[n]?.focus({preventScroll:true});buttons.current[n]?.scrollIntoView({block:"nearest"});}}}>
 {items.map((item,n)=><button key={item.page} ref={node=>{buttons.current[n]=node;}} type="button" className="range-option" role="menuitemradio" aria-label={item.label} aria-checked={item.page===current} tabIndex={n===Math.max(0,selected)?0:-1} onClick={()=>{close(true);onSelect(item.page);}}><RangeLabel label={item.label}/></button>)}
 </div></div></div>;
}
