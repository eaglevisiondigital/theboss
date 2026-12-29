import type { ReactNode } from "react";
import type { AdminProps, Campaign, Member, MemberProps } from "../../lib/trials/types";
import { Money } from "./common";
import { Header } from "./shell";

type MemberFrame = MemberProps & { wallet?: boolean };
type AdminFrame = AdminProps & { wallet?: boolean };
type Frame = Pick<MemberProps, "name" | "csrf" | "trialRevision" | "error">;
type Action = "signup" | "preferences" | "cancel" | "campaign" | "location" | "donation" | "deal";
const statusLabels = { trial: "Active trial", cancelled: "Trial cancelled", premium: "Premium active", expired: "Expired" };

function Page({ frame, children }: { frame: Frame; children: ReactNode }) {
  return <div className="account trials">
    <a className="skip" href="#content">Skip to content</a>
    <Header name={frame.name} csrf={frame.csrf} />
    <main id="content" className="stack">
      {frame.error && <p role="alert">{frame.error}</p>}
      {children}
      <footer>TEST preview · Sample data only. Payments, emails and texts are off.</footer>
    </main>
  </div>;
}

function TrialForm({ frame, action, children }: { frame: Frame; action: Action; children: ReactNode }) {
  return <form method="post" action="/" className="stack" autoComplete="off">
    <input type="hidden" name="action" value={"trial-" + action} />
    <input type="hidden" name="csrf" value={frame.csrf} />
    <input type="hidden" name="trialRevision" value={frame.trialRevision} />
    {children}
  </form>;
}

function DateStamp({ value }: { value: string }) {
  return <time dateTime={value}>{value.slice(0, 10)}</time>;
}

// Preserve the offer text while raising currency symbols in titles and alerts.
function OfferText({ value }: { value: string }) {
  return value.split(/(\$)(?=\d)/).map((part, i) =>
    part === "$" ? <sup className="offer-currency" key={i}>$</sup> : part);
}

function Preferences({ member }: { member?: Member }) {
  return <fieldset className="trial-toggles">
    <legend>Nearby deal alerts</legend>
    <p className="muted">Choose how to hear about new deals within 30 miles of home. This preview records alerts without sending them.</p>
    {member && <p className="muted">Matching from {member.address ? "your home address in" : "the center of ZIP"} {member.zip}.</p>}
    <div className="trial-pair">
      <label>Email<input type="checkbox" role="switch" name="emailAlerts" defaultChecked={member?.emailAlerts ?? false} /></label>
      <label>Text message<input type="checkbox" role="switch" name="textAlerts" defaultChecked={member?.textAlerts ?? false} /></label>
    </div>
  </fieldset>;
}

function Zip() {
  return <label>ZIP code<input name="zip" inputMode="numeric" pattern="[0-9]{5}" title="Five-digit ZIP code" maxLength={5} required /></label>;
}

