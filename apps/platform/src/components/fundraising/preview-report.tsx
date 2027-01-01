"use client";
import { useState } from "react";
import { reportContinuation } from "@/lib/fundraising/report";

export function PreviewReport({ href }: { href: string }) {
  const [cursor, setCursor] = useState<string | null>(href);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function download() {
    if (!cursor || busy) return;
    setBusy(true);
    try {
      const response = await fetch(cursor, { cache: "no-store", redirect: "error", mode: "same-origin" });
      if (!response.ok || !response.headers.get("content-type")?.startsWith("text/csv")) {
        setStatus(response.status === 403 ? "Report access denied." : "Report unavailable.");
        return;
      }
      const next = reportContinuation(cursor, response.headers.get("link"));
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.download = `fundraising-report-${page}.csv`;
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setStatus(next ? "More participants are available." : "Last report page reached.");
      setCursor(next);
      setPage(page + 1);
    } catch {
      setStatus("Report unavailable. Retry this page.");
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <p>Each CSV includes the campaign summary and up to 50 participants.</p>
    {cursor && <button type="button" className="button button-outline" disabled={busy} onClick={download}>
      {page === 1 ? "Download CSV report" : `Download CSV page ${page}`}
    </button>}
    {page > 1 && <button type="button" className="button button-outline" disabled={busy}
      onClick={() => { setPage(1); setCursor(href); setStatus(""); }}>Start report over</button>}
    <p role="status">{status}</p>
  </div>;
}
