"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Campaign } from "@/lib/fundraising/contracts";
import { createClient } from "@/lib/supabase/client";
import { bucket, mediaReference, uploadMedia } from "@/lib/fundraising/media";
import type { Json } from "@/lib/supabase/database.types";

export function CampaignMedia({campaign, busy, act}: {
  campaign: Campaign;
  busy: boolean;
  act: (action: string, input: Record<string, Json>, saved?: () => void) => Promise<void>;
}) {
  const [method,setMethod] = useState(campaign.media_handoff ? "youtube" : "upload");
  const [working,setWorking] = useState(false);
  const [notice,setNotice] = useState("");
  async function save(kind: string, value: string) {
    let ok = false;
    await act("campaign.media", {campaign_id:campaign.id, expected_version:campaign.version,
      kind, value, consent:true}, () => { ok = true; });
    return ok;
  }
  async function submit(form: FormData) {
    if (!form.has("consent")) return;
    setWorking(true);
    setNotice("Saving…");
    try {
      if (method === "upload") {
        const file = form.get("file");
        if (!(file instanceof File)) return;
        const status = await uploadMedia(file,save,async (key,body) => {
          const result = await createClient().storage.from(bucket).upload(key,body,{contentType:body.type});
          return !result.error;
        });
        if (status === "saved") return setNotice("Media attached.");
        if (status === "denied") return setNotice("Check your permissions and refresh the campaign.");
        setMethod("assist");
        return setNotice("Upload unavailable. Send us a link or contact email below, or try a smaller file.");
      }
      const ref = method === "remove" ? {kind:"remove",value:"remove"} : mediaReference(method,String(form.get("value")));
      if (!ref) return setNotice("Check the video link or contact details.");
      if (!await save(ref.kind,ref.value)) return setNotice("Could not save. Check the campaign status and try again.");
      setNotice(method === "assist" ? "Request sent to campaign managers for YouTube help." : "Media updated.");
    } finally { setWorking(false); }
  }
  return <details className="fundraising-panel">
    <summary>Campaign media{campaign.media_handoff ? " · YouTube help requested" : campaign.has_media ? " · Attached" : ""}</summary>
    <p>Show what the funds will provide. Use a clear landscape photo or a short, captioned video. Avoid personal details and get permission from everyone shown.</p>
    {campaign.media_handoff && <p>Private request for managers. Arrange transfer using {campaign.media_handoff}. After uploading to YouTube with permission, add the video link below.</p>}
    <form className="fundraising-form" onSubmit={e => {e.preventDefault(); void submit(new FormData(e.currentTarget));}}>
      <fieldset disabled={busy || working}>
        <label>Media option<select value={method} onChange={e=>{setMethod(e.target.value);setNotice("");}}>
          <option value="upload">Upload a photo or video</option>
          <option value="assist">Send to us for YouTube help</option>
          <option value="youtube">Add a YouTube video</option>
          <option value="remove">Remove media and cancel any request</option>
        </select></label>
        {method === "upload" && <label>JPEG, PNG or MP4 up to 50 MB<input name="file" type="file" required accept="image/jpeg,image/png,video/mp4" /></label>}
        {method === "assist" && <label>Private Google Drive or Dropbox link, or your email for transfer help<input key="assist" required name="value" maxLength={1024} /></label>}
        {method === "youtube" && <label>Public or unlisted YouTube video URL<input key="youtube" required type="url" name="value" /></label>}
        <label className="fundraising-check"><input key={method} name="consent" type="checkbox" required />
          {method === "remove" ? "Confirm removal" : "I have permission to share this media publicly and authorize the selected action."}</label>
        <button className="button button-primary">{method === "assist" ? "Send request" : "Save media"}</button>
      </fieldset>
    </form>
    <p role="status">{notice}</p>
  </details>;
}

export function SupporterMedia({branding}: {branding?: Record<string, Json> | null}) {
  const { asset, youtube_id: video } = branding ?? {};
  const [source,setSource] = useState<{key:string;url:string}>();
  useEffect(() => {
    if (typeof asset !== "string" || !/^[a-f0-9]{32}\.(jpg|png|mp4)$/.test(asset)) return;
    let current = true;
    void createClient().storage.from(bucket).createSignedUrl(asset,600).then(({data})=>{
      if (current && data) setSource({key:asset,url:data.signedUrl});
    }).catch(()=>{});
    return () => {current=false;};
  },[asset]);
  if (typeof video === "string" && /^[\w-]{11}$/.test(video))
    return <a className="button button-outline" href={`https://www.youtube.com/watch?v=${video}`} rel="noreferrer">Watch the campaign video on YouTube</a>;
  if (!source || source.key !== asset) return null;
  return source.key.endsWith(".mp4")
    ? <video controls playsInline preload="metadata" style={{maxWidth:"100%"}} src={source.url} />
    : <Image unoptimized width={640} height={360} style={{maxWidth:"100%",height:"auto"}} src={source.url} alt="Fundraiser campaign photo" />;
}
