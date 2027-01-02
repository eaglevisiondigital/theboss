import { familyBooks, offlineMethods, settlementBooks, teamBooks } from "../../lib/back-office/books";
import type { Context } from "../../lib/back-office/model";
import { Form, Money } from "./common";

type Amounts = { raisedCents: number; spentCents: number; balanceCents: number };
type Family = NonNullable<ReturnType<typeof familyBooks>>;

function Totals({ amounts }: { amounts: Amounts }) {
  return <div className="metrics">
    <div className="metric">Raised<strong><Money cents={amounts.raisedCents} /></strong></div>
    <div className="metric">Spent<strong><Money cents={amounts.spentCents} /></strong></div>
    <div className="metric">Balance<strong><Money cents={amounts.balanceCents} /></strong></div>
  </div>;
}

function Entries({ rows }: { rows: Family["entries"] | NonNullable<ReturnType<typeof teamBooks>>["drives"][number]["funds"] }) {
  if (!rows.length) return <p className="muted">No posted credits yet.</p>;
  return <div className="table-wrap"><table>
    <thead><tr><th>Kid · Team · Fundraiser</th><th>Raised</th><th>Spent</th><th>Balance</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.id}>
      <th scope="row">{row.kid}<br /><small className="muted">{row.team} · {row.fundraiser}</small></th>
      <td><Money cents={row.raisedCents} /></td>
      <td><Money cents={row.spentCents} /></td>
      <td><Money cents={row.balanceCents} /></td>
    </tr>)}</tbody>
  </table></div>;
}

function Fees({ ctx, fees }: { ctx: Context; fees: Family["fees"] }) {
  return <section className="stack">
    <h2>Registration fees</h2>
    {!fees.length && <p className="muted">No registration fees.</p>}
    <div className="grid">
      {fees.map(fee => <article className="panel stack" key={fee.id}>
        <div>
          <span className="badge">{fee.method ?? "Due"}</span>
          <h3>{fee.title}</h3>
          <p>{fee.kid} · {fee.team}</p>
          <p className="muted">{fee.fundraiser}</p>
        </div>
        <div className="actions">
          <span>Owed <strong><Money cents={fee.owedCents} /></strong></span>
          <span>Paid <strong><Money cents={fee.paidCents} /></strong></span>
        </div>
        {fee.note && <p>Admin note · {fee.note}</p>}
        {fee.canMark && <details>
          <summary>Record payment</summary>
          <Form ctx={ctx} className="stack">
            <input type="hidden" name="feeId" value={fee.id} />
            <label>Method<select name="method" required defaultValue="">
              <option value="" disabled>Choose a method</option>
              {offlineMethods.map(method => <option key={method}>{method}</option>)}
            </select></label>
            <label>Admin note<input name="note" maxLength={400} required /></label>
            <button className="btn" name="action" value="offline">Mark as paid</button>
          </Form>
        </details>}
        {fee.canPay && <Form ctx={ctx}>
          <input type="hidden" name="feeId" value={fee.id} />
          <button className="btn" name="action" value="bucks">Pay with Boss Bucks</button>
          <p className="muted">Internal transfer to the team. No card fee.</p>
        </Form>}
        {ctx.page === "family" && !fee.method && !fee.canPay &&
          <p className="muted">Not enough eligible Boss Bucks for this registration.</p>}
      </article>)}
    </div>
  </section>;
}

