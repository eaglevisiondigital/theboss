/* eslint-disable @next/next/no-html-link-for-pages -- This preview has no Next router. */
import { merchantLink, setupSteps, totals, type MerchantPage, type SetupStep } from "../../lib/portal/merchant";
import { portalPreviewTime } from "../../lib/portal/fixtures";

type Props = { page: MerchantPage };
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const dollars = (cents: number) => money.format(cents / 100);
const day = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
const steps = { profile: "Merchant profile", bank: "Bank destination", review: "Review" };

function Bank({ bank }: { bank: MerchantPage["bank"] }) {
  return <span className="bank-name">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
      <path d="m2 8 10-5 10 5v1H2zM5 11v7m4.7-7v7m4.6-7v7m4.7-7v7M3 18h18M1 21h22" />
    </svg>
    <span><strong>{bank.name}</strong><small>{bank.id === "operating" ? "Operating" : "Reserve"} · •••• {bank.lastFour}</small></span>
  </span>;
}

function Setup({ page, step }: Props & { step: SetupStep }) {
  const { name, kind, owner, setup, design, selected } = page;
  const index = setupSteps.indexOf(step);
  const previous = setupSteps[index - 1];
  const entity = kind === "org" ? "organization" : "team";
  return <>
    <p className="eyebrow">{name}</p>
    <h1>Merchant setup</h1>
    <div className="setup-layout">
      <aside>
        <ol aria-label="Merchant setup steps">
          {setupSteps.map((id, i) => <li key={id} aria-current={id === step ? "step" : undefined}>
            <span aria-hidden="true">{i < index ? "✓" : i + 1}</span>{steps[id]}
          </li>)}
        </ol>
        <p>This walkthrough uses sample accounts. Nothing is sent to a bank or to {design.gateway}.</p>
      </aside>
      <form className="setup-form" method="post">
        <input type="hidden" name="version" value={setup.version} />
        <input type="hidden" name="action" value={"merchant-" + step} />
        <small>Step {index + 1} of {setupSteps.length}</small>
        {step === "profile" && <>
          <h2>Confirm your {entity}</h2>
          <p>Each team or organization has its own merchant account under {design.partner}’s {design.gateway} partnership.</p>
          <dl className="merchant-facts">
            <div><dt>Merchant</dt><dd>{name}</dd></div>
            <div><dt>Account type</dt><dd>{kind === "org" ? "Organization" : "Team"}</dd></div>
            <div><dt>Partner margin</dt><dd>{design.partner} (David)</dd></div>
            <div><dt>Chargebacks</dt><dd>{name}</dd></div>
          </dl>
          <label className="merchant-check"><input type="checkbox" required name="confirm" value="yes" />
            I’m setting up this preview for {name}.</label>
        </>}
        {step === "bank" && <>
          <h2>Choose a bank destination</h2>
          <p>Funds would settle directly into an account owned by {name}. Choose a sample account below.</p>
          <fieldset>
            <legend>Accounts for {name}</legend>
            {page.banks.map(bank => <label key={bank.id}>
              <input name="bank" type="radio" value={bank.id} required defaultChecked={bank.id === selected.id} />
              <Bank bank={bank} />
              {bank.id === setup.onFile && <small>On file</small>}
            </label>)}
          </fieldset>
        </>}
        {step === "review" && <>
          <h2>Review your setup</h2>
          <p>Check the sample destination and who is responsible for card disputes.</p>
          <dl className="merchant-facts">
            <div><dt>Merchant</dt><dd>{name}</dd></div>
            <div><dt>Direct settlement</dt><dd><Bank bank={selected} /></dd></div>
            <div><dt>{design.gateway} partner</dt><dd>{design.partner}</dd></div>
            <div><dt>Chargebacks</dt><dd>{name}’s merchant account</dd></div>
          </dl>
          <label className="merchant-check"><input type="checkbox" name="confirm" value="yes" required />
            I understand this saves a preview only. No merchant will be connected and no funds will move.</label>
        </>}
        <div className="merchant-actions">
          <a className="back" href={merchantLink(owner, previous)}>{previous ? "Back" : "Cancel"}</a>
          <button className="primary">{step === "review" ? "Finish preview" : "Continue"} <span aria-hidden="true">→</span></button>
        </div>
      </form>
    </div>
  </>;
}

