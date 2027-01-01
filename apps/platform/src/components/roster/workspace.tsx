"use client";

import { type FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { type RosterData, type RosterMember, type RosterReview } from "@/lib/roster/contracts";
import { type RosterCommand, rosterMaxBytes } from "@/lib/roster/input";
import { parseRosterFile } from "@/lib/roster/file";

export function rosterHref(organization: string, team: string, page = 0) {
  return `/app/teams/roster?org=${organization}&team=${team}${page ? `&page=${page}` : ""}`;
}

const stateLabel = { approved: "Approved", pending: "Pending review", rejected: "Rejected" };
const actionLabel = { add: "Add participant", correct: "Correct assignment", transfer: "Transfer participant" };

function ProposalCard({ entry, organization, busy, submit }: {
  entry: RosterReview;
  organization: string;
  busy: boolean;
  submit: (command: RosterCommand) => void;
}) {
  return <article className="record-card">
    <div className="record-heading">
      <h3>{entry.label}</h3>
      <span>{stateLabel[entry.state]}</span>
    </div>
    <dl className="record-meta">
      <div><dt>Proposal</dt><dd>{actionLabel[entry.operation]}</dd></div>
      {entry.source && <div><dt>From team</dt><dd>{entry.source}</dd></div>}
      {entry.reference && <div><dt>Source reference</dt><dd>{entry.reference}</dd></div>}
      <div><dt>Jersey number</dt><dd>{entry.jersey || "None"}</dd></div>
      <div><dt>Position</dt><dd>{entry.position || "None"}</dd></div>
    </dl>
    {entry.importedContactId && <p>
      <Link href={`/app/invitations?organization=${organization}&contact=${entry.importedContactId}`}>Manage imported contact invitation</Link>
    </p>}
    {entry.state === "pending" && <>
      {entry.duplicate && <p>Possible duplicate. Check prior imports and the current roster before approving.</p>}
      {!entry.ageKnown && entry.operation !== "correct" && <p>Provide age information before approving this assignment.</p>}
      <div className="form-actions">
        <button type="button" className="button button-primary button-small"
          disabled={busy || (!entry.ageKnown && entry.operation !== "correct")}
          onClick={() => submit({ operation: "review", proposal_id: entry.id, decision: "approved" })}>
          Approve {entry.label}
        </button>
        <button type="button" className="button button-outline button-small" disabled={busy}
          onClick={() => submit({ operation: "review", proposal_id: entry.id, decision: "rejected" })}>
          Reject {entry.label}
        </button>
      </div>
    </>}
  </article>;
}

function assignmentFields(event: FormEvent<HTMLFormElement>) {
  const data = new FormData(event.currentTarget);
  return { jersey_number: String(data.get("jersey_number") ?? "").trim() || null,
    position_label: String(data.get("position_label") ?? "").trim() || null };
}

function AssignmentFields({ member }: { member: RosterMember }) {
  return <>
    <label>Jersey number<input name="jersey_number" maxLength={30} defaultValue={member.jersey} /></label>
    <label>Position<input name="position_label" maxLength={80} defaultValue={member.position} /></label>
  </>;
}

export function RosterWorkspace({ data, organization, team, page }: {
  data: RosterData;
  organization: string;
  team: string;
  page: number;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const request = useRef<{ id: string; fingerprint: string } | null>(null);
  const inFlight = useRef(false);
  const router = useRouter();
  const surface = process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  const platform = surface === "platform";
  const [reading, setReading] = useState(false);

  async function submit(command: RosterCommand, next?: string): Promise<boolean> {
    if (inFlight.current) return false;
    const fingerprint = JSON.stringify(command);
    if (request.current?.fingerprint !== fingerprint) request.current = { id: crypto.randomUUID(), fingerprint };
    const body = JSON.stringify({ request_id: request.current.id, command });
    if (new TextEncoder().encode(body).length > rosterMaxBytes) {
      setNotice("");
      setError("The roster exceeds the upload limit. Split it into smaller batches.");
      return false;
    }
    inFlight.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/app/teams/roster/mutate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        setError(typeof result.error === "string" ? result.error : "The roster change could not be confirmed.");
        return false;
      }
      request.current = null;
      setNotice(result.state === "staged" ? "Proposal staged for staff review." : stateLabel[result.state as keyof typeof stateLabel]);
      if (next) router.push(next);
      else router.refresh();
      return true;
    } catch {
      setError("The roster change could not be confirmed. Retry the same request.");
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function importFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reading || inFlight.current) return;
    const form = event.currentTarget;
    const file = new FormData(form).get("roster");
    if (!(file instanceof File)) {
      setNotice("");
      setError("Select a roster file.");
      return;
    }
    setReading(true);
    try {
      const result = await parseRosterFile(file, surface);
      if ("error" in result) {
        setNotice("");
        setError(result.error);
        return;
      }
      if (await submit({ operation: "import", team_id: team, rows: result.rows }, page ? rosterHref(organization, team) : undefined)) {
        form.reset();
      }
    } catch {
      setNotice("");
      setError("The roster file could not be read.");
    } finally {
      setReading(false);
    }
  }

  return <>
    <div aria-live="polite" role="status">{notice}</div>
    {error && <p className="form-notice" role="alert">{error}</p>}
    <section className="admin-section" aria-labelledby="roster-import-heading">
      <h2 id="roster-import-heading">Stage roster import</h2>
      <p>Upload a {platform ? "CSV or XLSX" : "CSV"} of up to 100 participants with headers <code>reference</code>, <code>name</code> and <code>birth_date</code>. Use an existing source reference for reimports and YYYY-MM-DD for dates.</p>
      <p>Optional fields are <code>jersey_number</code>, <code>position_label</code> and <code>guardian_email</code>. Enter a guardian’s address only.</p>
      {platform && <p>Use only synthetic data. Choose one plain sheet without formulas, macros or links. Keep the file under 48 KB. Your browser reads the workbook and sends only the validated roster rows for staff review.</p>}
      <form className="record-search" onSubmit={importFile}>
        <label htmlFor="roster-file">Roster CSV{platform && " or XLSX"}</label>
        <input id="roster-file" name="roster" type="file" accept={platform ? ".csv,text/csv,.xlsx" : ".csv,text/csv"} disabled={busy || reading} required />
        <button className="button button-primary button-small" disabled={busy || reading}>{reading ? "Reading roster…" : "Stage import"}</button>
      </form>
    </section>
    <section className="admin-section" aria-labelledby="roster-review-heading">
      <h2 id="roster-review-heading">Staff review</h2>
      {data.proposals.length === 0 && <p>No proposals on this page.</p>}
      {data.proposals.map(entry => <ProposalCard key={entry.id} entry={entry} organization={organization} busy={busy} submit={submit} />)}
    </section>
    <section className="admin-section" aria-labelledby="roster-active-heading">
      <h2 id="roster-active-heading">Current assignments</h2>
      {data.members.length === 0 && <p>No current assignments on this page.</p>}
      {data.members.map(member => <article className="record-card" key={member.id}>
        <h3>{member.label}</h3>
        <details>
          <summary>Propose roster correction</summary>
          <form className="record-search" onSubmit={event => {
            event.preventDefault();
            void submit({ operation: "correct", team_id: team, source_membership_id: member.id, ...assignmentFields(event) },
              page ? rosterHref(organization, team) : undefined);
          }}>
            <AssignmentFields member={member} />
            <button className="button button-outline button-small" disabled={busy}>Stage correction</button>
          </form>
        </details>
        {data.targets.length > 0 && <details>
          <summary>Propose team transfer</summary>
          <form className="record-search" onSubmit={event => {
            event.preventDefault();
            const targetId = new FormData(event.currentTarget).get("target");
            const target = data.targets.find(choice => choice.id === targetId);
            if (target?.organizationId) void submit({
              operation: "transfer", team_id: target.id, source_membership_id: member.id, ...assignmentFields(event),
            }, rosterHref(target.organizationId, target.id));
          }}>
            <label className="form-field">Destination organization, program and team
              <select name="target" required defaultValue="">
                <option value="" disabled>Choose destination</option>
                {data.targets.map(target =>
                  <option key={target.id} value={target.id}>{[target.organization, target.unit, target.label].filter(Boolean).join(" / ")}</option>)}
              </select>
            </label>
            <AssignmentFields member={member} />
            <button className="button button-outline button-small" disabled={busy}>Stage transfer</button>
          </form>
        </details>}
      </article>)}
    </section>
    {(page > 0 || data.hasMore) && <nav aria-label="Roster pages" className="form-actions">
      {page > 0 && <Link href={rosterHref(organization, team, page - 1)}>Previous roster page</Link>}
      {page < 200 && data.hasMore && <Link href={rosterHref(organization, team, page + 1)}>Next roster page</Link>}
    </nav>}
  </>;
}
