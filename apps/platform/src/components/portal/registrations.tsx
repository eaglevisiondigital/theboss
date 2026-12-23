import { canManageTeam, type PortalAccess } from "../../lib/portal/access";
import { familyFunds } from "../../lib/portal/bucks";
import { portalFixtures as directory } from "../../lib/portal/fixtures";
import { documents, methods, registrationScope, schoolRegistrationTeams, scopes, type Book, type Enrollment, type Offering } from "../../lib/portal/registrations";
import { money } from "../../lib/registration/contracts";
import { Avatar } from "./art";

type Props = { access: PortalAccess; query: URLSearchParams; book: Book };

export function feeLabel(payment: Enrollment["payment"]) {
  switch (payment.status) {
    case "unpaid": return "Unpaid";
    case "card": return "Paid by card (design only)";
    case "bucks": return "Paid from Boss Bucks";
    case "offline": return "Paid offline by " + payment.method + (payment.notes ? " · " + payment.notes : "");
  }
}

function OfferingDetails({ offering }: { offering: Offering }) {
  return <>{offering.scope} · {money(offering.amountCents)}
    {offering.date && <> · <time dateTime={offering.date}>{offering.date}</time></>}</>;
}

function NewForm({ teamId }: { teamId: string }) {
  return <details className="panel">
    <summary>Create a registration</summary>
    <form method="post" action={"/?view=registrations&team=" + teamId} className="stack">
      <input type="hidden" name="action" value="create" />
      <input type="hidden" name="teamId" value={teamId} />
      <label>Registration name<input required name="name" maxLength={100} /></label>
      <div className="split">
        <label>For<select name="scope">{scopes.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Fee in dollars<input required type="number" name="fee" min="0.01" max="9999999.99" step="0.01" /></label>
      </div>
      <label>Registration date (optional)<input type="date" name="date" />
        <small>This date appears on the family calendar.</small>
      </label>
      <label>Agreements and releases<textarea name="fields" rows={4} required maxLength={7200} />
        <small>Use up to 12 lines, one statement per line and 600 characters per statement. Parents must agree to each statement and sign.</small>
      </label>
      <fieldset><legend>Required documents</legend>
        {documents.filter(d => d !== "Release form").map(d => <label className="check" key={d}>
          <input type="checkbox" name="required" value={d} />{d}{d === "Birth certificate" && " (age verification)"}</label>)}
        <small>Teams and parents can also upload release forms.</small>
      </fieldset>
      <button className="primary">Save registration</button>
    </form>
  </details>;
}

export function Registrations({ access, query, book }: Props) {
  if (access.minor) return null;
  const schools = schoolRegistrationTeams(access);
  const teams = [...access.teams, ...schools.filter(t => !access.teams.some(link => link.id === t.id))];
  const teamId = query.get("team") ?? teams.at(0)?.id;
  const team = teams.find(t => t.id === teamId);
  if (!team) return null;
  const manages = canManageTeam(access, team.id, "registration");
  const school = schools.some(t => t.id === team.id);
  const offers = book.offerings.filter(o => o.teamId === team.id);
  const header = <>
    <p className="eyebrow">{team.name}</p><h1>Registrations</h1>
    <nav className="tabs" aria-label="Choose a team">{teams.map(t =>
      <a key={t.id} aria-current={t.id === team.id ? "page" : undefined} href={"/?view=registrations&team=" + t.id}>{t.name}</a>)}</nav>
    {(manages || school) && <NewForm teamId={team.id} />}
  </>;
  if (school && !access.teams.some(t => t.id === team.id)) {
    if (query.has("kid") || query.has("form")) return null;
    return <>
      <a className="back" href={"/?" + new URLSearchParams({ view: "staff", scope: "school-admin" })}>‹ School dashboard</a>
      {header}
      <section className="panel stack">
        <h2>Forms and fees</h2>
        {offers.map(o => <details key={o.id}>
          <summary><span>{o.name}</span><br />
            <small><OfferingDetails offering={o} /></small>
          </summary>
          {o.fields.map((field, i) => <p key={i}>{field}</p>)}
          <p>{o.requirements.join(" · ")}</p>
        </details>)}
        {!offers.length && <p>No registrations are open.</p>}
      </section>
    </>;
  }
  const roster = directory.teams.find(t => t.id === team.id)?.roster;
  if (!roster) return null;
  const kids = directory.kids.filter(k => roster.some(r => r.kidId === k.id) &&
    (manages || access.kids.some(child => child.id === k.id)));
  const kid = query.has("kid") ? kids.find(k => k.id === query.get("kid")) : kids.at(0);
  if (!kid) return null;
  const selected = query.get("form");
  const url = "/?view=registrations&team=" + team.id + "&kid=" + kid.id;
  if (selected !== null) {
    const scope = registrationScope(directory, access, book, selected, kid.id);
    if (!scope || scope.offering.teamId !== team.id) return null;
    const { parent, admin, offering, record, kinds, files } = scope;
    const available = parent ? familyFunds(access, book.ledger)?.funds
      .filter(f => f.kidId === kid.id && f.teamId === team.id)
      .reduce((sum, f) => sum + f.balanceCents, 0) ?? 0 : 0;
    const enough = available >= offering.amountCents;
    const formUrl = url + "&form=" + offering.id;
    const target = <><input type="hidden" name="kidId" value={kid.id} />
      <input type="hidden" name="offeringId" value={offering.id} /></>;
    return <>
      <a className="back" href={url}>‹ Registrations</a>
      <h1>{offering.name}</h1>
      <p>{team.name} · {kid.name} · {offering.scope}
        {offering.date && <> · <time dateTime={offering.date}>{offering.date}</time></>}</p>
      <div className="split">
        <section className="panel stack">
          <h2>Parent agreement</h2>
          {parent && !record ? <form method="post" action={formUrl} className="stack">
            {target}
            {offering.fields.map((f, i) => <label key={i} className="check">
              <input type="checkbox" name={"agree" + i} required value={offering.id} />{f}</label>)}
            <label>Parent signature<input name="signature" required autoComplete="off" />
              <small>Type {access.name} to sign for {kid.name}.</small></label>
            <button className="primary" name="action" value="sign">Sign registration</button>
          </form> : <>
            {offering.fields.map((f, i) => <p key={i}>{f}</p>)}
            {record && <strong>Signed by {record.signature} on {record.signedAt.slice(0, 10)}</strong>}
            {admin && !record && <p>Waiting for a parent to sign.</p>}
          </>}
        </section>
        <section className="panel stack">
          <p className="eyebrow">Registration fee</p>
          <h2>{money(offering.amountCents)}</h2>
          {record && <strong>{feeLabel(record.payment)}</strong>}
          {parent && record?.payment.status === "unpaid" &&
            <form method="post" action={formUrl} className="stack">{target}
              <p>{money(available)} available for {kid.name} on {team.name}.</p>
              <button name="action" value="bucks" disabled={!enough} className={enough ? "primary" : "secondary"}>
                Use Boss Bucks in preview
              </button>
              <small>{enough ? "Only sample Boss Bucks move. Payments are off." :
                "This fee needs " + money(offering.amountCents - available) + " more in this team fund."}</small>
            </form>}
          {admin && record?.payment.status === "unpaid" && <form method="post" action={formUrl} className="stack">
            {target}
            <label>Offline method<select required name="method"><option value="">Choose a method</option>
              {methods.map(m => <option key={m}>{m}</option>)}</select></label>
            <label>Notes<textarea name="notes" maxLength={400} /></label>
            <button name="action" value="offline" className="primary">Mark paid offline</button>
          </form>}
          <details className="design"><summary>Card processing is off</summary>
            <small>Example receipt status · {feeLabel({status: "card"})}</small>
          </details>
        </section>
      </div>
      <section className="panel stack">
        <h2>Documents for {kid.name}</h2>
        {files.map(f => <div className="row" key={f.id}>
          <div><strong>{f.kind}</strong><p className="muted">Uploaded by {directory.people.find(p => p.id === f.uploadedBy)?.name}</p></div>
          <a className="secondary" href={"/document/" + f.id}>Download</a>
        </div>)}
        {!!kinds.length && <form method="post" action={formUrl} encType="multipart/form-data" className="stack">
          {target}
          <div className="split">
            <label>Document type<select name="kind">{kinds.map(d => <option key={d}>{d}</option>)}</select></label>
            <label>Sample file<input required type="file" name="file" accept="application/pdf,image/png,image/jpeg" /></label>
          </div>
          <small>Use test files only. Never upload a real child’s documents. PDF, PNG or JPEG up to 5 MB.</small>
          <button name="action" value="upload" className="primary">Upload document</button>
        </form>}
      </section>
    </>;
  }
  return <>
    {header}
    <nav className="players" aria-label="Choose a player">{kids.map(k =>
      <a key={k.id} aria-current={k.id === kid.id ? "page" : undefined} href={url.replace("kid=" + kid.id, "kid=" + k.id)}>
        <Avatar id={k.id} />{k.name}</a>)}</nav>
    <section className="panel">
      <h2>Forms and fees</h2>
      {offers.map(o => {
        const context = registrationScope(directory, access, book, o.id, kid.id);
        if (!context) return null;
        return <a className="row" key={o.id} href={url + "&form=" + o.id}>
          <div><strong>{o.name}</strong><p className="muted"><OfferingDetails offering={o} />
            {context.record && " · " + feeLabel(context.record.payment)}</p></div><span className="chevron">›</span>
        </a>;
      })}
      {!offers.length && <p>No registrations are open.</p>}
    </section>
  </>;
}
