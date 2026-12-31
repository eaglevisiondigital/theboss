"use client";

import Link from "next/link";
import { useState } from "react";
import type { projectStats } from "@/lib/boss-stats/draft";

type Draft = NonNullable<ReturnType<typeof projectStats>>;

export function StatsReview({ game, draft }: { game: string; draft: Draft }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const path = `/app/stats/${game}`;
  const player = (id: string) => draft.roster.find(r => r.id === id)?.name;
  async function submit(body: File | string) {
    if (busy) return;
    setBusy(true);
    setMessage("Saving…");
    try {
      const response = await fetch(path + "/change", {
        method: "POST", body, headers: { "Content-Type": typeof body === "string" ? "application/json" : "video/mp4" },
      });
      if (response.ok) {
        const { clipId } = await response.json();
        window.location.assign(path + "?clip=" + encodeURIComponent(clipId));
        return;
      }
      if (response.status === 409) return setMessage("The draft changed. Reload before reviewing this play.");
      if (response.status === 422) return setMessage("Check the clip format and the jersey numbers on the game roster.");
      setMessage("The change could not be saved. Check your access and try again.");
    } catch {
      setMessage("Boss Stats is unavailable. Reload to check the draft.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <header className="page-heading">
      <h1>Boss Stats</h1>
      <p>Game score {draft.primary} to {draft.opponent}. Coach review leaves the scoreboard unchanged.</p>
    </header>
    <section className="admin-section">
      <h2>Basketball test clip</h2>
      <p>Use a synthetic MP4 with the pilot scoreboard, up to 5 MB and one minute. The draft keeps scoring plays and discards the video.</p>
      <form className="game-form" onSubmit={event => {
        event.preventDefault();
        const clip = new FormData(event.currentTarget).get("clip");
        if (clip instanceof File) void submit(clip);
      }}>
        <label>Choose a clip <input type="file" name="clip" accept="video/mp4" required /></label>
        <button className="button button-primary" disabled={busy}>Generate draft</button>
      </form>
      <p role="status">{message}</p>
      {draft.clips.length > 1 && <ul>{draft.clips.map(c => <li key={c.id}>
        <Link href={path + "?clip=" + c.id}>Clip from {new Date(c.created).toUTCString()}</Link>
      </li>)}</ul>}
    </section>
    {draft.clipId && <section className="admin-section">
      <h2>Clip totals</h2>
      <p>These totals include made shots from this clip only. They stay private to the coaching staff.</p>
      <ul>{draft.lines.map(line => <li key={line.rosterId}>
        {player(line.rosterId)} scored {line.points} points. Field goals {line.fieldGoals}, three-pointers {line.threes}, free throws {line.freeThrows}.
      </li>)}</ul>
      <h2>Review scoring plays</h2>
      {draft.shots.map(shot => <form key={`${draft.clipId}:${shot.at}:${shot.revision}`} className="game-form" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void submit(JSON.stringify({ action: "review", clip_id: draft.clipId, at_ms: shot.at,
          revision: shot.revision, roster_id: form.get("roster"), points: Number(form.get("points")) }));
      }}>
        <h3>{shot.at / 1000} seconds · {shot.revision ? "Reviewed" : "Draft"}</h3>
        <p>Video reading for jersey {shot.jersey} was {shot.observed} {shot.observed === 1 ? "point" : "points"}.</p>
        <label>Player <select name="roster" defaultValue={shot.rosterId}>
          {draft.roster.map(r => <option key={r.id} value={r.id}>{r.name} {r.jersey}</option>)}
        </select></label>
        <label>Points <select name="points" defaultValue={shot.points}>
          <option value="0">Exclude play</option>
          <option value="1">1</option><option value="2">2</option><option value="3">3</option>
        </select></label>
        <button className="button button-primary button-small" disabled={busy}>Save review</button>
      </form>)}
    </section>}
  </>;
}
