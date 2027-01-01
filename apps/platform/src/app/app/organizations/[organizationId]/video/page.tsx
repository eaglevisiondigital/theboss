import Link from "next/link";
import { notFound } from "next/navigation";
import { uuidPattern } from "@/lib/admin/input";
import { requireSession } from "@/lib/auth/session";
import { archiveCandidates } from "@/lib/engage-video/preview";
import { isSyntheticEngage } from "@/lib/engage-parity/synthetic";
import { readYouTubeSettings } from "@/lib/engage-video/youtube-data";

export const metadata = { title: "Organization YouTube archive" };
export const dynamic = "force-dynamic";

const statusMessages = {
  saved: "Video settings saved.",
  invalid: "Review the channel, rights status and game selection.",
  stale: "The settings changed or the video is already linked. Review the current archive.",
  unavailable: "The change could not be confirmed. Try again.",
  "feed-unavailable": "The channel uploads could not be verified. Try again.",
} as const;

export default async function OrganizationVideoPage({ params, searchParams }: {
  params: Promise<{ organizationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { organizationId } = await params;
  if (!uuidPattern.test(organizationId)) notFound();
  const path = `/app/organizations/${organizationId}/video`;
  await requireSession(path);
  const data = await readYouTubeSettings(organizationId);
  if (!data) notFound();
  const status = (await searchParams).status;
  const notice = typeof status === "string" && Object.hasOwn(statusMessages, status)
    ? statusMessages[status as keyof typeof statusMessages] : null;
  const pathChange = path + "/change";
  const videoIds = data.channelId && data.rights === "confirmed" ? await archiveCandidates(data.channelId) : null;
  const games = data.games.filter(game => game.id);

  return <>
    <Link className="button button-outline button-small" href={`/app/organizations?org=${organizationId}`}>Organizations</Link>
    <header className="page-heading"><h1>Organization YouTube archive</h1></header>
    {notice && <p role="status" className="form-notice">{notice}</p>}
    <section className="admin-section" aria-labelledby="channel-heading">
      <h2 id="channel-heading">YouTube channel</h2>
      <form method="post" action={pathChange} className="game-form">
        <input type="hidden" name="revision" value={data.revision} />
        <label htmlFor="archive-channel">Organization channel ID or channel URL</label>
        <input id="archive-channel" name="channel" maxLength={100} defaultValue={data.channelId ?? ""} />
        <p>Clear the channel to disconnect it. Changing the channel requires another rights review.</p>
        <button className="button button-primary button-small" name="action" value="channel">Save channel</button>
      </form>
    </section>
    {data.channelId && <section className="admin-section" aria-labelledby="rights-heading">
      <h2 id="rights-heading">Organization broadcast rights</h2>
      <p>Rights review status: {data.rights}.</p>
      <p>Confirm after the organization has reviewed its rights for the selected YouTube channel and archived games.</p>
      <form method="post" action={pathChange} className="game-form-footer">
        <input type="hidden" name="revision" value={data.revision} />
        {data.rights !== "confirmed" && <button className="button button-primary button-small" name="action" value="confirm">Record rights confirmation</button>}
        {data.rights === "confirmed" && <button className="button button-outline button-small" name="action" value="withdraw">Withdraw rights confirmation</button>}
      </form>
    </section>}
    {data.channelId && data.rights === "confirmed" && <section className="admin-section" aria-labelledby="archive-heading">
      <h2 id="archive-heading">Game archives</h2>
      {isSyntheticEngage() && videoIds && <p>Synthetic channel feed. Provider playback and verification are disabled.</p>}
      {!process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE && <p><a href={`https://www.youtube.com/channel/${data.channelId}/videos`} rel="noopener noreferrer" target="_blank">Browse organization uploads</a></p>}
      {videoIds === null && <p>Recent organization uploads are unavailable.</p>}
      {videoIds?.length === 0 && <p>The feed has no recent uploads.</p>}
      {games.length === 0 && <p>No completed games are available for archiving.</p>}
      {!!videoIds?.length && !!games.length && <form method="post" action={pathChange} className="game-form">
        <input type="hidden" name="revision" value={data.revision} />
        <label htmlFor="archive-game">Completed game</label>
        <select name="game" id="archive-game" required defaultValue="">
          <option value="" disabled>Choose a game</option>
          {games.map(game => <option key={game.id} value={game.id ?? undefined}>{game.title}</option>)}
        </select>
        <label htmlFor="archive-video">Recent YouTube video ID</label>
        <select name="video" id="archive-video" required defaultValue="">
          <option value="" disabled>Choose an upload</option>
          {videoIds.map(video => <option key={video} value={video}>{video}</option>)}
        </select>
        <button className="button button-primary button-small" name="action" value="archive">Link upload to game</button>
      </form>}
      <ul>
        {games.filter(game => game.videoId).map(game => <li key={game.id}>
          <form method="post" action={pathChange} className="game-form-footer">
            <input type="hidden" name="revision" value={data.revision} />
            <input type="hidden" name="game" value={game.id ?? ""} />
            <span>{game.title}</span>
            <button className="button button-outline button-small" name="action" value="remove" aria-label={`Remove archive for ${game.title}`}>Remove archive</button>
          </form>
        </li>)}
      </ul>
    </section>}
  </>;
}
