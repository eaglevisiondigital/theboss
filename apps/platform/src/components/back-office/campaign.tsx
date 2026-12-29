import { canCoordinate, cardPriceCents } from "../../lib/back-office/agreements";
import { campaignTeams, campaignTotals, products } from "../../lib/back-office/campaign";
import { offlineParticipants } from "../../lib/back-office/fundraising-receipts";
import type { Context } from "../../lib/back-office/model";
import { qrSvg } from "../../lib/fundraising/qr-svg";
import { portalPreviewTime } from "../../lib/portal/fixtures";
import { Form, href, Money } from "./common";

type Props = { ctx: Context };

const today = portalPreviewTime.slice(0, 10);
const sharePath = (id: string) => "/share/" + encodeURIComponent(id);
const messagePath = (campaign: string) => "/app/messages?" + new URLSearchParams({ campaign });

function TestSale({ ctx }: Props) {
  const { campaign } = ctx;
  if (campaign.agreement && !campaign.agreement.reference && canCoordinate(ctx)) {
    return <p><a href={href(ctx, "payouts")}>Review the copied rates and save a new agreement</a> before recording TEST sales.</p>;
  }
  const participants = offlineParticipants(ctx);
  if (!participants.length) return null;
  const day = today < campaign.start ? campaign.start : today > campaign.end ? campaign.end : today;
  return <details className="panel staff-sale" id="record-test-sale" open={!campaign.sales.length}>
    <summary>Record a TEST sale</summary>
    <Form ctx={ctx} className="stack">
      <p>Use a fictional offline receipt. This records a settled and reconciled TEST sale. No money moves.</p>
      <div className="grid">
        <label>TEST receipt reference
          <input name="receipt" required maxLength={64} pattern="TEST-[A-Za-z0-9](?:[A-Za-z0-9]|-)*"
            placeholder="TEST-001" title="Start with TEST- and use letters, digits and hyphens."/>
        </label>
        <label>Sale date
          <input type="date" name="day" required min={campaign.start} max={campaign.end} defaultValue={day}/>
        </label>
        <label>Participant and team
          <select name="participantId" required defaultValue="">
            <option value="">Choose a participant</option>
            {participants.map(p => <option key={p.id} value={p.id}>
              {p.name} · {ctx.teams.find(t => t.id === p.teamId)!.name}
            </option>)}
          </select>
        </label>
        <label>Product
          <select name="productId" required defaultValue="">
            <option value="">Choose a product</option>
            <option value="card">{products.card}</option>
            <option value="direct">{products.direct}</option>
          </select>
        </label>
        <label>Units<input type="number" name="quantity" min="1" step="1" required defaultValue="1"/></label>
        <label>Gross amount in dollars<input type="number" name="amount" min="0.01" step="0.01" required/></label>
        <label>Refund in dollars (optional)<input type="number" name="refund" min="0" step="0.01"/></label>
      </div>
      <p className="muted">Cards cost <Money cents={cardPriceCents}/> each. Refund only whole cards. Money Board sales require a verified claim.</p>
      {campaign.payout && <p>Adding a receipt clears the pending payout calculation.</p>}
      <button className="btn" name="action" value="record-test-sale">Record TEST sale</button>
    </Form>
  </details>;
}

function Receipts({ ctx }: Props) {
  const { participants, sales } = ctx.campaign;
  if (!sales.length) return null;
  const names = new Map(participants.map(p => [p.id, p.name]));
  const teams = new Map(ctx.teams.map(t => [t.id, t.name]));
  return <details className="panel">
    <summary>TEST sales receipts ({sales.length})</summary>
    <div className="table-wrap"><table aria-label="TEST sales receipts">
      <thead><tr><th>Receipt</th><th>Participant</th><th>Product</th><th>Gross</th><th>Refunds</th><th>Status</th></tr></thead>
      <tbody>{sales.toReversed().map(sale => <tr key={sale.id}>
        <th scope="row">{sale.id}<div className="muted">{sale.day}</div></th>
        <td>{names.get(sale.participantId)}<div className="muted">{teams.get(sale.teamId)}</div></td>
        <td>{products[sale.productId]} × {sale.quantity}</td>
        <td><Money cents={sale.grossCents}/></td>
        <td><Money cents={sale.refundCents}/></td>
        <td>{!sale.settled ? "Awaiting settlement" : !sale.reconciled ? "Awaiting reconciliation" : "Settled and reconciled"}</td>
      </tr>)}</tbody>
    </table></div>
  </details>;
}

