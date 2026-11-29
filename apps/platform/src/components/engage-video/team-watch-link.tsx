import Link from "next/link";
import { readTeamVideo } from "@/lib/engage-video/data";

export async function TeamWatchLink({ teamId }: { teamId: string }) {
  const video = await readTeamVideo(teamId);
  if (!video || (!video.canManage && !video.source)) return null;
  return <Link className="button button-outline button-small" href={"/app/teams/" + teamId + "/watch"}>Watch Live</Link>;
}
