import Link from "next/link";
import { readTeamVideo } from "@/lib/engage-video/data";
import { readTeamYouTubeArchive } from "@/lib/engage-video/youtube-data";
import { teamVideoLabel } from "@/lib/engage-video/team-link";

export async function TeamWatchLink({ teamId }: { teamId: string }) {
  const video = await readTeamVideo(teamId).catch(() => null);
  if (!video) return null;
  const archive = !video.source && !video.canManage ? await readTeamYouTubeArchive(teamId).catch(() => null) : null;
  const label = teamVideoLabel(video, archive);
  return label && <Link className="button button-outline button-small" href={"/app/teams/" + teamId + "/watch"}>{label}</Link>;
}
