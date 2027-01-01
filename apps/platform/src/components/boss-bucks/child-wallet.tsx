import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { integratedReview } from "@/lib/portal-review";
import { isRecord, uuid } from "@/lib/communications/input";
import { ChildFee } from "./child-fee";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function amount(minor: unknown) {
  return usd.formatToParts(Number(minor) / 100).map(part => part.type === "currency"
    ? <sup key="currency" style={{ fontSize: "0.5em", lineHeight: 0, verticalAlign: "super" }}>{part.value}</sup>
    : part.value);
}

export async function ChildWallet({ child, account }: { child?:string|string[]; account?:string|string[] }) {
  if (!integratedReview()) return null;
  const client = await createClient();
  const list = await client.rpc("boss_child_ledger", { command:{action:"list"} });
  if (list.error || !isRecord(list.data) || !Array.isArray(list.data.accounts)) return <p role="status">Child ledger unavailable.</p>;
  const accounts = (list.data.accounts as unknown[]).filter(isRecord);
  if (!accounts.length) return null;
  const scope = accounts.filter(row => row.child === child && (account === undefined || row.account === account));
  const selected = scope.length === 1 ? scope[0] : null;
  const navigation = <nav className="bucks-tabs" aria-label="Child wallets">{accounts.map(row =>
    <Link key={String(row.account)} href={`/app/boss-bucks?child=${row.child}&account=${row.account}`}>{String(row.name)}</Link>)}</nav>;
  if (!selected || !uuid(selected.child) || !uuid(selected.account)) return <section className="admin-section">
    <h2>Boss Bucks</h2>{navigation}<p>Select a child to see their balance and activity.</p></section>;
  const id = selected.account, person = selected.child;
  const { data, error } = await client.rpc("boss_child_ledger", { command:{action:"read",account:id,child:person} });
  if (error || !isRecord(data) || data.account !== id || data.child !== person ||
      !Array.isArray(data.entries) || !Array.isArray(data.fees) || !Number.isSafeInteger(data.balance) || data.currency !== "USD")
    return <p role="status">Child ledger unavailable.</p>;
  return <section className="admin-section" key={id}>
    <h2>Boss Bucks · {String(selected.name)}</h2>{navigation}
    <p>Benefit year starts {String(data.from)} and ends before {String(data.until)}.</p>
    <h3>Available balance {amount(data.balance)}</h3><p>Only this child’s credits can cover their TEST fees.</p>
    <h3>Activity</h3>
    <ul>{(data.entries as unknown[]).filter(isRecord).map((row,i)=><li key={i}>{String(row.label)} · {amount(row.amount)} · {String(row.posted).slice(0,10)}</li>)}</ul>
    {(data.fees as unknown[]).filter(isRecord).map(row =>
      <ChildFee key={String(row.id)} account={id} child={person} fee={String(row.id)}>
        Apply {amount(row.amount)} to {String(row.label)}
      </ChildFee>)}
  </section>;
}
