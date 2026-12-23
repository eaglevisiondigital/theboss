import type { PortalAccess } from "../../lib/portal/access";
import type { Book } from "../../lib/portal/registrations";
import { money } from "../../lib/registration/contracts";
import { feeLabel } from "./registrations";

export function Fees({ access, book }: { access: PortalAccess; book: Book }) {
  if (access.minor || !access.sections.includes("My Funds") || !access.kids.length) return null;

  // Offers are visible before a decision. Only a signed registration creates a debt.
  const rows = access.kids.flatMap(kid => book.offerings.flatMap(offer => {
    const team = access.teams.find(t => t.id === offer.teamId && kid.teamIds.includes(t.id));
    if (!team) return [];
    const payment = book.enrollments.find(e => e.offeringId === offer.id && e.kidId === kid.id)?.payment;
    const owed = payment?.status === "unpaid" ? offer.amountCents : 0;
    const paid = payment && payment.status !== "unpaid" ? offer.amountCents : 0;
    return [{ kid, team, offer, payment, owed, paid }];
  }));

  return <section className="panel">
    <h2>Registration fees</h2>
    <p className="muted">Fees become due when you sign.</p>
    {rows.map(({ kid, team, offer, payment, owed, paid }) =>
      <a className="row fund-entry" key={kid.id + "/" + offer.id}
        href={"/?" + new URLSearchParams({ view: "registrations", team: team.id, kid: kid.id, form: offer.id })}>
        <div>
          <strong>{offer.name}</strong>
          <p className="muted">{kid.name} · {team.name}</p>
          <p className="muted">{payment ? feeLabel(payment) : "Open for registration"}</p>
        </div>
        <dl>
          <div><dt>Fee</dt><dd>{money(offer.amountCents)}</dd></div>
          <div><dt>Owed</dt><dd>{money(owed)}</dd></div>
          <div><dt>Paid</dt><dd>{money(paid)}</dd></div>
        </dl>
      </a>)}
    {!rows.length && <p>No registration fees.</p>}
  </section>;
}
