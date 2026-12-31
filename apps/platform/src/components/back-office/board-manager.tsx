import type { Review, Run } from "../../../scripts/back-office/mission-data";
import type { FixtureOutcome, Preparation } from "../../lib/back-office/board-checkout";
import { Money } from "./common";
import { DisplayText, Frame } from "./missions";

type Session = { name: string; csrf: string };
type Manager = Session & {
  admin: boolean;
  board: Review;
  queue: Preparation[];
  events: { outcome: string; intentId: string }[];
  runs: Run[];
  unpaid: number;
};

export function BoardIndex({ name, csrf, items }: Session & { items: { id: string; name: string }[] }) {
  return <Frame name={name} csrf={csrf}>
    <div>
      <p className="eyebrow">TEST · Platform administrator</p>
      <h1>Individual missions trips</h1>
    </div>
    <div className="mission-layout">
      <nav className="panel stack" aria-label="Fundraiser reviews">
        <h2>Lake District fundraisers</h2>
        {items.length ? <ul>{items.map(item =>
          <li key={item.id}><a href={"/missions/" + item.id}>
            <strong><DisplayText value={item.name} /></strong><span aria-hidden="true">›</span>
          </a></li>
        )}</ul> : <p className="muted">No fundraisers to review yet.</p>}
      </nav>
      <aside className="mission-sponsor">
        <p className="eyebrow">Campaign review</p>
        <h2>Before supporters can give</h2>
        <p>Review the trip purpose and proposed fees. Accepting the agreement opens the TEST Money Board.</p>
      </aside>
    </div>
  </Frame>;
}

type Command = { action: "accept" | "calculate" } |
  { action: "fixture"; intentId: string; outcome: FixtureOutcome } |
  { action: "approve" | "run"; runId: string };

function Submit(props: Command & { manager: Manager; children: string }) {
  return <form method="post" action="/">
    <input type="hidden" name="csrf" value={props.manager.csrf} />
    <input type="hidden" name="campaignId" value={props.manager.board.id} />
    <input type="hidden" name="action" value={"mission-" + props.action} />
    {"runId" in props && <input type="hidden" name="runId" value={props.runId} />}
    {props.action === "fixture" && <>
      <input type="hidden" name="intentId" value={props.intentId} />
      <input type="hidden" name="outcome" value={props.outcome} />
    </>}
    <button type="submit" className={props.action === "fixture" && props.outcome !== "captured"
      ? "btn secondary" : "btn"}>{props.children}</button>
  </form>;
}

function Agreement({ manager }: { manager: Manager }) {
  const { accepted, terms, id } = manager.board;
  return <section className="panel stack">
    <div>
      <p className="eyebrow">{accepted ? "Accepted" : "Pending review"}</p>
      <h2>Campaign agreement</h2>
    </div>
    <dl className="board-amounts">
      <div><dt>Reference</dt><dd>{terms.reference}</dd></div>
      <div><dt>Platform fee</dt><dd>{terms.platformBps / 100}%</dd></div>
      <div><dt>Processing fee</dt><dd>{terms.processingBps / 100}%</dd></div>
      <div><dt>Lake District</dt><dd>{(10000 - terms.platformBps - terms.processingBps) / 100}%</dd></div>
    </dl>
    <p className="muted">Rates apply to each receipt after refunds. Lake District receives the remainder for the trip. No personal cash goes to the individual.</p>
    {accepted ? <a className="btn" href={"/give/" + id}>Open supporter page</a>
      : manager.admin ? <Submit manager={manager} action="accept">Accept agreement</Submit>
      : <p>The platform administrator must accept these terms before the supporter page opens.</p>}
  </section>;
}

function Checkouts({ manager }: { manager: Manager }) {
  const { events, queue } = manager;
  return <section className="panel stack">
    <h2>TEST checkouts</h2>
    <p className="muted">Authorization keeps the current hold. A decline releases the tiles. Only capture records a TEST receipt and claims the tiles.</p>
    {queue.length ? queue.map(({ intentId, amountCents, expiresAt }) =>
      <div className="board-checkout" key={intentId}>
        <div>
          <strong><Money cents={amountCents} /></strong> · Checkout {intentId.slice(0, 8)}
          <p className="muted">Hold expires at <time dateTime={expiresAt}>{expiresAt.slice(11, 19)} UTC</time></p>
        </div>
        <div className="actions">
          {!events.some(event => event.intentId === intentId && event.outcome === "authorized") &&
            <Submit manager={manager} action="fixture" intentId={intentId} outcome="authorized">Authorize</Submit>}
          <Submit manager={manager} action="fixture" intentId={intentId} outcome="declined">Decline</Submit>
          <Submit manager={manager} action="fixture" intentId={intentId} outcome="captured">Capture</Submit>
        </div>
      </div>
    ) : <p>No pending checkouts.</p>}
    {!!events.length && <div>
      <h3>TEST outcomes</h3>
      <ul className="board-events">{events.map(({ outcome, intentId }) =>
        <li data-outcome={outcome} key={intentId + outcome}>Checkout {intentId.slice(0, 8)} <strong>{outcome}</strong></li>
      )}</ul>
    </div>}
  </section>;
}

