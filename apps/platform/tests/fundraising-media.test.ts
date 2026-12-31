import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SupporterMedia } from "../src/components/fundraising/media";
import assert from "node:assert/strict";
import { mediaReference, uploadMedia, uploadName } from "../src/lib/fundraising/media";
import { parseFundraisingCommand } from "../src/lib/fundraising/input";

const file = new File(["photo"],"private-name.jpg",{type:"image/jpeg"});
test("prepares, uploads and attaches the same opaque key",async()=>{
  const calls: string[] = [];
  const status = await uploadMedia(file,async (kind,key)=>{calls.push(kind+":"+key);return true;},
    async key=>{calls.push("upload:"+key);return true;});
  assert.equal(status,"saved");
  const key = calls[0].split(":")[1];
  assert.match(key,/^[a-f0-9]{32}\.jpg$/);
  assert.deepEqual(calls,["prepare:"+key,"upload:"+key,"attach:"+key]);
});
test("storage failure opens assistance without attaching anything",async()=>{
  for (const failure of [async()=>false,async()=>{throw Error("offline");}]) {
    const calls: string[] = [];
    assert.equal(await uploadMedia(file,async kind=>{calls.push(kind);return true;},failure),"assist");
    assert.deepEqual(calls,["prepare"]);
  }
});
test("size and format guidance matches bucket",()=>{
  assert.equal(uploadName({type:"video/mp4",size:52428801}),null);
  assert.equal(uploadName({type:"image/svg+xml",size:1}),null);
  assert.match(uploadName({type:"video/mp4",size:52428800})!,/\.mp4$/);
});
test("private transfer or contact works without uploading",()=>{
  for (const value of ["organizer@example.org","https://drive.google.com/file/d/123","https://www.dropbox.com/s/abc"]) {
    assert.deepEqual(mediaReference("assist",value),{kind:"assist",value});
  }
  assert.equal(mediaReference("assist","https://drive.google.com.example.org/abc"),null);
});
test("only YouTube video IDs reach branding",()=>{
  assert.deepEqual(mediaReference("youtube","https://youtu.be/abcdef12345?t=20"),{kind:"youtube",value:"abcdef12345"});
  assert.equal(mediaReference("youtube","https://youtube.com/@team"),null);
  assert.equal(mediaReference("youtube","https://vimeo.com/123"),null);
});
test("media requires explicit consent and is unavailable to guest commands",()=>{
  const command = {action:"campaign.media",request_id:crypto.randomUUID(),input:{
    campaign_id:crypto.randomUUID(),expected_version:1,kind:"assist",value:"organizer@example.org",consent:false}};
  assert.equal(parseFundraisingCommand(command),null);
  command.input.consent=true;
  assert.ok(parseFundraisingCommand(command));
  assert.equal(parseFundraisingCommand(command,true),null);
});

test("supporter pages accept campaigns without branding and still render configured videos", () => {
  for (const branding of [undefined, null, {}]) {
    assert.equal(renderToStaticMarkup(createElement(SupporterMedia, {branding})), "");
  }
  const video = createElement(SupporterMedia, {branding: {youtube_id: "abcdef12345"}});
  assert.match(renderToStaticMarkup(video), /youtube[.]com\/watch[?]v=abcdef12345/);
});
