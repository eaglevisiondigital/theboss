import { isRecord, uuid } from "../coordination/input";

export const widgetKinds = ["schedule", "standings", "registration"] as const;
export type WidgetKind = typeof widgetKinds[number];

export function widgetOrigin(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 253) return null;
  if (!/^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value)) return null;
  return value;
}

function escape(value: string | number) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

function standing(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) ? String(value) : "Unavailable";
}

function date(value: unknown) {
  if (typeof value !== "string") return "";
  const instant = new Date(value);
  return Number.isFinite(+instant) ? new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
  }).format(instant) + " UTC" : "";
}

export function renderWidget(data: unknown): Response {
  const origin = isRecord(data) ? widgetOrigin(data.origin) : null;
  if (!isRecord(data) || !origin || typeof data.label !== "string" || !uuid(data.organization_id) || !Array.isArray(data.items)) {
    return new Response("Widget unavailable.", { status: 404, headers: { "Cache-Control": "no-store", "Content-Security-Policy": "frame-ancestors 'none'" } });
  }
  const items = data.items.slice(0, 100).filter(item => isRecord(item) && typeof item.label === "string") as { label: string; [key: string]: unknown }[];
  const label = escape(data.label);
  let heading: string;
  let body: string;
  switch (data.kind) {
    case "schedule":
      heading = "Schedule";
      body = items.length ? `<ul>${items.map(item => `<li><strong>${escape(item.label)}</strong><br>${escape(date(item.start))}${item.status === "canceled" ? " · Canceled" : ""}</li>`).join("")}</ul>` : "<p>No upcoming public events.</p>";
      break;
    case "standings":
      heading = "Standings";
      body = items.length ? `<table><caption>${label} standings</caption><thead><tr><th scope="col">Rank</th><th scope="col">Team</th><th scope="col">Won</th><th scope="col">Lost</th><th scope="col">Tied</th></tr></thead><tbody>${items.map(item =>
        `<tr><td>${standing(item.rank)}</td><th scope="row">${escape(item.label)}</th><td>${standing(item.wins)}</td><td>${standing(item.losses)}</td><td>${standing(item.ties)}</td></tr>`).join("")}</tbody></table>` : "<p>No published standings rows.</p>";
      break;
    case "registration": {
      heading = "Registration";
      const offering = items[0];
      if (!offering || !uuid(offering.offering_id)) return renderWidget(null);
      const link = `/app/registrations?org=${data.organization_id}&offering=${offering.offering_id}`;
      body = `${date(offering.end) ? `<p>Closes ${escape(date(offering.end))}</p>` : ""}<p><a href="${escape(link)}" target="_blank" rel="noopener noreferrer">Open registration</a></p>`;
      break;
    }
    default: return renderWidget(null);
  }
  return new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading} · ${label}</title>
<style>
:root{color-scheme:dark}body{margin:0;padding:1rem;background:#111;color:#fff;font:1rem system-ui;overflow-wrap:anywhere}
h1{font-size:1.25rem;margin:0}h2{color:#ff8a33;font-size:1rem}ul{padding-left:1.25rem}li{padding:.4rem 0}
table{width:100%;border-collapse:collapse}caption{text-align:left;padding:.25rem 0}
td,th{text-align:left;padding:.35rem;border-bottom:1px solid #444}a{color:#ff9c50;font-weight:700}
@media(max-width:420px){body{padding:.65rem}td,th{padding:.35rem .2rem;font-size:.875rem}}
</style><main><h1>${label}</h1><h2>${heading}</h2>${body}</main></html>`, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Netlify-CDN-Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors ${origin}`,
    },
  });
}