function Payout({ manager, run }: { manager: Manager; run: Run }) {
  const amount = run.result ?? run.calculation;
  const stage = run.result ? "ran" : run.approver ? "approved" : "calculated";
  const stale = amount.lines.length !== manager.unpaid;
  return <article className="board-run stack" data-stage={stage}>
    <div className="actions">
      <h3>{run.result ? "Simulation complete" : run.approver ? "Approved" : "Calculated"}</h3>
      <span className="muted">{amount.lines.length} verified {amount.lines.length === 1 ? "receipt" : "receipts"}</span>
    </div>
    <dl className="board-amounts">
      <div><dt>Gross receipts</dt><dd><Money cents={amount.grossCents} /></dd></div>
      <div><dt>Refunds</dt><dd><Money cents={amount.refundCents} /></dd></div>
      <div><dt>Platform fee</dt><dd><Money cents={amount.platformCents} /></dd></div>
      <div><dt>Processing fee</dt><dd><Money cents={amount.processingCents} /></dd></div>
      <div className="board-net"><dt>Lake District</dt><dd><Money cents={amount.organizationCents} /></dd></div>
      <div><dt>Personal cash</dt><dd><Money cents={run.result?.personalCents ?? 0} /></dd></div>
      <div><dt>Variance</dt><dd><Money cents={amount.varianceCents} /></dd></div>
    </dl>
    {run.result ? <p className="muted">TEST run recorded. No money moved.</p>
      : stale ? <p>Receipts changed. The coordinator must recalculate before approval.</p>
      : !amount.organizationCents || amount.varianceCents !== 0 ? <p>A run requires positive proceeds and zero variance.</p>
      : !manager.admin ? <p>Waiting for the platform administrator to {run.approver ? "run the simulation" : "approve this calculation"}.</p>
      : run.approver ? <Submit manager={manager} action="run" runId={run.id}>Run TEST payout</Submit>
      : <Submit manager={manager} action="approve" runId={run.id}>Approve calculation</Submit>}
  </article>;
}

function Payouts({ manager }: { manager: Manager }) {
  const { admin, runs, unpaid } = manager;
  const open = runs.some(run => !run.result);
  return <section className="panel stack">
    <h2>TEST payout</h2>
    <p>{unpaid} {unpaid === 1 ? "receipt" : "receipts"} awaiting a run.</p>
    {!!unpaid && !admin && <>
      {open && <p className="muted">Recalculating replaces the current calculation and clears any approval.</p>}
      <Submit manager={manager} action="calculate">{open ? "Recalculate payout" : "Calculate payout"}</Submit>
    </>}
    {!!unpaid && admin && !open && <p className="muted">The coordinator must calculate the payout before you can approve it.</p>}
    {runs.map(run => <Payout key={run.id} manager={manager} run={run} />)}
  </section>;
}

export function BoardManager(manager: Manager) {
  const { name, csrf, admin, board } = manager;
  const trip = board.intake;
  return <Frame name={name} csrf={csrf}>
    <div className="actions board-nav">
      <a href="/missions">‹ All fundraisers</a>
      <span className="muted">{admin ? "Platform administrator" : "Fundraising coordinator"}</span>
    </div>
    <section className="mission-hero board-summary">
      <div>
        <p className="eyebrow">TEST campaign · Individual missions trip</p>
        <h1><DisplayText value={trip.name} /></h1>
        <p className="mission-person"><DisplayText value={trip.individual} /> · <DisplayText value={trip.destination} /></p>
      </div>
      <div className="actions">
        <div>Goal<strong><Money cents={trip.goalCents} /></strong></div>
        <div>Ends (UTC)<strong><time dateTime={trip.endsOn}>{trip.endsOn}</time></strong></div>
      </div>
    </section>
    <div className="mission-layout">
      <aside><Agreement manager={manager} /></aside>
      <div className="stack">
        <section className="panel stack">
          <h2>Designated purpose</h2>
          <p><DisplayText value={trip.purpose} /></p>
          <details>
            <summary>Trip story and board settings</summary>
            <p><DisplayText value={trip.why} /></p>
            <p className="muted">{trip.tileCount} tiles starting at <Money cents={trip.startCents} />, increasing by <Money cents={trip.incrementCents} /> per tile. Holds last {trip.holdSeconds / 60} minutes.</p>
          </details>
        </section>
        {board.accepted && admin && <Checkouts manager={manager} />}
        {board.accepted && <Payouts manager={manager} />}
      </div>
    </div>
  </Frame>;
}
