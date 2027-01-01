"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type SponsorRow = { id:string; name:string; tier:string; revision:number };
export function SponsorEditor({org,campaign,row}:{org:string;campaign:string;row?:SponsorRow}) {
  const [message,setMessage] = useState("");
  const router = useRouter();
  async function save(form: FormData) {
    const action = form.get("action");
    setMessage("Saving…");
    try {
      const response = await fetch("/api/sponsors",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({org,campaign,action,id:row?.id,revision:row?.revision,name:form.get("name"),tier:form.get("tier")})});
      if (!response.ok) return setMessage(response.status===409 ? "Duplicate or outdated sponsor. Refresh the campaign." : "Sponsor could not be saved.");
      setMessage("Saved.");
      router.refresh();
    } catch { setMessage("Refresh to check whether the sponsor was saved."); }
  }
  return <form action={save} className="record-search">
    <label>Sponsor name<input name="name" required maxLength={90} defaultValue={row?.name} /></label>
    <label>Tier<select name="tier" defaultValue={row?.tier ?? "bronze"}>
      {["platinum","gold","silver","bronze"].map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}
    </select></label>
    <button className="button button-primary" disabled={message==="Saving…"} name="action" value={row?"update":"add"}>{row?"Update":"Add sponsor"}</button>
    {row && <button className="button button-outline" name="action" value="remove" disabled={message==="Saving…"}>Remove</button>}
    <span role="status">{message}</span>
  </form>;
}
