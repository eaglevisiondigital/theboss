import { isPortalReview } from "@/lib/portal-review";
import Link from "next/link";
import { bucksMoney as money } from "@/lib/boss-bucks/money";
import type { OrganizationFinance, ReportView, WalletReports } from "@/lib/payments/organization";
import type { OrganizationReport } from "@/lib/payments/report";

function date(value: string) {
  return new Date(value).toLocaleDateString("en-US", { timeZone: "UTC" });
}

export function OrganizationReportView({ view, org, report }: {
  view: ReportView; org: string; report: OrganizationReport;
}) {
  const { finance, wallets } = report;
  if (finance.state !== "ready" && wallets?.state !== "ready") {
    return <p role="status">{finance.state === "unavailable" || wallets?.state === "unavailable"
      ? "The report is temporarily unavailable." : "This organization report is restricted."}</p>;
  }
  return <>
    <nav className="bucks-tabs" aria-label="Organization reports">
      {finance.state === "ready" && <>
        <Link href={`/app/finance?org=${org}`} aria-current={view === "finance" ? "page" : undefined}>Finance</Link>
        {!isPortalReview() && <Link href={`/app/payments?view=organization&org=${org}`}>Payment settings</Link>}
      </>}
      <Link href={`/app/ledger?org=${org}`} aria-current={view === "ledger" ? "page" : undefined}>Ledger</Link>
      {!isPortalReview() && wallets?.state === "ready" && <Link href={`/app/boss-bucks?view=organization&org=${org}`}>Wallet report</Link>}
    </nav>
    {finance.state === "ready" && (view === "finance"
      ? <Finance data={finance.data} />
      : <SettlementLedger data={finance.data} />)}
    {finance.state === "unavailable" && <p role="status">Settlement records are temporarily unavailable.</p>}
    {wallets?.state === "ready" && <WalletLedger rows={wallets.data} org={org} />}
    {wallets?.state === "unavailable" && <p role="status">Wallet records are temporarily unavailable.</p>}
  </>;
}

function Finance({ data }: { data: OrganizationFinance }) {
  return <section className="bucks-shell">
    <h2>Available for settlement</h2>
    <p>This report is read-only.</p>
    {data.available.length ? data.available.map(row =>
      <p key={row.currency}>{row.currency} <strong>{money(row.amount_minor, row.currency)}</strong></p>
    ) : <p>No balances are available for settlement.</p>}
    <h2>Settlement requests</h2>
    {data.requests.length ? <ol className="bucks-activity">{data.requests.map(row =>
      <li key={row.id}>{date(row.created_at)} · {row.state.replaceAll("_", " ")} <strong>{money(row.amount_minor, row.currency)}</strong></li>
    )}</ol> : <p>No settlement requests.</p>}
    <h2>Settlement recovery</h2>
    {data.deficits.length ? data.deficits.map(row =>
      <p key={row.id}>{money(row.remaining_minor, row.currency)} left to recover</p>
    ) : <p>No settlement deficits.</p>}
    <h2>Reconciliation</h2>
    {data.reconciliation.length ? data.reconciliation.map(row =>
      <p key={row.id}>{date(row.created_at)} · {row.state.replaceAll("_", " ")}</p>
    ) : <p>No reconciliation issues.</p>}
  </section>;
}

function SettlementLedger({ data }: { data: OrganizationFinance }) {
  return <section className="bucks-shell">
    <h2>Settlement entries</h2>
    {!data.settlement.length && <p>No settlement entries for this organization.</p>}
    <div className="bucks-grid">{data.settlement.map(row =>
      <article className="bucks-card" key={row.payment_id}>
        <h3>{row.method === "ach" ? "ACH" : row.method.replaceAll("_", " ")} · {row.purpose.replaceAll("_", " ")}</h3>
        <p>{row.state.replaceAll("_", " ")} · {row.mode.replaceAll("_", " ")}</p>
        <p>Payment reference {row.payment_id}</p>
        <dl>
          <div><dt>Gross</dt><dd>{money(row.gross_minor, row.currency)}</dd></div>
          <div><dt>Principal</dt><dd>{money(row.principal_minor, row.currency)}</dd></div>
          <div><dt>Refunded</dt><dd>{money(row.refunded_minor, row.currency)}</dd></div>
          <div><dt>Payable to organization</dt><dd>{money(row.organization_payable_minor, row.currency)}</dd></div>
        </dl>
      </article>
    )}</div>
    {data.settlement.length === 100 && <Link href={`/app/ledger?org=${data.organization_id}&before=${data.settlement.at(-1)!.payment_id}`}>More settlement entries</Link>}
  </section>;
}

function WalletLedger({ rows, org }: { rows: WalletReports; org: string }) {
  return <section className="bucks-shell">
    <h2>Boss Bucks ledger</h2>
    <p>These credits can only be used with this organization.</p>
    {!rows.length && <p>No wallet entries for this organization.</p>}
    <div className="bucks-grid">{rows.map(row =>
      <article className="bucks-card" key={row.wallet_id}>
        <h3>{row.household}</h3>
        <dl>
          <div><dt>Issued</dt><dd>{money(row.issued_minor, row.currency)}</dd></div>
          <div><dt>Available</dt><dd>{money(row.available_minor, row.currency)}</dd></div>
          <div><dt>Used for charges</dt><dd>{money(row.accepted_minor, row.currency)}</dd></div>
          <div><dt>Reversed</dt><dd>{money(row.reversed_minor, row.currency)}</dd></div>
          <div><dt>Expired</dt><dd>{money(row.expired_minor, row.currency)}</dd></div>
          <div><dt>Restored</dt><dd>{money(row.restored_minor, row.currency)}</dd></div>
          <div><dt>Recovery</dt><dd>{money(row.recovery_minor, row.currency)}</dd></div>
        </dl>
        {!isPortalReview() && <Link href={`/app/boss-bucks?view=organization&org=${org}&wallet=${row.wallet_id}`}>View wallet activity</Link>}
      </article>
    )}</div>
    {rows.length === 100 && <Link href={`/app/ledger?org=${org}&report_after=${rows.at(-1)!.wallet_id}`}>More wallets</Link>}
  </section>;
}
