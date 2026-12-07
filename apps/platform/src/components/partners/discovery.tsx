"use client";

import { useActionState, useEffect } from "react";
import { partnerClientRendered } from "@/lib/partners/diagnostics-client";
import { isPartnerCategory, partnerCategories, type PartnerSave } from "@/lib/partners/customer-library";

type SaveAction = (state: string, form: FormData) => Promise<string>;

function FavoriteControl({ category, saved, save }: { category: string; saved: boolean; save: SaveAction }) {
  const [message, action, pending] = useActionState(save, "");
  if (!isPartnerCategory(category)) return null;
  return <form action={action}>
    <input type="hidden" name="category" value={category} />
    <input type="hidden" name="saved" value={String(!saved)} />
    <button className="button button-outline" type="submit" disabled={pending}>
      {saved ? "Remove favorite" : "Save favorite"}<span className="visually-hidden"> {partnerCategories[category]}</span>
    </button>
    <p role="status">{message}</p>
  </form>;
}

type PartnerDiscoveryProps = {
  diagnosticCorrelation?: string;
  library?: PartnerSave[] | null;
  saveAction?: SaveAction;
};

export function PartnerDiscovery({ diagnosticCorrelation, library, saveAction }: PartnerDiscoveryProps) {
  useEffect(() => { if (diagnosticCorrelation) partnerClientRendered(diagnosticCorrelation, true); }, [diagnosticCorrelation]);
  return <section className="partner-discovery" aria-label="Partner benefits">
    <h1>Explore Boss benefits</h1>
    <p>Local Boss deals follow the native Merchant Platform. National partner benefits will appear here after licensing and integration approval.</p>
    <div className="admin-grid">
      {Object.entries(partnerCategories).map(([key, title]) => <article className="admin-panel" key={key}>
        <h2>{title}</h2>
        <p>No approved partner benefits are currently available.</p>
        {library && saveAction && <FavoriteControl category={key} saved={library.some(row => row.category === key && row.saved)} save={saveAction} />}
      </article>)}
    </div>
    {library === null && <p role="status">Your favorites are temporarily unavailable.</p>}
    {library && <section aria-label="Saved history">
      <h2>Saved history</h2>
      {library.length === 0 ? <p>No saved Partner categories yet.</p> : <ul>
        {library.map(row => <li key={row.category}>{partnerCategories[row.category]} · {row.saved ? "Favorite" : "Previously saved"} · <time dateTime={row.saved_at}>{row.saved_at.slice(0, 10)}</time></li>)}
      </ul>}
    </section>}
    <a className="button button-outline" href="/app/boss-bucks/deals">Browse local Boss deals</a>
  </section>;
}
