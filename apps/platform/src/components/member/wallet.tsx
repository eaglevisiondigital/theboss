import type { MemberDeal, Redemption } from "../../lib/member/deals";
import type { Wallet, WalletEntry } from "../../lib/member/wallet";
import type { Member } from "../../lib/trials/types";
import { DealGrid, DealDetail, Coupon, Receipt } from "./offers";
import { Money, copy, Timestamp } from "./format";
import { Header } from "../back-office/shell";

type Props = {
  name: string;
  csrf: string;
  member: Pick<Member, "status" | "choiceName">;
  wallet: Wallet;
  deals: MemberDeal[];
  requestId: string;
  search?: string;
  before?: string;
  revision?: string;
  coupon?: string;
  receipt?: Redemption | null;
  error?: string;
};

const icons = {
  deals: "M3 3h9l10 10-9 9L3 12zM8 8h.01",
  history: "M2 12a10 10 0 1 0 3-7l-3 3m0-5v5h5m5-1v6l3 2",
  account: "M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21a8 8 0 1 1 16 0",
  earn: "M5 5l14 14M7 19h12V7",
  spend: "M5 19 19 5M7 5h12v12",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="24" height="24">
    <path d={icons[name]} />
  </svg>;
}

function Balance({ wallet }: Pick<Props, "wallet">) {
  const digits = String(wallet.balanceCents).length;
  return <section className={wallet.earnedCents >= 1e10 ? "bucks-balance large" : "bucks-balance"}>
    {/* Only the coin stack from the approved screen. All amounts come from the signed-in account. */}
    <svg className="bucks-coins" aria-hidden="true" viewBox="516 397 274 323">
      <image href="/assets/boss-bucks-wallet-approved.png" width="887" height="1774" />
    </svg>
    <h1>Boss Bucks Balance</h1>
    <strong className={digits > 9 ? "wide" : digits > 5 ? "medium" : undefined}>
      <Money cents={wallet.balanceCents} />
    </strong>
    <dl>
      <div><dt>Earned</dt><dd><Money cents={wallet.earnedCents} /></dd></div>
      <div><dt>Spent</dt><dd><Money cents={wallet.spentCents} /></dd></div>
    </dl>
  </section>;
}

function History({ entries, before, older }: { entries: WalletEntry[]; before?: string; older?: string }) {
  return <section id="history">
    <h2>{before ? "Earlier activity" : "Recent activity"}</h2>
    {before && <a href="/wallet#history">Latest activity</a>}
    {!entries.length ? <p className="muted">Your earnings, spending and redeemed deals will appear here.</p> :
      <ol>{entries.map(row => <li key={row.id} className={Math.abs(row.cents) >= 1e10 ? "large" : undefined}>
        <div className="bucks-label">
          <Icon name={row.kind === "redemption" ? "deals" : row.kind} />
          <div>
            <strong>{copy(row.label)}</strong>
            <small>{row.kind === "redemption" ? "Deal redeemed" : row.kind === "earn" ? "Earned" : "Spent"}</small>
          </div>
        </div>
        <strong>{row.cents === 0 ? "No charge" :
          <>{row.cents > 0 ? "+" : "−"}<Money cents={Math.abs(row.cents)} /></>}</strong>
        <small><Timestamp value={row.recordedAt} /></small>
        <small>Balance <Money cents={row.balanceCents} /></small>
      </li>)}</ol>}
    {older && <a className="btn secondary" href={`/wallet/history/${older}#history`}>Older activity</a>}
  </section>;
}

function Screen({ search = "", before, member, wallet, deals, requestId, receipt, revision, coupon, csrf }: Props) {
  const active = member.status === "premium" || member.status === "trial";
  if (receipt) return <Receipt receipt={receipt} />;
  if (revision || coupon) {
    const rows = active ? deals.filter(row => coupon ? row.dealId === coupon : row.dealId.split(":")[0] === revision) : [];
    if (!rows.length) return <p role="alert">This deal is no longer available. <a href="/wallet">Back to wallet</a></p>;
    return coupon ?
      <Coupon deal={rows[0]} premium={member.status === "premium"} csrf={csrf} requestId={requestId} /> :
      <DealDetail locations={rows} />;
  }
  const fold = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const words = fold(search).split(/\s+/);
  const matches = search ? deals.filter(row => {
    const text = fold([row.merchant, row.location, row.city, row.state, row.zip, row.title, row.variant].join(" "));
    return words.every(word => text.includes(word));
  }) : deals;
  return <>
    <div className="bucks-overview">
      <Balance wallet={wallet} />
      <div className="bucks-member">
        <p>TEST wallet · Payments are off</p>
        <p>You support <strong>{copy(member.choiceName)}</strong></p>
        <nav aria-label="Wallet">
          <a href="/wallet#deals"><Icon name="deals" />Deals</a>
          <a href="/wallet#history"><Icon name="history" />History</a>
          <a href="/membership"><Icon name="account" />Account</a>
        </nav>
      </div>
    </div>
    <div className="bucks-columns">
      <section id="deals">
        <h2>Member deals</h2>
        {active ? <>
          <form className="actions" role="search" action="/wallet#deals" method="get">
            <label>Find a business, deal, city or ZIP
              <input type="search" name="find" defaultValue={search} maxLength={80} />
            </label>
            <button className="btn">Search</button>
            {search && <a href="/wallet#deals">Clear search</a>}
          </form>
          {search && !matches.length ? <p role="status">No matching member deals.</p> : <DealGrid deals={matches} />}
        </> : <p>Your membership is inactive.</p>}
      </section>
      <History entries={wallet.entries} before={before} older={wallet.older} />
    </div>
  </>;
}

export function MemberWallet(props: Props) {
  const { name, csrf, error } = props;
  return <div className="account bucks">
    <a href="#content" className="skip">Skip to content</a>
    <Header name={name} csrf={csrf} />
    <main id="content">
      {error && <p role="alert">{copy(error)}</p>}
      <Screen {...props} />
      <footer>theboss.biz · TEST preview. BOSS is offline. No money moves.</footer>
    </main>
  </div>;
}
