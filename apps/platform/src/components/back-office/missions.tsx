import type { ReactNode } from "react";
import { missionLimits, type Mission } from "../../lib/back-office/mission";
import { Money } from "./common";
import { Header } from "./shell";

type Session = { name: string; csrf: string };
type IntakeProps = Session & { items: { id: string; name: string }[]; error?: string };
type PageProps = Session & {
  mission: Mission; children: ReactNode;
  verified?: { gross: number; refunds: number };
};

export function Frame({ name, csrf, children }: Session & { children: ReactNode }) {
  return <div className="account missions">
    <a className="skip" href="#content">Skip to content</a>
    <Header name={name} csrf={csrf} />
    <main id="content" className="stack">
      {children}
      <footer>TEST preview · Sample data only. Payments and payouts are off.</footer>
    </main>
  </div>;
}

function Dollars({ name }: { name: "goal" | "start" | "increment" }) {
  return <input type="number" name={name} inputMode="decimal" min="1" max="100000000" step="0.01" required />;
}

function PageDetails() {
  const start = new Date();
  const end = new Date(start.getTime() + 365 * 86_400_000);
  return <section className="panel stack">
    <h2>Fundraiser page</h2>
    <p className="muted">Supporters will see these details. Use sample names and a general destination. Leave out contact details, links and travel arrangements.</p>
    <label>Fundraiser name<input name="name" maxLength={missionLimits.name} required /></label>
    <div className="mission-pair">
      <label>Individual display name<input name="individual" maxLength={missionLimits.individual} required /></label>
      <label>Destination<input name="destination" maxLength={missionLimits.destination} required /></label>
      <label>Goal in dollars<Dollars name="goal" /></label>
      <label>End date (UTC)<input name="endsOn" type="date" min={start.toISOString().slice(0, 10)}
        max={end.toISOString().slice(0, 10)} aria-describedby="mission-date" required /></label>
    </div>
    <p id="mission-date" className="muted">Choose an end date within the next 365 days.</p>
    <label>Trip story<textarea name="why" rows={4} maxLength={missionLimits.why} required /></label>
    <label>Designated purpose<input name="purpose" maxLength={missionLimits.purpose} required /></label>
    <p className="muted">Describe what the trip funds will cover, such as supplies or transportation.</p>
  </section>;
}

function BoardSettings() {
  return <section className="panel stack">
    <h2>Money Board</h2>
    <p className="muted">Start with the first tile amount, then increase each tile by the same amount. Both amounts must be at least <Money cents={100} />.</p>
    <div className="mission-pair">
      <label>Number of tiles (1 to 50)<input type="number" name="tileCount" inputMode="numeric" min="1" max="50" required /></label>
      <label>Hold time (8 to 10 minutes)<input type="number" name="holdMinutes" inputMode="numeric" min="8" max="10" required /></label>
      <label>First tile in dollars<Dollars name="start" /></label>
      <label>Increase per tile in dollars<Dollars name="increment" /></label>
    </div>
  </section>;
}

function Rate({ name }: { name: "processingPercent" | "platformPercent" }) {
  return <input name={name} type="text" inputMode="decimal" pattern="[0-9]{1,3}([.][0-9]{1,2})?"
    title="Enter a percentage with up to two decimal places, without the percent sign." required />;
}

function Agreement() {
  return <section className="panel stack">
    <h2>Proposed fees</h2>
    <p className="muted">These terms are suggestions until the TEST platform administrator accepts them. Supporters cannot see this agreement.</p>
    <div className="mission-pair">
      <label>Platform fee (%)<Rate name="platformPercent" /></label>
      <label>Processing fee (%)<Rate name="processingPercent" /></label>
    </div>
    <label>Agreement reference<input name="agreement" maxLength={80} required /></label>
  </section>;
}

export function DisplayText({ value }: { value: string }) {
  return value.split(/(\$)(?=\d)/).map((part, i) =>
    part === "$" ? <sup className="mission-currency" key={i}>$</sup> : part);
}

