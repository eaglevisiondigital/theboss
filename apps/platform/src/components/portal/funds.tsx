import { exactMoney } from "../../lib/fundraising/contracts";
import type { PortalAccess } from "../../lib/portal/access";
import { familyFunds, type BucksLedger } from "../../lib/portal/bucks";
import { Avatar } from "./art";

type Props = { access: PortalAccess; ledger: BucksLedger; query: URLSearchParams };
type Account = NonNullable<ReturnType<typeof familyFunds>>;
const groups = ["kid", "team", "fundraiser"] as const;

function teamName(access: PortalAccess, id: string) {
  return access.teams.find(team => team.id === id)?.name;
}

function kidName(access: PortalAccess, id: string) {
  return access.kids.find(kid => kid.id === id)?.name;
}

function link(view: string, parameters: Record<string, string> = {}) {
  return "/?" + new URLSearchParams({ view, ...parameters });
}

function Balance({ total }: { total: Account["total"] }) {
  return <section className="fund-balance">
    <svg aria-hidden="true" focusable="false" viewBox="516 397 274 323">
      <image href="/assets/boss-bucks-wallet-approved.png" width="887" height="1774" />
    </svg>
    <h2>Boss Bucks Balance</h2>
    <strong>{exactMoney(total.balanceCents)}</strong>
    <dl>
      <div><dt>Raised</dt><dd>{exactMoney(total.raisedCents)}</dd></div>
      <div><dt>Spent</dt><dd>{exactMoney(total.spentCents)}</dd></div>
    </dl>
  </section>;
}

function Fundraising({ access, account }: { access: PortalAccess; account: Account }) {
  return <>
    <p className="eyebrow">Family Hub</p>
    <h1>Fundraising</h1>
    <p>These amounts show your family’s share of each fundraiser.</p>
    <div className="split">
      {access.kids.map(kid => {
        const goal = account.targets.find(target => target.kidId === kid.id)?.goalCents;
        const raised = account.byKid.find(row => row.id === kid.id)?.raisedCents ?? 0;
        const funds = account.funds.filter(fund => fund.kidId === kid.id);
        return <section key={kid.id} className="panel fund-child">
          <div className="fund-child-head">
            <Avatar id={kid.id} />
            <div>
              <h2>{kid.name}</h2>
              <span className="muted">{exactMoney(raised)} raised{goal ? " of " + exactMoney(goal) : ""}</span>
            </div>
          </div>
          {goal && <progress aria-label={kid.name + " fundraising goal"} max={goal} value={raised} />}
          {!funds.length && <p>No funds yet.</p>}
          {funds.map(fund => <div className="row" key={fund.id}>
            <div><strong>{fund.fundraiserId}</strong>
              <div className="muted">{teamName(access, fund.teamId)}</div></div>
            <div className="fund-remaining"><strong>{exactMoney(fund.raisedCents)}</strong>
              <div className="muted">{exactMoney(fund.balanceCents)} left</div></div>
          </div>)}
          <details className="design">
            <summary>Set a family goal</summary>
            <form method="post" className="stack">
              <input type="hidden" name="kidId" value={kid.id} />
              <label>Goal for {kid.name} in dollars
                <input type="number" min="0.01" max="9999999.99" step="0.01" required name="goal"
                  defaultValue={goal ? (goal / 100).toFixed(2) : ""} />
              </label>
              <button className="primary" name="action" value="goal">Save goal</button>
            </form>
          </details>
        </section>;
      })}
    </div>
    <a className="primary" href={link("funds")}>View My Funds</a>
  </>;
}

export function Funds({ access, ledger, query }: Props) {
  const view = query.get("view");
  if (query.getAll("view").length !== 1 || query.getAll("by").length > 1) return null;
  const account = familyFunds(access, ledger);
  if (!account) return null;
  if (view === "fundraising" && access.sections.includes("Fundraising")) {
    return <Fundraising access={access} account={account} />;
  }
  const by = query.get("by") ?? "kid";
  if (view !== "funds" || !groups.some(option => option === by)) return null;
  const rows = by === "kid" ? account.byKid : by === "team" ? account.byTeam : account.byFundraiser;
  const teams = access.teams.filter(team => access.kids.some(kid => kid.teamIds.includes(team.id)));
  return <>
    <p className="eyebrow">Boss Bucks</p>
    <h1>My Funds</h1>
    <div className="split">
      <Balance total={account.total} />
      <section className="panel">
        <h2>Registration fees</h2>
        {teams.map(team => <a className="row fund-registration" key={team.id} href={link("registrations", { team: team.id })}>
          <strong>{team.name}</strong><span aria-hidden="true">›</span>
        </a>)}
      </section>
    </div>
    <section className="panel">
      <h2>Your family’s share</h2>
      <nav className="tabs fund-tabs" aria-label="Group funds">
        {groups.map(option => <a key={option} aria-current={by === option ? "page" : undefined}
          href={link("funds", { by: option })}>By {option}</a>)}
      </nav>
      {!rows.length && <p>No funds yet.</p>}
      {rows.map(row => <div className="row fund-entry" key={row.id}>
        {by === "kid" && <Avatar id={row.id} />}
        <strong>{by === "kid" ? kidName(access, row.id) : by === "team" ? teamName(access, row.id) : row.id}</strong>
        <dl>
          <div><dt>Raised</dt><dd>{exactMoney(row.raisedCents)}</dd></div>
          <div><dt>Spent</dt><dd>{exactMoney(row.spentCents)}</dd></div>
          <div><dt>Balance</dt><dd>{exactMoney(row.balanceCents)}</dd></div>
        </dl>
      </div>)}
      {access.sections.includes("Fundraising") && <a className="secondary" href={link("fundraising")}>View fundraisers</a>}
    </section>
    {!!account.payments.length && <section className="panel">
      <h2>Fees covered by Boss Bucks</h2>
      {account.payments.toReversed().map((payment, index) => <div className="row" key={index}>
        <div><strong>{teamName(access, payment.teamId)}</strong>
          <div className="muted">{kidName(access, payment.kidId)}</div></div>
        <strong>{exactMoney(payment.amountCents)}</strong>
      </div>)}
    </section>}
  </>;
}
