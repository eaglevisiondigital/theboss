/* eslint-disable @next/next/no-html-link-for-pages -- The standalone preview uses native navigation without a Next router. */
import { randomInt } from "node:crypto";
import type { ReactNode } from "react";

// This is a self-contained, synthetic fundraiser preview. Its fixed display amounts
// never become price or checkout inputs to the platform's processing routes.
const amounts = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 300, 500, 750, 1000, 1500];
const extra = [2000, 2500, 5000];
const claims = new Map([[20, "The Johnson Family"], [50, "Coach Miller"], [250, "Anonymous"]]);
const available = amounts.filter(a => !claims.has(a));
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });
const cash = (n: number) => dollars.format(n);
type Campaign = { name: string; raisedCents: number; goalCents: number };
type BoardProps = { query: URLSearchParams; hasDiscounts: boolean; campaign?: Campaign };
type BoardLink = (params?: Record<string, string>) => string;

// Native links, heading, status, and buttons keep the same regions as the approved art.
// Only the phone content is shown. No device frame, status icons or image conversion.
function Art({ from, to, left = 184, width = 659 }: { from: number; to: number; left?: number; width?: number }) {
  return <svg viewBox={[left, from, width, to - from].join(" ")} aria-hidden="true" focusable="false">
    <image href="/assets/money-board.jpeg" width="1024" height="1536" />
  </svg>;
}

function Controls({ from, to, name, children }: { from: number; to: number; name: string; children: ReactNode }) {
  return <div className={"mb-art mb-" + name}>
    <Art from={from} to={to} />
    <div>{children}</div>
  </div>;
}

function Progress({ campaign }: { campaign: Campaign }) {
  const { raisedCents, goalCents } = campaign;
  const pct = goalCents > 0 ? Math.floor(100 * raisedCents / goalCents) : 0;
  const approved = raisedCents === 842500 && goalCents === 1500000;
  return <section className="mb-progress" aria-label="Fundraising progress">
    {approved && <Art from={409} to={533} />}
    <div className={approved ? "mb-label" : "mb-updated"}>
      <span><strong>{cash(raisedCents / 100)}</strong> Raised</span>
      <span><progress value={Math.min(pct, 100)} max={100} aria-label="Percent funded" />{pct}% funded</span>
      <span><strong>{cash(goalCents / 100)}</strong> Goal</span>
    </div>
  </section>;
}

function Tile({ amount, link, artwork }: { amount: number; link: BoardLink; artwork?: boolean }) {
  const by = claims.get(amount);
  const inside = <span className={artwork ? "mb-label" : undefined}>
    <strong>{cash(amount)}</strong> {by ? "Claimed by " + by : "Available"}
  </span>;
  return by ? <button type="button" disabled>{inside}</button> :
    <a href={link({ amount: String(amount) }) + "#pick"}>{inside}</a>;
}

function Picker({ link, mode, query, campaign }: {
  link: BoardLink; mode: string; query: URLSearchParams; campaign: Campaign;
}) {
  const search = (query.get("q") ?? "").trim().replace(/^\$/, "").replaceAll(",", "").slice(0, 24);
  const list = mode === "more" ? extra : [...amounts, ...extra].filter(n => String(n).includes(search));
  const picked = mode === "spin" ? available[randomInt(available.length)] :
    [...amounts, ...extra].find(n => String(n) === query.get("amount"));
  return <section className="mb-picker" id="pick" aria-label="Amount preview">
    <a href={link()} className="mb-back">‹ Money Board</a>
    <p>{campaign.name}</p>
    {mode === "menu" ? <>
      <h2>Menu</h2>
      <a href="/?view=home">My BOSS</a>
      <a href="/?view=fundraising">Fundraising</a>
      <a href="/?view=funds">My Funds</a>
      <a href={link({ mode: "search" }) + "#pick"}>Search amounts</a>
      <form action="/" method="post"><button name="action" value="logout">Sign out</button></form>
    </> : mode === "account" ? <>
      <h2>Account</h2>
      <a href="/?view=home">My BOSS</a>
      <a href="/?view=family">Family Hub</a>
      <form action="/" method="post"><button name="action" value="logout">Sign out</button></form>
    </> : mode === "spin" || query.has("amount") ? <>
      <h2>{mode === "spin" ? "Your spin" : "Your amount"}</h2>
      {picked === undefined || claims.has(picked) ?
        <p>This amount is unavailable. Choose another tile.</p> :
        <p className="mb-value">{cash(picked)}</p>}
      <div className="mb-copy">Preview only. No tile is held and no payment is taken.</div>
      <a className="mb-button" href={link({ mode: "spin" }) + "#pick"}>Spin again</a>
      <a href={link({ mode: "choose" }) + "#pick"}>Choose another amount</a>
    </> : <>
      <h2>{mode === "search" ? "Search amounts" : mode === "more" ? "More amounts" : "Choose an amount"}</h2>
      {mode === "search" && <form method="get" action="/#pick" role="search">
        {[...new URLSearchParams(link({ mode: "search" }).slice(2))].map(([name, value]) =>
          <input key={name} type="hidden" name={name} value={value} />)}
        <input type="search" name="q" aria-label="Amount in dollars" placeholder="Amount in dollars"
          inputMode="numeric" maxLength={24} defaultValue={search} />
        <button type="submit">Search</button>
      </form>}
      <p>Preview only. Payments are off.</p>
      {list.length ? <div className="mb-options">
        {list.map(n => <Tile key={n} amount={n} link={link} />)}
      </div> : <p>No matching amounts.</p>}
    </>}
  </section>;
}

