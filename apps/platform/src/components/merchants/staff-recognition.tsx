import Link from "next/link";
import type { StaffRecognition } from "@/lib/merchants/contracts";
import { merchantPageLink } from "@/lib/merchants/input";

export function StaffRecognitionPanel({ recognition, merchantId, locationId, locationName }: {
  recognition: StaffRecognition;
  merchantId: string;
  locationId?: string;
  locationName?: string;
}) {
  const { rows, page, has_more: hasMore } = recognition;
  const pageLink = (target: number) =>
    merchantPageLink({ merchant_id: merchantId }, { location_id: locationId, staff_page: String(target) }) + "#staff-recognition";

  return (
    <section id="staff-recognition" className="merchant-panel merchant-recognition" aria-labelledby="staff-heading">
      <p className="eyebrow">Boss Bucks · TEST</p>
      <h3 id="staff-heading">Staff recognition</h3>
      <p>{locationId ? locationName ?? "Selected location" : "All locations"} · All time</p>
      <p>Each redemption counts once for the staff member who confirmed it. Corrected redemptions are excluded.</p>
      {rows.length === 0 ? (
        <p>{page === 1 ? "No confirmed redemptions to show yet." : "No staff on this page."}</p>
      ) : (
        <table aria-labelledby="staff-heading">
          <thead>
            <tr><th scope="col">Staff member</th><th scope="col">Confirmed redemptions</th></tr>
          </thead>
          <tbody>
            {rows.map(({ name, confirmed }, index) => (
              <tr key={index}><th scope="row">{name}</th><td>{confirmed}</td></tr>
            ))}
          </tbody>
        </table>
      )}
      {(page > 1 || hasMore) && (
        <nav aria-label="Staff recognition pages" className="merchant-actions">
          {page > 1 && <Link className="button button-outline" href={pageLink(page - 1)}>Previous page</Link>}
          <span>Page {page}</span>
          {hasMore && <Link className="button button-outline" href={pageLink(page + 1)}>Next page</Link>}
        </nav>
      )}
    </section>
  );
}
