import type { Metadata } from "next";
import { requireSession } from "@/lib/auth/session";
import { projectMediaRead, type MediaReadClient } from "@/lib/private-media/contracts";
import { createClient } from "@/lib/supabase/server";
import { MediaControls } from "./controls";

export const metadata: Metadata = { title: "Private photos and media" };

export default async function PrivateMediaPage() {
  await requireSession("/app/media");
  const client = await createClient() as unknown as MediaReadClient;
  const { data, error } = await client.rpc("boss_wave2_media_read");
  const listing = error ? null : projectMediaRead(data);
  return (
    <div className="admin-panel">
      <h1>Private photos and media</h1>
      {listing?.length
        ? listing.map(subject => <MediaControls key={subject.id} subject={subject} />)
        : <p>{listing ? "There are no media profiles you can manage." : "Private media is unavailable."}</p>}
    </div>
  );
}