function Controls({ ctx }: Props) {
  const c = ctx.campaign;
  const active = c.status === "active";
  return <section className="panel stack">
    <div className="actions">
      <span className="badge">{active ? "Active" : c.status === "paused" ? "Paused" : "Ended"}</span>
      <strong>{c.start} to {c.end}</strong>
      {c.status !== "ended" && <Form ctx={ctx}>
        <button className="btn secondary" name="action" value={active ? "pause" : "resume"}>{active ? "Pause" : "Resume"}</button>
      </Form>}
      <a className="btn secondary" href={href(ctx) + "&export=earnings"} download>Export earnings CSV</a>
    </div>
    <details>
      <summary>Campaign controls</summary>
      <div className="grid">
        {c.status !== "ended" && <>
          <Form ctx={ctx} className="stack">
            <h3>Campaign dates</h3>
            <label>Start date<input type="date" name="start" required defaultValue={c.start}/></label>
            <label>End date<input type="date" name="end" required defaultValue={c.end}/></label>
            <button className="btn" name="action" value="dates">Save dates</button>
          </Form>
          <Form ctx={ctx} className="stack">
            <h3>Extend fundraiser</h3>
            <label>New end date<input type="date" name="end" min={c.end} required/></label>
            <button className="btn" name="action" value="extend">Extend</button>
          </Form>
        </>}
        <Form ctx={ctx} className="stack">
          <h3>Duplicate fundraiser</h3>
          <p className="muted">Copy dates and roster. The new campaign starts paused with no agreement, sales or prizes.</p>
          <label>New fundraiser name<input name="name" required maxLength={90}/></label>
          <button className="btn" name="action" value="duplicate">Duplicate</button>
        </Form>
        {c.status !== "ended" && <Form ctx={ctx} className="stack">
          <h3>End fundraiser</h3>
          <p className="muted">This permanently closes campaign dates and roster updates. You can still record prize outcomes.</p>
          <button className="btn secondary" name="action" value="end">End fundraiser</button>
        </Form>}
      </div>
    </details>
  </section>;
}

