import {
  canEditAgreement, cardPriceCents, currentPayout, shares,
  type Agreement, type Payout, type ProductTerms, type Split,
} from "../../lib/back-office/agreements";
import { campaignTeams, products } from "../../lib/back-office/campaign";
import type { Context } from "../../lib/back-office/model";
import { Form, href, Money } from "./common";

type Props = { ctx: Context };
const channels = ["direct", "board"] as const;
const payees = ["team", "rep", "manager"] as const;

function Decimal({ name, value }: { name: string; value?: number }) {
  return <input type="number" name={name} required min="0" step="0.01" inputMode="decimal"
    defaultValue={value === undefined ? "" : (value / 100).toFixed(2)} />;
}

function ProductEditor({ id, terms }: { id: typeof channels[number]; terms?: ProductTerms }) {
  return <fieldset className="stack">
    <legend>{products[id]}</legend>
    {payees.map(payee => {
      const name = id + "." + payee;
      return <div key={payee} className="grid">
        <label>{shares[payee]} basis
          <select name={name + ".kind"} defaultValue={terms?.[payee].kind} required>
            <option value="percent">Percent</option>
            <option value="dollars">Dollars per unit</option>
          </select>
        </label>
        <label>{shares[payee]} rate<Decimal name={name + ".amount"} value={terms?.[payee].value} /></label>
      </div>;
    })}
  </fieldset>;
}

function AgreementEditor({ ctx }: Props) {
  const terms = ctx.campaign.agreement;
  const card = terms?.card;
  return <details className="panel" open={!terms?.reference}>
    <summary>{terms?.reference ? "Edit campaign agreement" : "Set up campaign agreement"}</summary>
    <Form ctx={ctx} className="stack">
      {terms && !terms.reference && <p>Review the copied rates and enter this fundraiser’s agreement reference before calculating a payout.</p>}
      <label>Agreement reference<input name="reference" defaultValue={terms?.reference} maxLength={80} required /></label>
      <p>Percentages use each sale after refunds, rounded down to cents. Fixed rates apply per unit.
        Fully refunded sales earn nothing. The remainder is platform revenue before costs.</p>
      <div className="grid">
        {channels.map(id => <ProductEditor key={id} id={id} terms={terms?.[id]} />)}
      </div>
      <fieldset className="stack">
        <legend>{products.card} · <Money cents={cardPriceCents} /> each</legend>
        <label>Team volume method
          <select name="method" required defaultValue={card?.method ?? ""}>
            <option value="" disabled>Choose a method</option>
            <option value="progressive">Progressive, each band earns its rate</option>
            <option value="retroactive">Retroactive, highest band applies to all cards</option>
          </select>
        </label>
        <p>Count settled cards after refunds for each team. Start the first band at one card.</p>
        {Array.from({ length: 5 }, (_, i) => <div className="grid" key={i}>
          <label>Tier {i + 1} starts at
            <input name={"from." + i} type="number" min="1" step="1" defaultValue={card?.tiers[i].from} required />
          </label>
          <label>Team dollars per card<Decimal name={"tier." + i} value={card?.tiers[i].teamCents} /></label>
        </div>)}
        <div className="grid">
          <label>Rep dollars per card<Decimal name="rep" value={card?.repCents} /></label>
          <label>Regional manager dollars per card<Decimal name="manager" value={card?.managerCents} /></label>
        </div>
      </fieldset>
      <p className="muted">Saving clears the previous calculation. Review the new amounts before approval.</p>
      <button className="btn" name="action" value="agreement.save">Save agreement</button>
    </Form>
  </details>;
}

function Rate({ split }: { split: Split }) {
  return split.kind === "percent" ? <>{split.value / 100}%</> : <><Money cents={split.value} /> per unit</>;
}

function Terms({ agreement }: { agreement: Agreement }) {
  const card = agreement.card;
  return <section className="panel stack">
    <p className="eyebrow">{agreement.reference ? "Agreement · " + agreement.reference : "Proposed rates"}</p>
    <h2>Product splits</h2>
    <div className="table-wrap"><table>
      <thead><tr><th>Product</th>{payees.map(key => <th key={key}>{shares[key]}</th>)}</tr></thead>
      <tbody>{channels.map(id => <tr key={id}>
        <th scope="row">{products[id]}</th>
        {payees.map(key => <td key={key}><Rate split={agreement[id][key]} /></td>)}
      </tr>)}
        <tr><th scope="row">{products.card}</th><td>By team volume</td>
          <td><Money cents={card.repCents} /> per card</td><td><Money cents={card.managerCents} /> per card</td>
        </tr>
      </tbody>
    </table></div>
    <h3>{card.method === "progressive" ? "Progressive" : "Retroactive"} card tiers</h3>
    <div className="metrics">{card.tiers.map(t => <div className="metric" key={t.from}>
      <span>From {t.from} {t.from === 1 ? "card" : "cards"}</span>
      <strong><Money cents={t.teamCents} /></strong>
    </div>)}</div>
  </section>;
}