function FundBreakdown({ page }: Props) {
  const funds = [...new Set(page.settlements.map(row => row.fund))];
  return <section className="fund-breakdown">
    <h2>Settlements by fund</h2>
    <div className="fund-grid fund-columns" aria-hidden="true">
      <span>Fund</span><span>Gross</span><span>Fees</span><span>Settled</span><span>Pending</span><span>Net</span>
    </div>
    {funds.map(fund => {
      const rows = page.settlements.filter(r => r.fund === fund);
      const { gross, fees, settled, pending } = totals(rows);
      return <details key={fund}>
        <summary className="fund-grid">
          <span><strong>{fund}</strong><small>{rows.length} {rows.length === 1 ? "settlement" : "settlements"}</small></span>
          <span><small>Gross</small>{dollars(gross)}</span>
          <span><small>Fees</small>{dollars(fees)}</span>
          <span><small>Settled</small>{dollars(settled)}</span>
          <span><small>Pending</small>{dollars(pending)}</span>
          <strong><small>Net</small>{dollars(settled + pending)}</strong>
        </summary>
        {rows.map(r => <div className="batch" key={r.reference}>
          <div><strong>{r.reference}</strong> · <time dateTime={r.date}>{day.format(new Date(r.date))}</time></div>
          <span className={r.status === "Settled" ? "settled" : "pending"}>{r.status}</span>
          <div>{dollars(r.gross)} gross − {dollars(r.fees)} fees = <strong>{dollars(r.gross - r.fees)} net</strong></div>
        </div>)}
      </details>;
    })}
    <p className="muted">Sample card settlements only. Internal Boss Bucks transfers are excluded.</p>
  </section>;
}

function Settlements({ page }: Props) {
  const { owner, name, bank, setup, design } = page;
  const { settled, pending } = totals(page.settlements);
  const net = settled + pending;
  const percent = net ? Math.round(settled * 100 / net) : 0;
  const complete = setup.next === "complete";
  return <>
    <div className="settlement-heading">
      <div><p className="eyebrow">{name}</p><h1>Settlements</h1></div>
      <a className={complete ? "secondary" : "primary"} href={merchantLink(owner, setup.next === "complete" ? "profile" : setup.next)}>
        {complete ? "Edit setup" : setup.version ? "Resume setup" : "Start merchant setup"} <span aria-hidden="true">→</span>
      </a>
    </div>
    <div className="settlement-overview">
      <section className="settlement-total">
        <div><h2>Net settlements</h2><strong>{dollars(net)}</strong>
          <p>Sample data as of {day.format(new Date(portalPreviewTime))}</p></div>
        <div className="settlement-chart">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="43" stroke="#555d60" />
            <circle cx="50" cy="50" r="43" stroke="var(--orange)" pathLength="100" strokeDasharray={percent + " 100"} />
          </svg>
          <b>{percent}%</b>settled
        </div>
        <dl>
          <div><dt>Settled</dt><dd>{dollars(settled)}</dd></div>
          <div><dt>Pending</dt><dd>{dollars(pending)}</dd></div>
        </dl>
      </section>
      <section className="panel settlement-bank">
        <h2>Bank destination on file</h2>
        <Bank bank={bank} />
        <dl className="merchant-facts">
          <div><dt>Preview setup</dt><dd>{complete ? "Complete" : setup.version ? "In progress" : "Not started"}</dd></div>
          <div><dt>Merchant account</dt><dd>Not connected</dd></div>
          <div><dt>Open chargebacks</dt><dd>0 · $0.00</dd></div>
        </dl>
      </section>
    </div>
    <FundBreakdown page={page} />
    <p className="muted">Deposits would go directly to {name}’s bank. Chargebacks would stay on {name}’s merchant account.
      {" "}{design.partner} would earn the {design.gateway} partner margin.</p>
  </>;
}

export function Merchant({ page }: Props) {
  const { kind, id, owner, step } = page;
  const org = kind === "org";
  const back: Record<string, string> = org ? { view: "staff", scope: "org-admin", id } : { view: "teams", team: id, tab: "Team funds" };
  return <div className="merchant">
    <div className="merchant-top">
      <a className="back" href={step ? merchantLink(owner) : "/?" + new URLSearchParams(back)}>
        ‹ {step ? "Settlements" : org ? "Organization admin" : "Team funds"}
      </a>
      <strong>Preview only · Payments off</strong>
    </div>
    {step ? <Setup page={page} step={step} /> : <Settlements page={page} />}
  </div>;
}