type Earnings = { name: string; raisedCents: number; refundCents: number; quantity: number; team?: string; link?: string };
function Summary({ label, rows, ranked = false }: { label: string; rows: Earnings[]; ranked?: boolean }) {
  return <section className="panel stack">
    <h3>{label}</h3>
    {!rows.length ? <p className="muted">No activity yet.</p> :
      <div className="table-wrap"><table aria-label={label}>
        <thead><tr><th>{ranked ? "Rank" : label}</th><th>Units</th><th>Gross</th><th>Refunds</th></tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>
          <th scope="row">{ranked && <span className="badge">{index + 1}</span>} {row.link ? <a href={row.link}>{row.name}</a> : row.name}
            {row.team && <div className="muted">{row.team}</div>}
          </th>
          <td>{row.quantity}</td>
          <td><Money cents={row.raisedCents}/></td>
          <td><Money cents={row.refundCents}/></td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}

function Overview({ ctx }: Props) {
  const teams = campaignTeams(ctx);
  const { campaign } = ctx;
  const totals = campaignTotals(campaign);
  const name = (id: string) => teams.find(t => t.id === id)!.name;
  const live = campaign.status === "active" && campaign.start <= today && today <= campaign.end;
  const path = sharePath(campaign.id);
  return <div className="stack">
    <div className="metrics">
      <div className="metric">Gross receipts<strong><Money cents={totals.raisedCents}/></strong></div>
      <div className="metric">Refunds<strong><Money cents={totals.refundCents}/></strong></div>
      <div className="metric">Participants<strong>{totals.participants.length}</strong></div>
    </div>
    <nav className="actions staff-links" aria-label="Fundraiser tools">
      {live && <a className="btn" href={path}>Fundraiser page</a>}
      <a className={live ? undefined : "btn"} href={"/?page=preview&campaign=" + encodeURIComponent(campaign.id)}>Preview fundraiser</a>
      <a href="#leaderboard">Leaderboard</a>
      <a href={href(ctx, "share") + "#qr"}>Share link and QR</a>
      <a href={messagePath(campaign.id)}>Message in Boss Engage</a>
      <a href={href(ctx, "groups")}>Create or copy a fundraiser</a>
    </nav>
    <Controls ctx={ctx}/>
    <TestSale ctx={ctx}/>
    {!campaign.participants.length && campaign.status !== "ended" &&
      <p><a href={href(ctx, "roster")}>Add participants or import the roster</a> to start tracking earnings.</p>}
    <h2>Earnings</h2>
    <div className="grid">
      <Summary label="By product" rows={totals.products}/>
      <Summary label="By day" rows={totals.days}/>
    </div>
    <Receipts ctx={ctx}/>
    <h2 id="leaderboard">Leaderboard</h2>
    <p className="muted">Ranked by gross receipts from participant activity. Refunds appear separately.</p>
    <div className="grid">
      <Summary label="By participant" ranked rows={totals.participants.map(p => ({
        ...p, team: name(p.teamId), link: live ? path + "/" + encodeURIComponent(p.id) : undefined,
      }))}/>
      <Summary label="By team" ranked rows={totals.teams.map(t => ({
        ...t, name: name(t.id), link: "/team/" + encodeURIComponent(t.id),
      }))}/>
    </div>
  </div>;
}

function Challenges({ ctx }: Props) {
  const c = ctx.campaign;
  const teams = campaignTeams(ctx);
  const choices = c.participants.map(p => ({
    id: p.id, label: p.name + " · " + teams.find(team => team.id === p.teamId)!.name,
  }));
  return <div className="grid">
    {c.status !== "ended" && <section className="panel stack">
      <h2>New challenge</h2>
      <Form ctx={ctx} className="stack">
        <label>Challenge<input name="title" required maxLength={90} placeholder="First to sell 20 cards"/></label>
        <label>Prize<input name="prize" required maxLength={100} placeholder="Team sweatshirt"/></label>
        <button className="btn" name="action" value="create">Create challenge</button>
      </Form>
    </section>}
    {!c.challenges.length && <p className="muted">No challenges yet.</p>}
    {c.challenges.map(item => <section className="panel stack" key={item.id}>
      <p className="eyebrow">{item.status}</p>
      <h2>{item.title}</h2>
      <p>Prize · {item.prize}</p>
      {item.status === "open" ? <>
        {c.status !== "ended" && <Form ctx={ctx} className="stack">
          <input type="hidden" name="challengeId" value={item.id}/>
          <label>Challenge<input name="title" required maxLength={90} defaultValue={item.title}/></label>
          <label>Prize<input name="prize" required maxLength={100} defaultValue={item.prize}/></label>
          <button className="btn" name="action" value="edit">Save changes</button>
        </Form>}
        <Form ctx={ctx}>
          <input type="hidden" name="challengeId" value={item.id}/>
          <button className="btn secondary" name="action" value="close">Close challenge</button>
        </Form>
      </> : item.outcome ? <>
        <strong>{choices.find(p => p.id === item.participantId)?.label}</strong>
        <p>{item.outcome}</p>
      </> : choices.length ? <Form ctx={ctx} className="stack">
        <input type="hidden" name="challengeId" value={item.id}/>
        <label>Winner<select name="participantId" required defaultValue="">
          <option value="">Choose a participant</option>
          {choices.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select></label>
        <label>Prize outcome<input name="outcome" required maxLength={160} placeholder="Presented at practice"/></label>
        <button className="btn" name="action" value="outcome">Record outcome</button>
      </Form> : <p className="muted">No eligible participants.</p>}
    </section>)}
  </div>;
}

function Roster({ ctx }: Props) {
  const teams = campaignTeams(ctx);
  const c = ctx.campaign;
  return <div className="stack">
    {c.status !== "ended" && <div className="grid">
      <section className="panel stack">
        <h2>Add a participant</h2>
        <Form ctx={ctx} className="stack">
          <label>Name<input name="name" maxLength={80} required/></label>
          <label>Official team<select name="team" required>
            {teams.map(team => <option key={team.id} value={team.name}>{team.name}</option>)}
          </select></label>
          <label>Jersey number (optional)<input name="jersey" inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3}/></label>
          <button className="btn" name="action" value="add">Add participant</button>
        </Form>
      </section>
      <section className="panel stack">
        <h2>Import CSV</h2>
        <p>Use the header <code>name,team,jersey</code>. The jersey column is optional. Use exact team names.</p>
        <ul>{teams.map(t => <li key={t.id}>{t.name}</li>)}</ul>
        <Form ctx={ctx} className="stack" encType="multipart/form-data">
          <label>Roster file<input type="file" name="file" required accept=".csv,text/csv"/></label>
          <small>Up to 100 rows and 48 KB. Use fictional names only.</small>
          <button className="btn" name="action" value="import">Import roster</button>
        </Form>
      </section>
    </div>}
    <section className="panel stack">
      <div className="actions"><h2>Campaign roster</h2>
        <a className="btn secondary" href={href(ctx) + "&export=roster"} download>Export roster CSV</a>
      </div>
      {c.participants.length ? <div className="table-wrap"><table aria-label="Campaign roster">
        <thead><tr><th>Participant</th><th>Official team</th><th>Jersey</th></tr></thead>
        <tbody>{c.participants.map(p => <tr key={p.id}><th scope="row">{p.name}</th>
          <td>{teams.find(t => t.id === p.teamId)!.name}</td><td>{p.jersey ?? "None"}</td>
        </tr>)}</tbody>
      </table></div> : <p className="muted">No participants yet.</p>}
    </section>
  </div>;
}

async function shareCard(title: string, link: string) {
  const src = "data:image/svg+xml;base64," + Buffer.from(await qrSvg(link)).toString("base64");
  return <section key={link} className="panel stack">
    <h3>{title}</h3>
    {/* eslint-disable-next-line @next/next/no-img-element -- Local QR SVG on a standalone server. */}
    <img src={src} alt={"QR code for " + title} width={180} height={180}/>
    <a href={link}>{link}</a>
    <a className="btn secondary" href={src} download="fundraiser-qr.svg">Download QR</a>
  </section>;
}

export async function CampaignView({ ctx }: Props) {
  const teams = campaignTeams(ctx);
  if (ctx.page === "overview") return <Overview ctx={ctx}/>;
  if (ctx.page === "challenges") return <Challenges ctx={ctx}/>;
  if (ctx.page === "roster") return <Roster ctx={ctx}/>;
  if (ctx.page !== "share") throw new Error("Campaign page unavailable.");
  const c = ctx.campaign;
  const campaignLink = ctx.origin + sharePath(c.id);
  return <div className="stack">
    <section className="panel stack">
      <h2>Campaign messages</h2>
      <a className="btn" href={messagePath(c.id)}>Message in Boss Engage</a>
    </section>
    <h2 id="qr">Links and QR codes</h2>
    <p className="muted">These links work during the active campaign in the private preview. Payments are off.</p>
    <div className="grid">
      {await shareCard(c.name, campaignLink)}
      {await Promise.all(c.participants.map(p => shareCard(p.name + " · " + teams.find(t => t.id === p.teamId)!.name,
        campaignLink + "/" + encodeURIComponent(p.id))))}
    </div>
  </div>;
}