export function MissionIntake({ name, csrf, items, error }: IntakeProps) {
  return <Frame name={name} csrf={csrf}>
    <div>
      <p className="eyebrow">Lake District · Fundraising coordinator</p>
      <h1>Individual missions trips</h1>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="mission-layout">
      <aside className="stack">
        <section className="mission-sponsor">
          <p className="eyebrow">Sponsoring organization</p>
          <h2>Lake District</h2>
          <p>Funds go to Lake District for the designated trip purpose. Individuals receive no personal cash.</p>
        </section>
        <nav className="panel stack" aria-label="Fundraiser pages">
          <h2>Your fundraisers</h2>
          {items.length ? <ul>{items.map(item =>
            <li key={item.id}><a href={"/missions/" + item.id}>
              <strong><DisplayText value={item.name} /></strong><span aria-hidden="true">›</span>
            </a></li>
          )}</ul> : <p className="muted">Your first fundraiser will appear here when you create it.</p>}
        </nav>
      </aside>
      <form method="post" action="/" className="stack" autoComplete="off">
        <input type="hidden" name="csrf" value={csrf} />
        <input type="hidden" name="action" value="mission-create" />
        <input type="hidden" name="type" value="missions-trip" />
        <PageDetails />
        <BoardSettings />
        <Agreement />
        <div className="actions">
          <button className="btn" type="submit">Create fundraiser</button>
          <p className="muted">All fields are required.</p>
        </div>
      </form>
    </div>
  </Frame>;
}

function RouteArt() {
  return <svg className="mission-route" viewBox="0 0 320 240" aria-hidden="true" fill="none">
    <g stroke="#41474a" strokeWidth="1.3" transform="rotate(-18 194 142)">
      <circle cx="194" cy="142" r="120" />
      <ellipse cx="194" cy="142" rx="73" ry="120" />
      <path d="M194 22v240M74 142h240M88 86q106 40 212 0M88 198q106-40 212 0" />
    </g>
    <path d="M34 183C80 74 147 125 125 166S49 94 228 94" stroke="#ff6926" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 10" />
    <circle cx="34" cy="183" r="12" fill="#ff4f00" />
    <circle cx="34" cy="183" r="5" fill="white" />
    <path d="M235 98q-29-32-29-48a29 29 0 0 1 58 0q0 16-29 48Z" fill="#ff4f00" />
    <circle cx="235" cy="50" r="12" fill="white" />
  </svg>;
}

export function MissionPage({ name, csrf, mission, children, verified }: PageProps) {
  const end = new Date(mission.endsOn).toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "long" });
  return <Frame name={name} csrf={csrf}>
    <section className="mission-hero">
      <div>
        <p className="eyebrow">Individual missions trip</p>
        <h1><DisplayText value={mission.name} /></h1>
        <p className="mission-person"><strong><DisplayText value={mission.individual} /></strong> · <DisplayText value={mission.destination} /></p>
        <div className="actions">
          <div>Goal <strong><Money cents={mission.goalCents} /></strong></div>
          <div>Ends <strong><time dateTime={mission.endsOn}>{end}</time></strong></div>
          <a className="btn" href="#mission-board">View Money Board</a>
        </div>
      </div>
      <RouteArt />
    </section>
    <div className="mission-story">
      <section>
        <h2>About the trip</h2>
        <p><DisplayText value={mission.why} /></p>
      </section>
      <section>
        <h2>Where support goes</h2>
        <p><DisplayText value={mission.purpose} /></p>
        <p className="muted">Lake District manages the funds for this purpose. No personal cash is paid to the individual.</p>
      </section>
    </div>
    <div id="mission-board">{children}</div>
    {verified && <section className="panel stack" aria-label="Campaign leaderboard">
      <h2>Campaign leaderboard</h2>
      <div className="actions">
        <span className="badge">1</span>
        <strong><DisplayText value={mission.individual}/></strong>
        <span>Gross receipts <Money cents={verified.gross}/></span>
        <span>Refunds <Money cents={verified.refunds}/></span>
      </div>
    </section>}
  </Frame>;
}
