import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IntakeForm } from "@/components/intake/IntakeForm";
import { requireSession } from "@/lib/auth/session";
import { record } from "@/lib/fundraising/contracts";
import type { IntakeAction } from "@/lib/intake/command";
import { intakePath, type IntakeList, type ManagedSet } from "@/lib/intake/model";
import { statUuid } from "@/lib/stat-intelligence/input";
import { createClient } from "@/lib/supabase/server";
import styles from "./office.module.css";

export const metadata = { title: "Fundraising pages" };
export const dynamic = "force-dynamic";

const day = 86_400_000;
const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const statusText = { active: "Active", paused: "Paused", ended: "Ended" };

function Office({ campaign }: { campaign: ManagedSet }) {
  const { id, status, organizationId, version, endsOn, participants, intake } = campaign;
  const today = Date.parse(isoDate(Date.now()));
  const latest = isoDate(today + 365 * day);
  const live = status === "active";

  function control(action: Exclude<IntakeAction, "create">, label: string) {
    return <form method="post" action={intakePath + "/" + action}>
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="requestId" value={randomUUID()} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      {action === "extend" && <label>New end date
        <input type="date" name="endsOn" required min={isoDate(Date.parse(endsOn) + day)} max={latest} />
      </label>}
      {action === "end" && <label><input type="checkbox" required /> Close all pages permanently</label>}
      <button className="button button-outline" type="submit">{label}</button>
    </form>;
  }

  return <>
    <h1>{intake.name}</h1>
    <p className={styles.summary}><strong>{statusText[status]}</strong>
      <span>Ref. {id.slice(0, 8)}</span>
      <span>End date <time dateTime={endsOn}>{endsOn}</time> (UTC)</span>
      <span>${intake.goal.toLocaleString("en-US")} goal</span></p>
    <section className={styles.panel}>
      <h2>Fundraising pages</h2>
      {live ? <Link className="button button-primary" prefetch={false} href={"/give/" + id}>Open fundraiser</Link>
        : <p>Supporters can’t open these pages.</p>}
      <h3>Participant pages ({participants.length})</h3>
      <ol className={styles.roster}>{participants.map(person => <li key={person.id}>
        {live ? <Link prefetch={false} href={"/give/" + id + "/" + person.id}>{person.name}</Link> : person.name}
      </li>)}</ol>
    </section>
    <section className={styles.panel}>
      <h2>Manage all pages</h2>
      <p>Duplicating creates a separate active fundraiser with new links and at least 30 days to run.</p>
      <div className={styles.controls}>
        {control("duplicate", "Duplicate")}
        {live && control("pause", "Pause")}
        {status === "paused" && control("resume", "Resume")}
        {status !== "ended" && endsOn < latest && control("extend", "Extend")}
        {status !== "ended" && control("end", "End fundraiser")}
      </div>
    </section>
    <section className={styles.panel}>
      <h2>Where the money goes</h2>
      <p>{intake.why}</p>
      <p>{campaign.payoutRoute === "parent_boss_bucks_then_organization"
        ? "Camp money goes to the parent’s Boss Bucks account first, then to the organization."
        : "Gifts go to the stated purpose."} Individuals can’t take this money as cash.</p>
    </section>
  </>;
}

function Dashboard({ list, org }: { list: IntakeList; org?: string }) {
  const selected = list.organizations.find(item => item.id === org) ??
    (!org && list.organizations.length === 1 ? list.organizations[0] : undefined);
  const sets = list.sets.filter(item => item.organizationId === selected?.id);
  return <>
    <h1>Fundraising pages</h1>
    {list.organizations.length === 0 && <p>You need coordinator access for an approved organization to create pages.</p>}
    {org && !selected && <p>This organization isn’t available. <Link href={intakePath}>View eligible organizations</Link></p>}
    {list.organizations.length > 1 && <nav className={styles.summary} aria-label="Choose an organization">
      {list.organizations.map(item => <Link key={item.id} href={intakePath + "?org=" + item.id}
        aria-current={selected?.id === item.id ? "page" : undefined}>{item.name}</Link>)}
    </nav>}
    {selected && <>
      <h2>{selected.name}</h2>
      {sets.length > 0 && <ul className={styles.sets}>{sets.map(item =>
        <li key={item.id}>
          <Link prefetch={false} href={intakePath + "?set=" + item.id}>{item.name} · Ref. {item.id.slice(0, 8)}</Link>
          <span>{item.participantCount} {item.participantCount === 1 ? "participant" : "participants"}</span>
          <span>{statusText[item.status]} · {item.endsOn}</span>
        </li>)}</ul>}
      <h2>Start a fundraiser</h2>
      <p>Use approved display names and photos only. Creating pages makes them available to preview visitors right away.</p>
      <IntakeForm key={selected.id} organizationId={selected.id} requestId={randomUUID()} />
    </>}
  </>;
}

export default async function IntakePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(intakePath);
  const { set, org, problem } = await searchParams;
  if ((set !== undefined && !statUuid(set)) || (org !== undefined && !statUuid(org))) notFound();
  const client = await createClient();
  const { data, error } = await client.rpc("boss_intake_read", { set_id: set });
  if (error?.code === "PT404" || error?.code === "PT403") notFound();
  if (error || !record(data)) return <p role="alert">We couldn’t load your fundraising pages. Try again later.</p>;
  const detail = set && data.id === set && statUuid(data.organizationId) && data.personalCash === false &&
    record(data.intake) && Array.isArray(data.participants) ? data as unknown as ManagedSet : null;
  if (set ? !detail : !Array.isArray(data.organizations) || !Array.isArray(data.sets)) notFound();
  return <div className={styles.office}>
    {detail ? <Link href={intakePath + "?org=" + detail.organizationId}>All fundraising pages</Link>
      : <Link href="/app/fundraising">Fundraising</Link>}
    <p className={styles.notice}>Coordinator preview · Payments are off.</p>
    {problem && <p role="alert">{problem === "changed" ? "The fundraiser changed. Review the latest details before trying again."
      : problem === "invalid" ? "Check your entries and dates before trying again."
      : "We couldn’t confirm this change. Check your fundraising pages before trying again."}</p>}
    {detail ? <Office campaign={detail} /> : <Dashboard list={data as unknown as IntakeList} org={org} />}
  </div>;
}