function Signup({ frame, campaign }: { frame: MemberFrame; campaign: Campaign }) {
  return <>
    <div className="trial-intro">
      <p className="eyebrow">Boss Bucks Discounts · {campaign.city}</p>
      <h1>Start your <em>{campaign.days}-day</em> trial</h1>
      <p>Find local deals and support a team you care about. You can cancel at any time.</p>
    </div>
    <div className="trial-layout">
      <section className="panel stack">
        <h2>Your details</h2>
        <p className="muted">Use sample information only. All fields are required except your address and alert preferences.</p>
        <TrialForm frame={frame} action="signup">
          <input type="hidden" name="campaignId" value={campaign.id} />
          <div className="trial-pair">
            <label>First name<input name="firstName" maxLength={80} required /></label>
            <label>Last name<input name="lastName" maxLength={80} required /></label>
            <label>Email address<input type="email" name="email" maxLength={254} required /></label>
            <label>Mobile phone<input type="tel" name="mobile" maxLength={32} required /></label>
            <Zip />
            <label>Organization or team
              <select name="choiceId" defaultValue="" required>
                <option value="" disabled>Choose who to support</option>
                {frame.choices.map(choice => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
              </select>
            </label>
          </div>
          <label>Full home address (optional)
            <input name="address" maxLength={240} aria-describedby="address-note" />
          </label>
          <p className="muted" id="address-note">We use the center of your ZIP code for nearby deals. A full address makes alerts more precise around your home.</p>
          {frame.locations.length > 0 && <details className="trial-examples">
            <summary>Sample ZIP codes and addresses</summary>
            {frame.locations.map(loc => <p key={loc.zip + ":" + loc.address}>{loc.address ?? loc.zip}</p>)}
          </details>}
          <Preferences />
          <button className="btn">Start my {campaign.days}-day trial</button>
        </TrialForm>
      </section>
      <aside className="panel stack">
        <p className="eyebrow">Your membership</p>
        <h2>Unlock premium</h2>
        <p>Make a single donation of <Money cents={2500} /> or more to your chosen organization or team
          before the first anniversary of your trial start.</p>
        <p>{frame.wallet ? "Your benefit year starts on the first day of your trial. Premium lasts for the rest of that year." :
          "Premium lasts one full year from your first qualifying donation."}</p>
        <p className="muted">This is a TEST preview. You cannot make a payment here.</p>
      </aside>
    </div>
  </>;
}

function Membership({ member, frame }: { member: Member; frame: MemberFrame }) {
  const active = member.status === "trial" || member.status === "premium";
  return <>
    <section className="trial-overview">
      <div className="actions"><p className="eyebrow">Boss Bucks Discounts · {member.city}</p>
        <span className="badge">{statusLabels[member.status]}</span></div>
      <p>You support</p>
      <h1>{member.choiceName}</h1>
      <dl>
        <div><dt>Trial start</dt><dd><DateStamp value={member.start} /></dd></div>
        {member.premiumAt && !frame.wallet ?
          <div><dt>Premium activated</dt><dd><DateStamp value={member.premiumAt} /></dd></div> :
          <div><dt>{member.cancelledAt ? "Original trial end" : member.days + "-day trial end"}</dt><dd><DateStamp value={member.trialEnd} /></dd></div>}
        <div><dt>{frame.wallet ? "Benefit year end" : member.premiumAt ? "Premium end" : "Activation deadline"}</dt><dd><DateStamp value={member.benefitEnd} /></dd></div>
      </dl>
    </section>
    <div className="trial-layout">
      <div className="stack">
        {frame.wallet ? <section className="panel stack">
          <h2>Boss Bucks</h2>
          <p>Check your balance and recent activity.{active && " Browse deals and choose a location to see its coupon."}</p>
          <div className="actions">
            <a className="btn" href="/wallet">Open wallet</a>
            {active && <a className="btn secondary" href="/wallet#deals">Browse deals</a>}
          </div>
        </section> : active && <section className="panel stack">
          <h2>Nearby deals</h2>
          {frame.deals.length ? frame.deals.map(deal => <article className="trial-row" key={deal.id}>
            <h3><OfferText value={deal.title} /></h3>
            {member.status === "premium" && deal.code ?
              <span>Deal code <strong className="trial-code">{deal.code}</strong></span> :
              <span className="muted">Code available with premium</span>}
          </article>) : <p className="muted">No nearby deals yet.</p>}
        </section>}
        <section className="panel stack">
          <h2>Alert inbox</h2>
          {!frame.alerts.length && <p className="muted">No deal alerts yet.</p>}
          {frame.alerts.map(alert => <article key={alert.dealId + ":" + alert.channel} className="trial-alert">
            <p><OfferText value={alert.message} /></p>
            <small>{alert.channel === "text" ? "Text" : "Email"} · {alert.miles.toFixed(1)} miles · <DateStamp value={alert.sentAt} /></small>
          </article>)}
        </section>
      </div>
      <div className="stack">
        <section className="panel stack">
          <h2>Membership</h2>
          {frame.wallet ? (member.premiumAt ?
            <p>Premium activated on <DateStamp value={member.premiumAt} /> and ends on the anniversary of your trial start.</p> :
            <p>A single donation of <Money cents={2500} /> or more to {member.choiceName} unlocks premium for the rest of your benefit year.</p>
          ) : member.premiumAt ? <>
            <p>Your first qualifying donation unlocked one full year of premium from the donation date.</p>
            <p>Original trial end <DateStamp value={member.trialEnd} /></p>
          </> : <p>Your first donation of <Money cents={2500} /> or more to {member.choiceName} before the activation deadline
            unlocks one full year of premium from the donation date.</p>}
          {member.cancelledAt && <p>Your trial stopped on <DateStamp value={member.cancelledAt} />.</p>}
          {member.status === "expired" && <p>Your membership has expired.</p>}
          {member.status === "trial" && <>
            <p>You can cancel at any time.</p>
            <details>
              <summary>Cancel trial</summary>
              <TrialForm frame={frame} action="cancel">
                <p>Cancellation stops your trial and turns off deal alerts immediately.</p>
                <button className="btn secondary">Confirm cancellation</button>
              </TrialForm>
            </details>
          </>}
        </section>
        {active && <section className="panel stack">
          <TrialForm frame={frame} action="preferences">
            <Preferences member={member} />
            <button className="btn secondary">Save preferences</button>
          </TrialForm>
        </section>}
      </div>
    </div>
  </>;
}

export function TrialMember(props: MemberFrame) {
  return <Page frame={props}>
    {props.member ? <Membership frame={props} member={props.member} /> :
      props.campaign ? <Signup frame={props} campaign={props.campaign} /> :
      <section className="panel stack">
        <p className="eyebrow">My BOSS</p>
        <h1>Boss Bucks Discounts</h1>
        <p>Open your city’s campaign link to start a trial.</p>
      </section>}
  </Page>;
}

function Coordinates() {
  return <div className="trial-pair">
    <label>Latitude<input type="number" step="any" min="-90" max="90" name="latitude" required /></label>
    <label>Longitude<input type="number" step="any" min="-180" max="180" name="longitude" required /></label>
  </div>;
}

function Campaigns({ frame }: { frame: AdminProps }) {
  return <section className="panel stack">
    <h2>City campaigns</h2>
    <TrialForm frame={frame} action="campaign">
      <div className="trial-pair">
        <label>City<input name="city" maxLength={100} required /></label>
        <label>Trial length<select name="days" required defaultValue="">
          <option value="" disabled>Choose days</option>
          {[30, 60, 90].map(days => <option key={days} value={days}>{days} days</option>)}
        </select></label>
      </div>
      <label>Campaign ID<input name="id" maxLength={64} required aria-describedby="campaign-format" /></label>
      <p className="muted" id="campaign-format">Use lowercase letters, digits and hyphens for the campaign link.</p>
      <button className="btn">Create campaign</button>
    </TrialForm>
    {frame.campaigns.length > 0 && <details>
      <summary>Member links ({frame.campaigns.length})</summary>
      <div className="stack">
        {frame.campaigns.map(c => <label key={c.id}>{c.city} · {c.days} days
          <input readOnly className="trial-path" value={"/trial/" + c.id} />
        </label>)}
      </div>
    </details>}
  </section>;
}

function Locations({ frame }: { frame: AdminProps }) {
  return <section className="panel stack">
    <h2>Test locations</h2>
    <TrialForm frame={frame} action="location">
      <Zip />
      <label>Full address (optional)<input name="address" maxLength={240} /></label>
      <p className="muted">Save the ZIP center first with the address blank. Then add exact addresses for that ZIP.</p>
      <Coordinates />
      <button className="btn">Add location</button>
    </TrialForm>
    {frame.locations.length > 0 && <details>
      <summary>Saved locations ({frame.locations.length})</summary>
      {frame.locations.map(loc => <div className="trial-row" key={loc.zip + ":" + loc.address}>
        <span>{loc.address ?? "ZIP " + loc.zip}</span><small>{loc.latitude}, {loc.longitude}</small>
      </div>)}
    </details>}
  </section>;
}

function Donations({ frame }: { frame: AdminFrame }) {
  return <section className="panel stack">
    <h2>TEST donation</h2>
    {!frame.members.length ? <p>Create a trial membership first.</p> :
      <TrialForm frame={frame} action="donation">
        <label>Member and chosen organization or team
          <select name="person" defaultValue="" required>
            <option value="" disabled>Choose a member</option>
            {frame.members.map(m => <option key={m.person} value={m.person}>{m.account} · {m.choiceName}</option>)}
          </select>
        </label>
        <label>Amount in dollars<input name="amount" type="number" min="0.01" step="0.01" max="99999999.99" required /></label>
        <label>TEST reference<input name="reference" maxLength={100} required /></label>
        {frame.wallet ? <p className="muted">A TEST donation of <Money cents={2500} /> or more unlocks premium
          for the rest of the original benefit year. No funds move.</p> :
          <p className="muted">The first TEST donation of <Money cents={2500} /> or more within a year of trial signup starts
          one full year of premium. Later donations do not extend it. No funds move.</p>}
        <button className="btn">Record TEST donation</button>
      </TrialForm>}
  </section>;
}

function Deals({ frame }: { frame: AdminProps }) {
  return <section className="panel stack">
    <h2>New discount</h2>
    <TrialForm frame={frame} action="deal">
      <label>Deal title<input name="title" maxLength={120} required /></label>
      <div className="trial-pair">
        <label>Deal ID<input name="id" maxLength={100} required /></label>
        <label>Premium code<input name="code" maxLength={48} required /></label>
      </div>
      <Coordinates />
      <p className="muted">Matching members within 30 miles receive a test inbox alert for each channel they selected.</p>
      <button className="btn">Add discount</button>
    </TrialForm>
    {frame.deals.length > 0 && <details>
      <summary>Saved discounts ({frame.deals.length})</summary>
      {frame.deals.map(deal => <div key={deal.id} className="trial-row">
        <span><OfferText value={deal.title} /></span><small>{deal.latitude}, {deal.longitude}</small>
      </div>)}
    </details>}
  </section>;
}

export function TrialAdmin(props: AdminFrame) {
  return <Page frame={props}>
    <div className="page-title">
      <div><p className="eyebrow">Platform administrator · TEST</p><h1>Boss Bucks trials</h1></div>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Independent preview shell. */}
      <a className="btn secondary" href="/">Platform dashboard</a>
    </div>
    <section className="panel stack">
      <h2>Trial members ({props.members.length})</h2>
      {props.members.length ? <div className="table-wrap"><table>
        <thead><tr><th>Account</th><th>City</th><th>Supporting</th><th>Status</th></tr></thead>
        <tbody>{props.members.map(m => <tr key={m.person}>
          <th scope="row">{m.account}</th><td>{m.city}</td><td>{m.choiceName}</td><td>{statusLabels[m.status]}</td>
        </tr>)}</tbody>
      </table></div> : <p className="muted">No trial members yet.</p>}
    </section>
    <div className="grid">
      <Campaigns frame={props}/><Locations frame={props}/><Donations frame={props}/><Deals frame={props}/>
    </div>
  </Page>;
}
