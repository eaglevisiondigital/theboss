import type { PortalSection } from "../../lib/portal/access";

// Reuse the two illustrated profiles from the published Family Hub reference.
export function Avatar({ id }: { id: string }) {
  const crop = id === "mia" ? "356 1146 69 69" : id === "leo" ? "574 1146 69 69" : null;
  return crop ? <svg className="avatar" viewBox={crop} aria-hidden="true">
    <image href="/assets/family-hub-approved.png" width="797" height="1974" />
  </svg> : <span className="avatar blank" aria-hidden="true"><Icon name="Kids" /></span>;
}

const shapes = {
  "My BOSS": "M3 10 12 3l9 7v11h-6v-7H9v7H3Z",
  "Family Hub": "M3 5h18v16H3ZM3 10h18M7 3v4m10-4v4M7 14h2m3 0h2m-7 3h2m3 0h2",
  "My Teams": "M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 21v-2a7 6 0 0 1 14 0v2M16 4a3 3 0 0 1 0 6m1 4a6 5 0 0 1 5 5v2",
  Kids: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 1 0 0 9M4 21a8 7 0 0 1 16 0Z",
  "Boss Bucks Discounts": "M2 13 13 2h8v8L10 21ZM15.5 7.5a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  "My Funds": "M4 7V5l13-2v4M3 7h18v13H3zM21 11h-6v5h6",
  Fundraising: "M3 9h5l11-5v16L8 15H3zM8 9v6m-3 0 2 6h4l-2-6M22 10v4",
  Registrations: "M6 2h9l4 5v15H5V2h1m9 0v6h4M9 12h6M9 16h5",
  Staff: "M3 7h18v14H3zM9 7V3h6v4M3 12h18M10 12v2h4v-2",
};

export function Icon({ name }: { name: PortalSection | "Registrations" | "Staff" }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={shapes[name]} /></svg>;
}

export function Sport({ team }: { team: string }) {
  return <svg viewBox="0 0 32 32" className="icon" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="currentColor" />
    <g stroke="white" fill="none" strokeWidth="1.6">
      {team === "owls" ? <path d="M1 16h30M16 1v30M6 4q12 12 0 24M26 4q-12 12 0 24" /> :
        team === "hawks" ? <path d="m16 9 7 5-3 8h-8l-3-8zM16 9V1M9 14l-8-2m22 2 8-2M12 22l-5 6m13-6 5 6" /> :
          <path strokeDasharray="2 1" d="M5 5q13 11 0 22M27 5Q14 16 27 27" />}
    </g>
  </svg>;
}