function Results({ ctx, payout }: Props & { payout: Payout }) {
  const teams = campaignTeams(ctx);
  return <>{payout.calculation.lines.map(line => <section className="panel stack" key={line.teamId + "/" + line.productId}>
    <h3>{teams.find(t => t.id === line.teamId)!.name} · {products[line.productId]}</h3>
    <div className="table-wrap"><table>
      <thead><tr><th>Stage</th><th>Team proceeds</th><th>Rep commission</th><th>Regional commission</th></tr></thead>
      <tbody>
        {(["calculated", "approved", "paid"] as const).map(stage => {
          const event = payout[stage];
          return <tr key={stage}>
            <th scope="row">{{ calculated: "Calculated", approved: "Approved", paid: "Paid out" }[stage]}</th>
            {event ? <>
              <td><Money cents={line.teamCents} /></td><td><Money cents={line.repCents} /></td>
              <td><Money cents={line.managerCents} /></td>
            </> : <td className="muted" colSpan={3}>No record</td>}
          </tr>;
        })}
      </tbody>
    </table></div>
    <div className="metrics">
      <div className="metric"><span>Platform before costs</span><strong><Money cents={line.platformCents} /></strong></div>
      <div className="metric"><span>Refunds</span><strong><Money cents={line.refundsCents} /></strong></div>
      <div className="metric"><span>Recognition</span><strong>None issued</strong></div>
      <div className="metric"><span>Wallet value issued</span><strong><Money cents={line.walletIssuedCents} /></strong></div>
    </div>
  </section>)}</>;
}

export function AgreementsView({ ctx }: Props) {
  campaignTeams(ctx);
  const { campaign } = ctx;
  const payout = currentPayout(campaign);
  const coordinator = canEditAgreement(ctx);
  const edit = coordinator && !campaign.payout?.approved;
  const ready = !!campaign.agreement?.reference && campaign.sales.length > 0 &&
    campaign.sales.every(sale => sale.settled === true && sale.reconciled === true);
  const hasAmount = payout?.calculation.lines.some(line => line.teamCents || line.repCents || line.managerCents);
  return <div className="stack">
    <section className="panel stack">
      <h2>Payout records</h2>
      <p>TEST records only. No funds move. Approval locks the campaign agreement and receipts.</p>
      {!coordinator && <p className="muted">Only the fundraising coordinator can change rates, calculate or approve a payout.</p>}
      {payout ? <>
        <span className="badge">{payout.paid ? "Paid out · test history" : payout.approved ? "Approved" : "Calculated"}</span>
        {payout.paid && <p>Test receipt {payout.paid.reference} · {payout.paid.at.slice(0, 10)}</p>}
        <div className="actions">
          <a className="btn secondary" href={href(ctx) + "&export=payouts"} download>Export payouts CSV</a>
        </div>
      </> : <p className="muted">{campaign.payout ? "The recorded calculation no longer matches these sales."
        : !campaign.agreement?.reference ? "Waiting for a campaign agreement."
        : !campaign.sales.length ? "Waiting for sales."
        : !ready ? "Waiting for settlement and reconciliation of all TEST sales." : "No payout calculated yet."}</p>}
      {edit && !payout && ready &&
        <Form ctx={ctx}><button className="btn" name="action" value="agreement.calculate">Calculate payout</button></Form>}
    </section>
    {payout && <Results ctx={ctx} payout={payout} />}
    {edit && hasAmount &&
      <Form ctx={ctx}><button className="btn" name="action" value="agreement.approve">Approve calculation</button></Form>}
    {coordinator && payout?.approved && !payout.paid &&
      <Form ctx={ctx} className="panel stack">
        <label>Test receipt reference<input name="receipt" required maxLength={80} /></label>
        <button className="btn" name="action" value="agreement.record">Record test history</button>
      </Form>}
    {campaign.agreement && <Terms agreement={campaign.agreement} />}
    {edit && <AgreementEditor ctx={ctx} />}
  </div>;
}