function FamilyView({ ctx, data }: { ctx: Context; data: Family }) {
  const { account, entries, fees } = data;
  const groups = [
    { label: "Kid", rows: account.byKid, names: ctx.actor.kids },
    { label: "Team", rows: account.byTeam, names: ctx.actor.teams },
    { label: "Fundraiser", rows: account.byFundraiser, names: ctx.state.campaigns },
  ];
  return <div className="stack">
    <section className="panel stack">
      <h2>Boss Bucks</h2>
      <Totals amounts={account.total} />
      <p className="muted">Only posted credits count. Each registration can use the funds assigned to it.</p>
    </section>
    <section className="panel stack">
      <h2>Family allocations</h2>
      <p className="muted">Group the same balance three ways.</p>
      {groups.map(({ label, rows, names }) => <details key={label} name="allocation" open={label === "Kid"}>
        <summary>By {label.toLowerCase()}</summary>
        <div className="table-wrap"><table>
          <thead><tr><th>{label}</th><th>Raised</th><th>Spent</th><th>Balance</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <th scope="row">{names.find(n => n.id === row.id)?.name}</th>
            <td><Money cents={row.raisedCents} /></td>
            <td><Money cents={row.spentCents} /></td>
            <td><Money cents={row.balanceCents} /></td>
          </tr>)}</tbody>
        </table></div>
      </details>)}
    </section>
    <section className="panel stack"><h2>Individual funds</h2><Entries rows={entries} /></section>
    <Fees ctx={ctx} fees={fees} />
  </div>;
}

function TeamView({ ctx, data }: { ctx: Context; data: NonNullable<ReturnType<typeof teamBooks>> }) {
  return <div className="stack">
    <section className="panel stack">
      <p className="eyebrow">{data.team}</p>
      <h2>Team Boss Bucks</h2>
      <div className="metric">Available to withdraw<strong><Money cents={data.account.balanceCents} /></strong></div>
      <p className="muted">From registration fees paid with Boss Bucks. Withdrawals are off.</p>
    </section>
    {data.drives.map(drive => <section className="panel stack" key={drive.id}>
      <p className="eyebrow">Team books</p>
      <h2>{drive.name}</h2>
      <Totals amounts={drive} />
      <Entries rows={drive.funds} />
      <p>Team fee credits · <Money cents={drive.availableCents} /></p>
      <p className="muted">End-of-fundraiser transfer · {drive.transferState}</p>
    </section>)}
    <Fees ctx={ctx} fees={data.fees} />
  </div>;
}

function SettlementView({ ctx }: { ctx: Context }) {
  const organizations = settlementBooks(ctx);
  if (!organizations?.length) return null;
  return <div className="stack">{organizations.map(org => <section className="panel stack" key={org.design?.merchantOrganizationId}>
    <p className="eyebrow">{org.design?.partner} · {org.design?.gateway} partner account</p>
    <h2>{org.name}</h2>
    <p>Each organization settles through its own merchant account to its own bank.</p>
    <div className="actions"><span className="badge">Merchant setup pending</span><span className="badge">Bank setup pending</span></div>
    {org.merchantRef && <p role="status">TEST · {org.merchantRef}. These sample records move no money.</p>}
    <h3>Settlements</h3>
    <div className="table-wrap"><table>
      <thead><tr><th>Date</th><th>Bank</th><th>Amount</th><th>Status</th></tr></thead>
      <tbody>{org.settlements.map(row => <tr key={row.id}>
        <td>{row.date}</td><td>{row.bankRef}<br />{row.transactionRef}</td><td><Money cents={row.amountCents} /></td><td>{row.status}</td>
      </tr>)}
      {!org.settlements.length && <tr><td colSpan={4}>No settlements.</td></tr>}</tbody>
    </table></div>
    <h3>Chargebacks</h3>
    <div className="table-wrap"><table>
      <thead><tr><th>Transaction</th><th>Respond by</th><th>Amount</th><th>Status</th></tr></thead>
      <tbody>{org.chargebacks.map(row => <tr key={row.id}>
        <td>{row.transactionRef}</td><td>{row.respondBy}</td><td><Money cents={row.amountCents} /></td><td>{row.status}</td>
      </tr>)}
      {!org.chargebacks.length && <tr><td colSpan={4}>No chargebacks.</td></tr>}</tbody>
    </table></div>
  </section>)}</div>;
}

export function BooksView({ ctx }: { ctx: Context }) {
  if (ctx.page === "settlement") return <SettlementView ctx={ctx} />;
  const family = familyBooks(ctx);
  if (family) return <FamilyView ctx={ctx} data={family} />;
  const team = teamBooks(ctx);
  return team && <TeamView ctx={ctx} data={team} />;
}
