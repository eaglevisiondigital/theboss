import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { uuidPattern } from "@/lib/admin/input";
import { requireSession } from "@/lib/auth/session";
import { readTeamVideo } from "@/lib/engage-video/data";
import { readTeamYouTubeArchive } from "@/lib/engage-video/youtube-data";
import { archiveCandidates, previewFeedId } from "@/lib/engage-video/preview";
import styles from "./watch.module.css";

export const metadata: Metadata = { title: "Watch Live" };
export const dynamic = "force-dynamic";

const statusCopy = {
  saved: "Video source saved.",
  invalid: "Enter a supported video, event or player link.",
  stale: "Someone changed the source. Review the current link before saving again.",
  unavailable: "The change could not be confirmed. Try again.",
} as const;

function notice(status: unknown) {
  return typeof status === "string" && Object.hasOwn(statusCopy, status) ? statusCopy[status as keyof typeof statusCopy] : null;
}

export default async function WatchPage({ params, searchParams }: {
  params: Promise<{ teamId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { teamId } = await params;
  if (!uuidPattern.test(teamId)) notFound();
  const path = "/app/teams/" + teamId + "/watch";
  await requireSession(path);
  const data = await readTeamVideo(teamId);
  if (!data) notFound();
  const { teamName, organizationId, canManage, revision, source } = data;
  const archive = await readTeamYouTubeArchive(teamId);
  const preview = !!process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  const verifiedVideos = archive?.games.length ? await archiveCandidates(archive.channelId) : null;
  const feedId = previewFeedId(source?.sourceUrl);
  const message = canManage ? notice((await searchParams).status) : null;

  return <>
    <Link className="button button-outline button-small" href={"/app/teams?org=" + organizationId}>Teams</Link>
    <header className="page-heading admin-page-heading">
      <p className="eyebrow muted">{teamName}</p>
      <h1>{source ? "Watch Live" : "Team video"}</h1>
      {preview && <p>External video playback and channel verification are off in preview.</p>}
    </header>
    <section className="admin-section" aria-label="Team broadcast">
      {feedId && <p>Synthetic team feed <strong>{feedId}</strong> · Revision {revision}</p>}
      {!source && <p className="empty-state">This team has no video source configured.</p>}
      {!preview && source?.embedUrl && <iframe
        className={styles.player}
        title={teamName + " broadcast on " + source.provider}
        src={source.embedUrl}
        allow="encrypted-media; fullscreen; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-presentation"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />}
      {!preview && source && <p className={styles.providerLink}>
        <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer">Open in {source.provider}</a>
      </p>}
      {source && !source.embedUrl && !preview && <p>This source plays on {source.provider}.</p>}
    </section>
    {archive && <section className="admin-section" aria-labelledby="team-archive-heading">
      <h2 id="team-archive-heading">Game archives</h2>
      {!preview && <p><a href={`https://www.youtube.com/channel/${archive.channelId}/videos`} rel="noopener noreferrer" target="_blank">Browse organization uploads on YouTube</a></p>}
      {archive.games.length > 0 && <ul>{archive.games.map(game => <li key={game.videoId}>
        {game.videoId && verifiedVideos?.includes(game.videoId)
          ? preview
            ? <>{game.title} · Synthetic archive {game.videoId} · Approved channel {archive.channelId}</>
            : <a href={`https://www.youtube.com/watch?v=${game.videoId}`} rel="noopener noreferrer" target="_blank">{game.title}</a>
          : <>{game.title} {preview ? "(preview only)" : "(open the channel to find this recording)"}</>}
      </li>)}</ul>}
    </section>}
    {canManage && <section className="admin-section" aria-labelledby="video-settings">
      <div className="section-heading"><h2 id="video-settings">Video settings</h2></div>
      {message && <p className="form-notice" role="status">{message}</p>}
      <form className={styles.form} method="post" action={path + "/source"}>
        <input type="hidden" name="revision" value={revision} />
        <label htmlFor="video-source">Team video link</label>
        <input id="video-source" type="url" name="source" maxLength={2048} defaultValue={source?.sourceUrl ?? ""} />
        <p>YouTube, Facebook, Vimeo, Hudl, Pixellot or Veo. Clear the link to remove this source.</p>
        <button className="button button-primary button-small" type="submit">Save video source</button>
      </form>
    </section>}
  </>;
}
