import { campaignStatus } from "../../lib/back-office/campaign";
import type { Context } from "../../lib/back-office/model";
import { orderedSponsors, organizationSponsors, sponsorTiers, type Recognition, type Sponsor } from "../../lib/back-office/sponsors";
import { Form, href, PageText } from "./common";

function Tier({ label }: { label: string }) {
  return <span className="sponsor-tier">
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1.7 15.1 8l7 1-5.1 5 1.2 7-6.2-3.3L5.8 21 7 14 1.9 9l7-1z"/>
    </svg>{label}
  </span>;
}

export function SponsorList({ entries }: { entries: Recognition[] }) {
  return <ul className="sponsor-list">
    {entries.map(({ name, tier }) => <li data-sponsor="" key={name}>
      <Tier label={tier} />
      <strong><PageText value={name} /></strong>
    </li>)}
  </ul>;
}

export function OrganizationSponsors({ ctx, organizationId }: { ctx: Context; organizationId: string }) {
  const campaigns = organizationSponsors(ctx, organizationId);
  return <section className="org-sponsors stack">
    <h3>Fundraiser sponsors</h3>
    {campaigns.length ? campaigns.map(c => <div className="stack" key={c.name}>
      <div className="actions"><strong><PageText value={c.name} /></strong><span className="badge">{c.status}</span></div>
      <SponsorList entries={c.sponsors} />
    </div>) : <p className="muted">No sponsors have been added to this organization’s fundraisers yet.</p>}
  </section>;
}

function SponsorForm({ ctx, sponsor }: { ctx: Context; sponsor?: Sponsor }) {
  return <Form ctx={ctx} className="sponsor-form">
    <input type="hidden" name="action" value={sponsor ? "sponsor-update" : "sponsor-add"} />
    {sponsor && <input type="hidden" name="sponsorId" value={sponsor.id} />}
    <label>Sponsor name
      <input name="name" defaultValue={sponsor?.name} required maxLength={90} />
    </label>
    <label>Sponsor tier
      <select name="tier" defaultValue={sponsor?.tier ?? ""} required>
        <option value="" disabled>Choose a tier</option>
        {sponsorTiers.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
      </select>
    </label>
    <button className="btn">{sponsor ? "Save changes" : "Add sponsor"}</button>
  </Form>;
}

export function SponsorOffice({ ctx }: { ctx: Context }) {
  const rows = orderedSponsors(ctx.campaign);
  const ended = campaignStatus(ctx.campaign) === "Ended";
  return <div className="sponsor-office stack">
    <section className="panel stack sponsor-intro">
      <h2>{ended ? "Sponsors" : "Add a sponsor"}</h2>
      <p>{ended ? "This fundraiser has ended. Its sponsors are listed below." :
        "The name and tier appear on the organization dashboard, the fundraiser page and participant pages."}</p>
      {!ended && <SponsorForm ctx={ctx} />}
    </section>
    <section className="panel stack">
      <div className="actions">
        <h2>Fundraiser sponsors ({rows.length})</h2>
        <a href={href(ctx, "preview")}>Preview fundraiser</a>
      </div>
      {!rows.length && <p className="muted">No sponsors yet.</p>}
      {rows.map(({ sponsor: row, label }) =>
        <article className="sponsor-row" data-sponsor="" key={row.id}>
          <div className="sponsor-line"><Tier label={label} /><strong><PageText value={row.name} /></strong></div>
          {!ended && <details>
            <summary aria-label={"Edit " + row.name}>Edit</summary>
            <SponsorForm ctx={ctx} sponsor={row} />
            <Form ctx={ctx} className="sponsor-remove">
              <input type="hidden" name="action" value="sponsor-remove" />
              <input type="hidden" name="sponsorId" value={row.id} />
              <button className="btn secondary" aria-label={"Remove " + row.name}>Remove sponsor</button>
            </Form>
          </details>}
        </article>)}
    </section>
  </div>;
}