function Footer({ link, hasDiscounts }: { link: BoardLink; hasDiscounts: boolean }) {
  return <nav aria-label="Money Board navigation" className="mb-footer">
    <a href="/?view=home" aria-label="Home"><Art from={1330} to={1433} left={184} width={131} /></a>
    {hasDiscounts && <a href="/?view=discounts" aria-label="Deals"><Art from={1330} to={1433} left={315} width={128} /></a>}
    <a href={link()} aria-label="Money Board" aria-current="page"><Art from={1330} to={1433} left={443} width={136} /></a>
    <a href="/?view=teams" aria-label="Teams"><Art from={1330} to={1433} left={579} width={128} /></a>
    <a href={link({ mode: "account" }) + "#pick"} aria-label="Account"><Art from={1330} to={1433} left={707} width={136} /></a>
  </nav>;
}

export function Board({ query, hasDiscounts, campaign }: BoardProps) {
  const active = campaign ?? { name: "The Money Board", raisedCents: 842500, goalCents: 1500000 };
  const link: BoardLink = (params = {}) => {
    const context = new URLSearchParams({ view: "board" });
    for (const field of ["drive", "kid"]) if (query.get(field)) context.set(field, query.get(field)!);
    for (const [key, value] of Object.entries(params)) context.set(key, value);
    return "/?" + context;
  };
  const mode = query.get("mode") ?? "";
  if (mode && !["menu", "account", "choose", "spin", "search", "more"].includes(mode)) return null;
  return <section className="money-board" aria-label="Boss Bucks Money Board">
    <header>
      <Controls from={133} to={230} name="mast">
        <a aria-label="Money Board menu" href={link({ mode: "menu" }) + "#pick"} />
        <a aria-label="Boss Bucks Fundraising" href="/?view=fundraising" />
        <a aria-label="Search amounts" href={link({ mode: "search" }) + "#pick"} />
      </Controls>
      <h1><span className="mb-label">The Money Board. Small amounts. Big impact.</span><Art from={230} to={409} /></h1>
    </header>
    <Progress campaign={active} />
    {mode || query.has("amount") ? <Picker query={query} link={link} mode={mode} campaign={active} /> : <>
      <Controls from={533} to={635} name="actions">
        <a href={link({ mode: "choose" }) + "#pick"} aria-label="Donate, choose an amount" />
        <a href={link({ mode: "spin" }) + "#pick"} aria-label="Spin, let us pick for you" />
      </Controls>
      <Controls from={635} to={1255} name="tiles">
        {amounts.map(n => <Tile key={n} amount={n} link={link} artwork />)}
      </Controls>
      <a className="mb-more" href={link({ mode: "more" }) + "#pick"} aria-label="More amounts below">
        <Art from={1255} to={1330} />
      </a>
    </>}
    <Footer link={link} hasDiscounts={hasDiscounts} />
  </section>;
}
