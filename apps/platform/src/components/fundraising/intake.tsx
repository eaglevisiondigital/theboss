"use client";
import { useState } from "react";
import { generateCampaign, templates, type Kind } from "@/lib/fundraising/intake";

export function CampaignIntake() {
  const [kind, setKind] = useState<Kind>("school");
  const [group, setGroup] = useState("");
  const [need, setNeed] = useState("");
  const [impact, setImpact] = useState("");
  const [now, setNow] = useState(false);
  const preview = generateCampaign(kind, group, need, impact);
  return <>
    <label>Organization or program<select name="kind" value={kind} onChange={e => setKind(e.target.value as Kind)}>
      {Object.entries(templates).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}
    </select></label>
    <label>Who is raising funds?<input required name="group" maxLength={80} onChange={e => setGroup(e.target.value)} /></label>
    <label>What will you fund?<input required name="need" maxLength={400} placeholder={kind === "stl" ? "a vehicle for a missionary team" : "equipment and travel"} onChange={e => setNeed(e.target.value)} /></label>
    <label>What difference will this make?<textarea required name="impact" maxLength={800} onChange={e => setImpact(e.target.value)} /></label>
    <p>These answers appear on the supporter page. Leave out private details.</p>
    {group && need && impact && <section aria-label="Supporter preview">
      <h3>{preview.name}</h3><strong>{preview.headline}</strong><p>{preview.description}</p>
    </section>}
    <label>Launch<select name="launch_mode" onChange={e => setNow(e.target.value === "immediate")}>
      <option value="approval">Submit for publisher approval</option>
      <option value="immediate">Launch now (publish permission required)</option>
    </select></label>
    {!now && <label>Starts after approval, no earlier than<input name="start" required type="datetime-local" /></label>}
  </>;
}
