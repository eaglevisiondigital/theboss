"use client";

import { useRef, useState } from "react";
import type { Access, restore } from "@/lib/stats/connected";
import type { Shot } from "@/lib/stats/r14/review.mjs";
import styles from "./stats.module.css";

type State = ReturnType<ReturnType<typeof restore>["state"]>;
type Props = Pick<Access, "game" | "org" | "role"> & { initial: State | null };
const roleName = { scorer: "Scorekeeper", reader: "Certified reader", reviewer: "Scorekeeper and reviewer" };

export function StatsReview({ org, game, role, initial }: Props) {
  const [state, setState] = useState(initial);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [coverage, setCoverage] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const endpoint = "/api/review/" + org + "/" + game;
  const official = state?.official;
  const draft = state?.draft;
  const review = role === "reviewer" && !draft?.officialPointer;
  const score = official?.boxScore ?? draft?.boxScore;
  const points = (side: string) => score?.rows.find(item => item.kind === "team" && item.side === side)?.points;
  const ready = state?.events?.every(event => event.status === "confirmed");

  async function submit(action: string, data: File | object) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint + "/" + action, {
        method: "POST", cache: "no-store", redirect: "error",
        headers: { "Content-Type": data instanceof File ? "video/mp4" : "application/json" },
        body: data instanceof File ? data : JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        setMessage("Request declined (" + response.status + "). " + error.code);
        return;
      }
      const updated = await fetch(endpoint, { cache: "no-store", redirect: "error" });
      if (!updated.ok) throw new Error();
      setState(await updated.json());
      setMessage(action === "attach" ? "Recording verified and attached." : "Review saved.");
    } catch {
      setMessage("Could not refresh this game. Reload before trying again.");
    } finally {
      setBusy(false);
    }
  }

  function edit(action: "correct" | "confirm" | "certify", event?: Shot) {
    if (!draft) return;
    void submit("commands", {
      schemaVersion: 1, organizationId: org, gameId: game, runId: draft.boxScore.runId,
      commandId: crypto.randomUUID(), expectedRunRevision: draft.boxScore.revision, action,
      ...(event && { eventId: event.eventId, expectedEventRevision: event.eventRevision }),
      ...(action === "correct" && { patch: { teamOnly: true }, reason: "Verified team only. Shooter unresolved." }),
      ...(action === "certify" && { patch: { coverageReviewed: coverage } }),
    });
  }

  return <section className={styles.panel} data-stats={role}>
    <header><div><p className="eyebrow">BOSS Engage · Synthetic staging · {roleName[role]}</p>
      <h1>Boss Stats</h1><p>Game {game}</p></div>
      {score && <div className={styles.score}><span>{official || draft?.officialPointer ? "Certified" : "Draft"} · Revision {score.revision}</span>
        <strong>Home {points("home")} · Away {points("away")}</strong></div>}</header>
    {role === "scorer" && !state && <form onSubmit={event => {
      event.preventDefault();
      const file = new FormData(event.currentTarget).get("recording");
      if (file instanceof File) void submit("attach", file);
    }}>
      <label>Authorized fixed-view recording <input name="recording" type="file" accept="video/mp4" required /></label>
      <button disabled={busy} className="button button-primary">Attach recording</button>
    </form>}
    {role === "reader" && !official && <p>No certified game yet.</p>}
    {role === "reviewer" && !state && <p>Awaiting the scorekeeper’s recording.</p>}
    <p role="status">{message}</p>
    {state?.events && draft && <>
      <p>Team {state.teamId} · SHA-256 <code>{state.digest}</code></p>
      <div className={styles.grid}>
        <div>
          <h2>Stats recording</h2>
          <video ref={video} src={endpoint + "/media"} controls playsInline muted aria-label="Stats recording" />
          <h2>Scoreboard OCR · {draft.anchors.length} readings</h2>
          <p>{draft.anchors.map(a => <span key={a.mediaMs}>{a.mediaMs / 1000}s · {a.homeScore}–{a.awayScore} </span>)}</p>
        </div>
        <div><h2>Shot review · {state.events.length} events</h2>
          {state.events.map(shot => <article key={shot.eventId} data-shot={shot.eventId}>
            <div><button type="button" onClick={() => { if (video.current) video.current.currentTime = shot.mediaMs / 1000; }}>
              {shot.mediaMs / 1000}s</button> {shot.side} · {shot.value} pt · {shot.outcome}
              <p>{shot.playerId ?? (shot.flags.includes("team_only") ? "Team only" : "Unattributed")} · {shot.status}</p></div>
            {review && shot.status !== "confirmed" && (!shot.playerId && !shot.flags.includes("team_only") ?
              <button className="button button-outline button-small" disabled={busy} onClick={() => edit("correct", shot)}>Attribute to team</button> :
              <button className="button button-outline button-small" disabled={busy} onClick={() => edit("confirm", shot)}>Confirm shot</button>)}
          </article>)}
          {review && <form onSubmit={event => { event.preventDefault(); edit("certify"); }}>
            <label><input type="checkbox" checked={coverage} onChange={e => setCoverage(e.target.checked)} /> I reviewed the full segment</label>
            <button className="button button-primary" disabled={!ready || !coverage || busy}>Certify game</button>
          </form>}
        </div>
      </div>
      {role === "reviewer" && <div><h2>Review history · {draft.audit.length} changes</h2>
        <ol>{draft.audit.map(row => <li key={row.commandId}>Revision {row.toRunRevision} · {row.action} · {row.actorId} · {row.at}</li>)}</ol>
      </div>}
    </>}
    {official && <div className={styles.grid}>
      <div><h2>Family playback</h2>
        <video ref={video} src={endpoint + "/watch"} controls playsInline muted aria-label="Family playback" />
      </div>
      <div><h2>Certified scoring clips · {official.highlights.length}</h2>
        {official.highlights.map(clip => <article key={clip.eventId}>
          <button className="button button-outline button-small" type="button" onClick={() => {
            const film = video.current;
            if (!film) return;
            film.currentTime = clip.startMs / 1000;
            film.ontimeupdate = () => { if (film.currentTime >= clip.endMs / 1000) { film.pause(); film.ontimeupdate = null; } };
            void film.play();
          }}>Play {clip.startMs / 1000}s to {clip.endMs / 1000}s</button>{clip.eventId}</article>)}
        <a className="button button-primary" download href={endpoint + "/export?" + new URLSearchParams({
          runId: official.boxScore.runId, revision: String(official.boxScore.revision),
        })}>Export certified game (JSON)</a>
      </div>
    </div>}
  </section>;
}
